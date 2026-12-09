import type { WorkoutSegment } from '@/lib/types';
import { getPowerZone } from '@/lib/utils/power-zones';

export const SEGMENT_REST_COLOR = '#6b7280'; // gray-500

/**
 * Color for a segment based on its stored power zone (P1 Recovery … P6 Anaerobic,
 * colors from POWER_ZONES). No zone (rest, free row, stroke-rate only) = gray.
 */
export function getSegmentDisplayColor(segment: WorkoutSegment): string {
  return getPowerZone(segment.target_power_zone)?.color ?? SEGMENT_REST_COLOR;
}
