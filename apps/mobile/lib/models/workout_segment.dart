import '../utils/power_zones.dart';

enum DurationType {
  time,
  distance,
  calories;

  String toJson() => name;

  static DurationType fromJson(String json) =>
      DurationType.values.firstWhere((e) => e.name == json);
}

class WorkoutSegment {
  final DurationType durationType;
  final double durationValue;

  /// FTP percentage target (0–200). Higher % = more watts = faster pace.
  final int? targetIntensity;

  /// Absolute watt target. When set, takes precedence over [targetIntensity]
  /// for pace resolution (used by ramp FTP test with fixed 20W increments).
  final int? targetWatts;

  /// Strokes per minute target (10–50).
  final int? targetStrokeRate;

  /// Legacy zone (1–5) from targetIntensity mapped onto heart-rate
  /// boundaries. Still round-tripped so older app builds keep working, but
  /// never used for display — use [targetPowerZone].
  final int? targetHrZone;

  /// Power zone (1–6, % FTP) derived from targetIntensity at build/save time.
  /// Null when the segment has no intensity target. Drives segment display.
  final int? targetPowerZone;

  /// True when this segment is an explicit rest interval (set by the seed
  /// builder, not inferred from targets). Free-row segments have no targets
  /// but are NOT rest — they use WorkoutPhase.rowing like normal work segments.
  final bool isRest;

  const WorkoutSegment({
    required this.durationType,
    required this.durationValue,
    this.targetIntensity,
    this.targetWatts,
    this.targetStrokeRate,
    this.targetHrZone,
    this.targetPowerZone,
    this.isRest = false,
  });

  WorkoutSegment copyWith({
    DurationType? durationType,
    double? durationValue,
    int? targetIntensity,
    int? targetWatts,
    int? targetStrokeRate,
    int? targetHrZone,
    int? targetPowerZone,
    bool? isRest,
  }) {
    return WorkoutSegment(
      durationType: durationType ?? this.durationType,
      durationValue: durationValue ?? this.durationValue,
      targetIntensity: targetIntensity ?? this.targetIntensity,
      targetWatts: targetWatts ?? this.targetWatts,
      targetStrokeRate: targetStrokeRate ?? this.targetStrokeRate,
      targetHrZone: targetHrZone ?? this.targetHrZone,
      targetPowerZone: targetPowerZone ?? this.targetPowerZone,
      isRest: isRest ?? this.isRest,
    );
  }

  factory WorkoutSegment.fromJson(Map<String, dynamic> json) {
    final targetIntensity = (json['target_intensity'] as num?)?.toInt();
    return WorkoutSegment(
      durationType: DurationType.fromJson(json['duration_type'] as String),
      durationValue: (json['duration_value'] as num).toDouble(),
      targetIntensity: targetIntensity,
      targetWatts: (json['target_watts'] as num?)?.toInt(),
      targetStrokeRate: (json['target_stroke_rate'] as num?)?.toInt(),
      targetHrZone: (json['target_hr_zone'] as num?)?.toInt(),
      // Old cached JSON (Drift CachedWorkouts) and unmigrated rows lack the
      // key — derive it from intensity, never from target_hr_zone.
      targetPowerZone: json.containsKey('target_power_zone')
          ? (json['target_power_zone'] as num?)?.toInt()
          : intensityToPowerZone(targetIntensity),
      isRest: (json['is_rest'] as bool?) ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'duration_type': durationType.toJson(),
      'duration_value': durationValue,
      if (targetIntensity != null) 'target_intensity': targetIntensity,
      if (targetWatts != null) 'target_watts': targetWatts,
      if (targetStrokeRate != null) 'target_stroke_rate': targetStrokeRate,
      if (targetHrZone != null) 'target_hr_zone': targetHrZone,
      if (targetPowerZone != null) 'target_power_zone': targetPowerZone,
      if (isRest) 'is_rest': true,
    };
  }

  /// Human-readable duration label, e.g. "2000m", "5:00", "100cal"
  String get durationLabel {
    switch (durationType) {
      case DurationType.distance:
        return '${durationValue.toInt()}m';
      case DurationType.time:
        final totalSeconds = durationValue.toInt();
        final minutes = totalSeconds ~/ 60;
        final seconds = totalSeconds % 60;
        return '$minutes:${seconds.toString().padLeft(2, '0')}';
      case DurationType.calories:
        return '${durationValue.toInt()}cal';
    }
  }

  /// Whether this segment has a pace target (either FTP% or absolute watts).
  bool get hasTarget => targetIntensity != null || targetWatts != null;

  @override
  String toString() =>
      'WorkoutSegment(${isRest ? 'rest' : !hasTarget && targetStrokeRate == null ? 'free' : 'active'}, $durationLabel)';
}
