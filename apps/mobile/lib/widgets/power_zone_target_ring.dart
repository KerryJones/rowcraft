import 'package:flutter/material.dart';

import '../app/theme.dart';
import '../utils/power_zones.dart';

/// Single-color ring showing a segment's target power zone (% FTP). Used in
/// pre-workout / planning. Grey outline when the segment has no power zone.
class PowerZoneTargetRing extends StatelessWidget {
  final int? targetZone;
  final double size;
  final double strokeWidth;

  const PowerZoneTargetRing({
    super.key,
    required this.targetZone,
    this.size = 22,
    this.strokeWidth = 3,
  });

  @override
  Widget build(BuildContext context) {
    final color = targetZone != null
        ? powerZoneColor(targetZone!)
        : RowCraftTheme.subtleGrey.withValues(alpha: 0.4);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: color, width: strokeWidth),
      ),
    );
  }
}
