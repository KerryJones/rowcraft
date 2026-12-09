import type { WorkoutSegment, WorkoutType } from '@/lib/types';
import { DEFAULT_FTP_WATTS, isRestSegment } from '../types';
import { resolveIntensityToPace, wattsToPaceTenths } from './ftp';

/**
 * Compute total time in seconds for all time-based segments (accounting for repeats).
 * Returns null if there are no time-based segments.
 */
export function computeTotalTime(segments: WorkoutSegment[]): number | null {
	let total = 0;
	let hasTimeBased = false;

	for (const seg of segments) {
		if (seg.duration_type === 'time') {
			total += seg.duration_value;
			hasTimeBased = true;
		}
	}

	return hasTimeBased ? total : null;
}

/**
 * Compute total distance in meters for all distance-based segments (accounting for repeats).
 * Returns null if no distance-based segments exist.
 */
export function computeTotalDistance(segments: WorkoutSegment[]): number | null {
	let total = 0;
	let hasDistanceBased = false;

	for (const seg of segments) {
		if (seg.duration_type === 'distance') {
			total += seg.duration_value;
			hasDistanceBased = true;
		}
	}

	return hasDistanceBased ? total : null;
}

/**
 * Compute total expanded segment count (accounting for repeats).
 */
export function computeSegmentCount(segments: WorkoutSegment[]): number {
	return segments.length;
}

/**
 * Return segments as-is (segments are already individual).
 * Kept for API compatibility.
 */
export function expandSegments(segments: WorkoutSegment[]): WorkoutSegment[] {
	return segments;
}

/**
 * Group consecutive identical segments for display.
 * Two segments are "identical" if same type, duration_type, duration_value, and target_intensity.
 */
export interface GroupedSegment {
	segment: WorkoutSegment;
	count: number;
}

function sameIntensity(a: WorkoutSegment, b: WorkoutSegment): boolean {
	return a.target_intensity === b.target_intensity && a.target_watts === b.target_watts;
}

export function groupSegments(segments: WorkoutSegment[]): GroupedSegment[] {
	if (segments.length === 0) return [];

	const groups: GroupedSegment[] = [];
	let current = segments[0];
	let count = 1;

	for (let i = 1; i < segments.length; i++) {
		const seg = segments[i];

		if (
			seg.duration_type === current.duration_type &&
			seg.duration_value === current.duration_value &&
			sameIntensity(current, seg) &&
			seg.target_stroke_rate === current.target_stroke_rate
		) {
			count += 1;
		} else {
			groups.push({ segment: current, count });
			current = seg;
			count = 1;
		}
	}
	groups.push({ segment: current, count });

	return groups;
}

/**
 * Compute workout intensity score (0.00 - 1.00+).
 * Weighted average of segment intensity % against 100% FTP.
 * Higher = harder. Duration-weighted by segment duration.
 * Returns null if no segments have intensity targets.
 */
export function computeIntensity(segments: WorkoutSegment[], ftpWatts = DEFAULT_FTP_WATTS): number | null {
	let totalWeight = 0;
	let weightedSum = 0;

	for (const seg of segments) {
		let intensityPct: number | null = null;
		if (seg.target_intensity != null) {
			intensityPct = seg.target_intensity;
		} else if (seg.target_watts != null) {
			intensityPct = (seg.target_watts / ftpWatts) * 100;
		}
		if (intensityPct == null) continue;
		const duration = seg.duration_value;
		weightedSum += (intensityPct / 100) * duration;
		totalWeight += duration;
	}

	if (totalWeight === 0) return null;
	return Math.round((weightedSum / totalWeight) * 100) / 100;
}

/**
 * Compute cumulative minute markers for graph X-axis.
 * Returns array of { minute, label } for each segment boundary.
 * For distance-based segments, estimates time from pace (or uses 2:00/500m default).
 */
export interface MinuteMarker {
	minute: number;
	segmentIndex: number;
}

/** Estimate duration in seconds for a single segment. */
function segmentSeconds(seg: WorkoutSegment, ftpWatts: number): number {
	if (seg.duration_type === 'time') {
		return seg.duration_value;
	} else if (seg.duration_type === 'distance') {
		// Estimate time from pace target, or assume 2:00/500m
		let pacePerMeter = 0.24; // 2:00/500m = 0.24 sec/m
		if (seg.target_watts != null) {
			const pace = wattsToPaceTenths(seg.target_watts);
			pacePerMeter = (pace / 10) / 500;
		} else if (seg.target_intensity != null) {
			const pace = resolveIntensityToPace(seg.target_intensity, ftpWatts);
			pacePerMeter = (pace / 10) / 500;
		}
		return seg.duration_value * pacePerMeter;
	} else {
		// Calories — rough estimate: ~15 cal/min
		return (seg.duration_value / 15) * 60;
	}
}

