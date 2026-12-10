import { describe, it, expect } from 'vitest';
import { getSegmentDisplayColor } from '../segment-color';
import { POWER_ZONES } from '../power-zones';
import type { WorkoutSegment } from '../../types';

function makeSegment(overrides: Partial<WorkoutSegment> = {}): WorkoutSegment {
  return {
    duration_type: 'time',
    duration_value: 300,
    target_intensity: null,
    target_watts: null,
    target_stroke_rate: null,
    target_power_zone: null,
    target_hr_zone: null,
    messages: null,
    ...overrides,
  };
}

describe('getSegmentDisplayColor', () => {
  describe('power zone colors', () => {
    it.each(POWER_ZONES.map((z) => [z.shortLabel, z.zone, z.color] as const))(
      'returns the %s color for zone %i',
      (_label, zone, color) => {
        expect(getSegmentDisplayColor(makeSegment({ target_power_zone: zone }))).toBe(color);
      },
    );

    it('returns P4 Threshold yellow for zone 4', () => {
      expect(getSegmentDisplayColor(makeSegment({ target_power_zone: 4 }))).toBe('#EAB308');
    });

    it('ignores the legacy heart-rate zone', () => {
      expect(getSegmentDisplayColor(makeSegment({ target_power_zone: 2, target_hr_zone: 5 }))).toBe('#3B82F6');
      expect(getSegmentDisplayColor(makeSegment({ target_power_zone: null, target_hr_zone: 3 }))).toBe('#6b7280');
    });
  });

  describe('fallback to gray', () => {
    it('returns gray when target_power_zone is null', () => {
      expect(getSegmentDisplayColor(makeSegment({ target_power_zone: null }))).toBe('#6b7280');
    });

    it('returns gray for an out-of-range zone', () => {
      expect(getSegmentDisplayColor(makeSegment({ target_power_zone: 7 }))).toBe('#6b7280');
    });

    it('returns gray for rest segment (no intensity, no stroke rate)', () => {
      expect(getSegmentDisplayColor(makeSegment({
        target_intensity: null,
        target_stroke_rate: null,
        target_power_zone: null,
      }))).toBe('#6b7280');
    });

    it('returns gray for stroke-rate-only segment (no intensity)', () => {
      expect(getSegmentDisplayColor(makeSegment({
        target_intensity: null,
        target_stroke_rate: 20,
        target_power_zone: null,
      }))).toBe('#6b7280');
    });
  });
});
