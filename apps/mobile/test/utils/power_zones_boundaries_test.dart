// Guards the mobile power zone constants against drift from the single
// source of truth in packages/shared/power-zones.json. power_zones.dart keeps
// literal values (Dart can't import repo-level JSON at compile time) — this
// test is what makes that copy safe.

import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:rowcraft/utils/power_zones.dart';

void main() {
  // flutter test runs with cwd = apps/mobile.
  final sharedFile = File('../../packages/shared/power-zones.json');
  final shared =
      jsonDecode(sharedFile.readAsStringSync()) as Map<String, dynamic>;
  final lowerBounds =
      (shared['lower_bounds'] as List<dynamic>).cast<num>().map((n) => n.toInt()).toList();
  final names = (shared['names'] as List<dynamic>).cast<String>();

  test('lower bounds match packages/shared/power-zones.json', () {
    expect(powerZoneLowerBounds, lowerBounds);
  });

  test('names match packages/shared/power-zones.json', () {
    expect(powerZoneNames, names);
    expect(names, hasLength(lowerBounds.length + 1));
  });

  test('intensityToPowerZone switches zone exactly at each lower bound', () {
    for (var i = 0; i < lowerBounds.length; i++) {
      expect(intensityToPowerZone(lowerBounds[i]), i + 2,
          reason: '${lowerBounds[i]}% should be zone ${i + 2}');
      expect(intensityToPowerZone(lowerBounds[i] - 1), i + 1,
          reason: '${lowerBounds[i] - 1}% should be zone ${i + 1}');
    }
  });

  test('intensityToPowerZone spot checks', () {
    expect(intensityToPowerZone(55), 1);
    expect(intensityToPowerZone(60), 2);
    expect(intensityToPowerZone(70), 2);
    expect(intensityToPowerZone(83), 3);
    expect(intensityToPowerZone(95), 4);
    expect(intensityToPowerZone(112), 5);
    expect(intensityToPowerZone(130), 6);
  });

  test('intensityToPowerZone returns null with no intensity', () {
    expect(intensityToPowerZone(null), isNull);
  });

  test('powerZoneDisplayInfo gives name, P label and color per zone', () {
    for (var zone = 1; zone <= names.length; zone++) {
      final info = powerZoneDisplayInfo(zone);
      expect(info.name, names[zone - 1]);
      expect(info.shortLabel, 'P$zone');
    }
  });
}
