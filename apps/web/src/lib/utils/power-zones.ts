/**
 * Power zones: workout targets as % of FTP, Coggan-style levels.
 *
 * Separate from heart-rate zones (ftp.ts HR_ZONES). A segment's power zone
 * describes what the workout asks for; a heart-rate zone describes what the
 * rower's body is doing. They use different boundaries and are never mixed.
 *
 * Mirrors packages/shared/power-zones.json (the single source of truth) — kept
 * as a literal so the web bundle never imports outside the app root;
 * __tests__/power-zone-boundaries.test.ts fails CI if the two drift.
 */

/** Lowest % FTP of zones 2-6. Anything below the first bound is zone 1. */
export const POWER_ZONE_LOWER_BOUNDS = [56, 76, 91, 106, 121] as const;

export interface PowerZone {
	zone: number;
	label: string;
	/** Short label (P1-P6), distinct from heart-rate Z1-Z5. */
	shortLabel: string;
	/** Inclusive lower bound, % FTP. */
	minPct: number;
	/** Exclusive upper bound, % FTP; null for the top zone. */
	maxPct: number | null;
	color: string;
}

const NAMES = ['Recovery', 'Endurance', 'Tempo', 'Threshold', 'VO2max', 'Anaerobic'] as const;
const COLORS = ['#94A3B8', '#3B82F6', '#22C55E', '#EAB308', '#F97316', '#EF4444'] as const;

export const POWER_ZONES: PowerZone[] = NAMES.map((label, i) => ({
	zone: i + 1,
	label,
	shortLabel: `P${i + 1}`,
	minPct: i === 0 ? 0 : POWER_ZONE_LOWER_BOUNDS[i - 1],
	maxPct: POWER_ZONE_LOWER_BOUNDS[i] ?? null,
	color: COLORS[i],
}));

/** Derive power zone (1-6) from intensity % of FTP. Null when there is no intensity. */
export function intensityToPowerZone(intensityPct: number | null | undefined): number | null {
	if (intensityPct == null) return null;
	return 1 + POWER_ZONE_LOWER_BOUNDS.filter((bound) => intensityPct >= bound).length;
}

/** Look up a power zone by number (1-6). */
export function getPowerZone(zone: number | null | undefined): PowerZone | null {
	if (zone == null) return null;
	return POWER_ZONES[zone - 1] ?? null;
}

/** Human-readable % FTP range, e.g. "<56%", "91–105%", "121%+". */
export function formatPowerZoneRange(zone: PowerZone): string {
	if (zone.maxPct == null) return `${zone.minPct}%+`;
	if (zone.minPct === 0) return `<${zone.maxPct}%`;
	return `${zone.minPct}–${zone.maxPct - 1}%`;
}