export function computeCumulativeMinutes(segments: WorkoutSegment[], ftpWatts = DEFAULT_FTP_WATTS): MinuteMarker[] {
	const markers: MinuteMarker[] = [{ minute: 0, segmentIndex: 0 }];
	let cumulativeSeconds = 0;

	for (let i = 0; i < segments.length; i++) {
		cumulativeSeconds += segmentSeconds(segments[i], ftpWatts);
		markers.push({
			minute: Math.round(cumulativeSeconds / 60 * 10) / 10,
			segmentIndex: i + 1,
		});
	}

	return markers;
}

/**
 * Estimate total workout duration in minutes (including distance/calorie segments).
 */
export function estimateTotalMinutes(segments: WorkoutSegment[], ftpWatts = DEFAULT_FTP_WATTS): number {
	const markers = computeCumulativeMinutes(segments, ftpWatts);
	return markers[markers.length - 1]?.minute ?? 0;
}

/**
 * Estimate total workout duration in seconds (including distance/calorie segments).
 * Computes from raw seconds to avoid rounding artifacts from minute markers.
 */
export function estimateTotalSeconds(segments: WorkoutSegment[], ftpWatts = DEFAULT_FTP_WATTS): number {
	let total = 0;
	for (const seg of segments) {
		total += segmentSeconds(seg, ftpWatts);
	}
	return Math.round(total);
}

/**
 * Compute the dominant power zone (1-6, see power-zones.ts), weighted by time.
 *
 * duration_value is seconds, metres, or calories depending on duration_type, so
 * summing it raw would let a 2000m piece outweigh a 20-minute one. Every segment
 * is converted to estimated seconds first (segmentSeconds: distance via its pace
 * target at the default FTP, calories at ~15 cal/min) so all types compare in
 * the same unit. Rest segments are skipped. Returns null if no segment has a zone.
 */
export function computeDominantZone(segments: WorkoutSegment[]): number | null {
	const zoneSeconds: Record<number, number> = {};

	for (const seg of segments) {
		if (seg.target_power_zone == null || isRestSegment(seg)) continue;
		zoneSeconds[seg.target_power_zone] =
			(zoneSeconds[seg.target_power_zone] ?? 0) + segmentSeconds(seg, DEFAULT_FTP_WATTS);
	}

	let maxZone: number | null = null;
	let maxSeconds = 0;
	for (const [zone, seconds] of Object.entries(zoneSeconds)) {
		if (seconds > maxSeconds) {
			maxSeconds = seconds;
			maxZone = Number(zone);
		}
	}

	return maxZone;
}

/**
 * Infer workout type from segment structure.
 * - 1 active segment + distance → single_distance
 * - 1 active segment + time → single_time
 * - Multiple identical active segments → intervals
 * - Otherwise → variable_intervals
 */
export function inferWorkoutType(segments: WorkoutSegment[]): WorkoutType {
	// For classification, treat a segment as rest if it's explicitly flagged
	// OR if it's a time-based segment with no active targets (the common
	// "60s recovery" pattern, saved without the explicit is_rest flag).
	// Distance segments without targets are still treated as active work
	// ("just row 5k") — rest is conventionally time-based.
	const isEffectivelyRest = (s: WorkoutSegment): boolean =>
		isRestSegment(s) ||
		(s.duration_type === 'time' &&
			s.target_intensity == null &&
			s.target_watts == null &&
			s.target_stroke_rate == null);
	const activeSegs = segments.filter((s) => !isEffectivelyRest(s));

	if (activeSegs.length === 0) return 'single_time';

	if (activeSegs.length === 1) {
		return activeSegs[0].duration_type === 'distance' ? 'single_distance' : 'single_time';
	}

	const allIdentical = activeSegs.every((s) =>
		s.duration_type === activeSegs[0].duration_type &&
		s.duration_value === activeSegs[0].duration_value &&
		s.target_intensity === activeSegs[0].target_intensity &&
		s.target_watts === activeSegs[0].target_watts &&
		s.target_stroke_rate === activeSegs[0].target_stroke_rate
	);

	if (allIdentical) return 'intervals';

	return 'variable_intervals';
}
