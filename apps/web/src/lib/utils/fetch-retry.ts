/**
 * fetch with retries for transient failures: exponential backoff with full
 * jitter, a capped number of attempts, and Retry-After honoured when sent.
 *
 * Only use for requests that are safe to repeat. C2 result uploads qualify:
 * C2 rejects a repeat of the same date/time/distance with 409.
 *
 * Redirects count as transient because callers pass redirect: 'manual' —
 * C2 has a front-end node that answers ~30% of requests with a 301 back to
 * the same URL (seen 2026-12-13), and following it turns a POST into a GET.
 */

const RETRYABLE_STATUSES = new Set([301, 302, 303, 307, 308, 408, 429, 500, 502, 503, 504]);

export interface RetryOptions {
  /** Total attempts, including the first. */
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

export function isRetryableStatus(status: number): boolean {
  return RETRYABLE_STATUSES.has(status);
}

/** Delay before retry number `retry` (0-based): full jitter over an exponential cap. */
export function backoffDelay(
  retry: number,
  baseDelayMs: number,
  maxDelayMs: number,
  random: () => number = Math.random,
): number {
  const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** retry);
  return Math.floor(random() * cap);
}

/** Retry-After in ms (seconds or HTTP date), or null when absent/unparseable. */
export function retryAfterMs(header: string | null, now: number = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Returns the first non-retryable response, or the last response once
 * attempts run out. Network errors are retried and rethrown on the last attempt.
 */
export async function fetchWithRetry(
  input: string,
  init: RequestInit,
  {
    attempts = 4,
    baseDelayMs = 300,
    maxDelayMs = 2000,
    fetchImpl = fetch,
    sleep = defaultSleep,
    random = Math.random,
  }: RetryOptions = {},
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const isLast = attempt === attempts - 1;
    let response: Response;
    try {
      response = await fetchImpl(input, init);
    } catch (error) {
      if (isLast) throw error;
      await sleep(backoffDelay(attempt, baseDelayMs, maxDelayMs, random));
      continue;
    }
    if (isLast || !isRetryableStatus(response.status)) return response;

    // Drain the body so the connection can be reused.
    await response.body?.cancel().catch(() => {});
    const retryAfter = retryAfterMs(response.headers.get('retry-after'));
    await sleep(
      retryAfter !== null
        ? Math.min(retryAfter, maxDelayMs)
        : backoffDelay(attempt, baseDelayMs, maxDelayMs, random),
    );
  }
}
