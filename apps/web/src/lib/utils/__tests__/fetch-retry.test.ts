import { describe, it, expect, vi } from 'vitest';
import { fetchWithRetry, backoffDelay, retryAfterMs, isRetryableStatus } from '../fetch-retry';

function response(status: number, headers: Record<string, string> = {}): Response {
  return new Response(status === 301 ? 'moved' : '{}', { status, headers });
}

function setup(...steps: Array<Response | Error>) {
  const fetchImpl = vi.fn<typeof fetch>();
  for (const step of steps) {
    if (step instanceof Error) fetchImpl.mockRejectedValueOnce(step);
    else fetchImpl.mockResolvedValueOnce(step);
  }
  const sleep = vi.fn(async () => {});
  return { fetchImpl, sleep, opts: { fetchImpl, sleep, random: () => 0.5 } };
}

describe('fetchWithRetry', () => {
  it('retries a same-URL 301 and returns the 201', async () => {
    const { fetchImpl, sleep, opts } = setup(response(301), response(301), response(201));
    const res = await fetchWithRetry('https://x/results', { method: 'POST' }, opts);
    expect(res.status).toBe(201);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it('does not retry 409, 422 or 401', async () => {
    for (const status of [409, 422, 401]) {
      const { fetchImpl, opts } = setup(response(status));
      const res = await fetchWithRetry('https://x', {}, opts);
      expect(res.status).toBe(status);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    }
  });

  it('returns the last response when attempts run out', async () => {
    const { fetchImpl, sleep, opts } = setup(response(301), response(503), response(502), response(301));
    const res = await fetchWithRetry('https://x', {}, { ...opts, attempts: 4 });
    expect(res.status).toBe(301);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
    expect(sleep).toHaveBeenCalledTimes(3);
  });

  it('retries network errors and rethrows on the last attempt', async () => {
    const recovered = setup(new Error('reset'), response(201));
    expect((await fetchWithRetry('https://x', {}, recovered.opts)).status).toBe(201);

    const failing = setup(new Error('a'), new Error('b'));
    await expect(fetchWithRetry('https://x', {}, { ...failing.opts, attempts: 2 })).rejects.toThrow('b');
  });

  it('waits for Retry-After, capped at maxDelayMs', async () => {
    const { sleep, opts } = setup(response(429, { 'Retry-After': '1' }), response(429, { 'Retry-After': '60' }), response(201));
    await fetchWithRetry('https://x', {}, { ...opts, maxDelayMs: 2000 });
    expect(sleep).toHaveBeenNthCalledWith(1, 1000);
    expect(sleep).toHaveBeenNthCalledWith(2, 2000);
  });
});

describe('backoffDelay', () => {
  it('grows exponentially up to the cap, scaled by jitter', () => {
    expect(backoffDelay(0, 300, 2000, () => 1)).toBe(300);
    expect(backoffDelay(1, 300, 2000, () => 1)).toBe(600);
    expect(backoffDelay(2, 300, 2000, () => 1)).toBe(1200);
    expect(backoffDelay(3, 300, 2000, () => 1)).toBe(2000);
    expect(backoffDelay(3, 300, 2000, () => 0)).toBe(0);
  });
});

describe('retryAfterMs', () => {
  it('parses seconds and HTTP dates', () => {
    expect(retryAfterMs('2')).toBe(2000);
    expect(retryAfterMs('Mon, 14 Dec 2026 02:30:05 GMT', Date.parse('Mon, 14 Dec 2026 02:30:00 GMT'))).toBe(5000);
    expect(retryAfterMs(null)).toBeNull();
    expect(retryAfterMs('soon')).toBeNull();
  });
});

describe('isRetryableStatus', () => {
  it('treats redirects, 429 and 5xx as transient', () => {
    expect([301, 308, 429, 500, 503].every(isRetryableStatus)).toBe(true);
    expect([200, 201, 400, 401, 404, 409, 422].some(isRetryableStatus)).toBe(false);
  });
});
