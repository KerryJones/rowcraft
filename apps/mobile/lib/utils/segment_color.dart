import 'package:flutter/material.dart';

import '../app/theme.dart';
import '../models/workout_segment.dart';
import 'power_zones.dart';

/// Color for a segment based on its stored power zone (% FTP).
/// No zone (rest / s/m-only) = gray.
Color segmentDisplayColor(WorkoutSegment seg) {
  final zone = seg.targetPowerZone;
  if (zone == null) return RowCraftTheme.segmentRest;
  return powerZoneColor(zone);
}
