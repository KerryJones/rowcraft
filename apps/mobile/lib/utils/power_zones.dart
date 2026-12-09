import 'package:flutter/material.dart';

import '../app/theme.dart';

/// Power zones: workout targets as % of FTP, Coggan-style levels.
///
/// Separate from heart-rate zones (hr_zones.dart). A segment's power zone is
/// derived from its target_intensity; segments with no intensity have none.
///
/// Values mirror packages/shared/power-zones.json (the single source of
/// truth) — test/utils/power_zones_boundaries_test.dart fails if they drift.

/// Lowest % FTP of zones 2–6. Anything below the first bound is zone 1.
const powerZoneLowerBounds = [56, 76, 91, 106, 121];

/// Zone names, index 0 = zone 1.
const powerZoneNames = [
  'Recovery',
  'Endurance',
  'Tempo',
  'Threshold',
  'VO2max',
  'Anaerobic',
];

const _powerZoneColors = [
  RowCraftTheme.powerZone1,
  RowCraftTheme.powerZone2,
  RowCraftTheme.powerZone3,
  RowCraftTheme.powerZone4,
  RowCraftTheme.powerZone5,
  RowCraftTheme.powerZone6,
];

/// Power zone (1–6) for an FTP percentage, or null when there is no target.
/// Zone = 1 + number of lower bounds at or below [intensityPct].
int? intensityToPowerZone(int? intensityPct) {
  if (intensityPct == null) return null;
  var zone = 1;
  for (final bound in powerZoneLowerBounds) {
    if (intensityPct >= bound) zone++;
  }
  return zone;
}

/// Display info for a power zone (1–6): full name, short label (P1–P6),
/// color. Out-of-range zones get a placeholder in grey.
({String name, String shortLabel, Color color}) powerZoneDisplayInfo(
  int zone,
) {
  if (zone >= 1 && zone <= powerZoneNames.length) {
    return (
      name: powerZoneNames[zone - 1],
      shortLabel: 'P$zone',
      color: _powerZoneColors[zone - 1],
    );
  }
  return (name: 'P?', shortLabel: 'P?', color: RowCraftTheme.subtleGrey);
}

/// Color for a power zone (1–6); grey when out of range.
Color powerZoneColor(int zone) => powerZoneDisplayInfo(zone).color;
