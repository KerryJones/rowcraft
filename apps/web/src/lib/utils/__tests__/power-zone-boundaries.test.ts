// Guards the web power zone constants against drift from the single source of
// truth in packages/shared/power-zones.json. power-zones.ts keeps a literal
// copy so the bundle never imports outside the app root — this test is what
// makes that copy safe.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { POWER_ZONE_LOWER_BOUNDS, POWER_ZONES, intensityToPowerZone } from '../power-zones';

const sharedPath = join(
	import.meta.dirname,
	'../../../../../../packages/shared/power-zones.json',
);
const shared = JSON.parse(readFileSync(sharedPath, 'utf-8')) as {
	lower_bounds: number[];
	names: string[];
};

describe('power zone boundaries single source', () => {
	it('power-zones.ts bounds match packages/shared/power-zones.json', () => {
		expect([...POWER_ZONE_LOWER_BOUNDS]).toEqual(shared.lower_bounds);
	});

	it('POWER_ZONES names and ranges follow the shared file', () => {
		expect(POWER_ZONES.map((z) => z.label)).toEqual(shared.names);
		POWER_ZONES.forEach((zone, i) => {
			expect(zone.minPct).toBe(i === 0 ? 0 : shared.lower_bounds[i - 1]);
			expect(zone.maxPct).toBe(shared.lower_bounds[i] ?? null);
		});
	});

	it('intensityToPowerZone follows the shared bounds', () => {
		expect(intensityToPowerZone(null)).toBeNull();
		expect(intensityToPowerZone(shared.lower_bounds[0] - 1)).toBe(1);
		shared.lower_bounds.forEach((bound, i) => {
			expect(intensityToPowerZone(bound)).toBe(i + 2);
			expect(intensityToPowerZone(bound - 1)).toBe(i + 1);
		});
	});

	it('puts the library intensities in the expected zones', () => {
		expect(intensityToPowerZone(55)).toBe(1); // recovery
		expect(intensityToPowerZone(60)).toBe(2); // warmup
		expect(intensityToPowerZone(70)).toBe(2); // aerobic base
		expect(intensityToPowerZone(83)).toBe(3); // tempo
		expect(intensityToPowerZone(95)).toBe(4); // threshold
		expect(intensityToPowerZone(112)).toBe(5); // VO2max
		expect(intensityToPowerZone(130)).toBe(6); // sprint
	});
});
