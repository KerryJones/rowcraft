'use client';

import type { Workout } from '@/lib/types';
import { WorkoutGraph } from '@/components/workout-graph';
import { formatWorkoutType, formatDuration, formatDistance, getWorkoutTypeBadgeColor } from '@/lib/utils/format';
import { getEffectiveFtp } from '@/lib/utils/ftp';
import { computeTotalDistance, computeSegmentCount, estimateTotalSeconds, computeDominantZone } from '@/lib/utils/workout';
import { getPowerZone } from '@/lib/utils/power-zones';
import { GitFork, Layers } from 'lucide-react';

interface WorkoutCardProps {
  workout: Workout;
  onClick: () => void;
  ftpWatts?: number | null;
}

export function WorkoutCard({ workout, onClick, ftpWatts }: WorkoutCardProps) {
  const totalDistance = computeTotalDistance(workout.segments);
  const segmentCount = computeSegmentCount(workout.segments);
  const dominantZone = getPowerZone(computeDominantZone(workout.segments));
  const estimatedSecs = estimateTotalSeconds(workout.segments, getEffectiveFtp(ftpWatts ?? null));

  // Hero stat: distance for distance workouts, estimated duration for everything else
  const heroValue = totalDistance !== null
    ? formatDistance(totalDistance)
    : formatDuration(estimatedSecs);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer flex-col gap-2.5 rounded-xl border border-gray-800 bg-gray-900 p-4 text-left transition-colors hover:border-gray-600"
    >
      {/* Top row: title + type badge + zone */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-mono text-2xl font-bold text-white">{workout.title}</h3>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getWorkoutTypeBadgeColor(workout.workout_type)}`}>
            {formatWorkoutType(workout.workout_type)}
          </span>
          {dominantZone && (
            <span
              className="rounded-full px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: `${dominantZone.color}33`, color: dominantZone.color }}
              title={`${dominantZone.label} power zone`}
            >
              {dominantZone.shortLabel}
            </span>
          )}
        </div>
      </div>

      {/* Segment graph */}
      <div className="w-full">
        <WorkoutGraph segments={workout.segments} variant="card" ftpWatts={ftpWatts} />
      </div>

      {/* Hero stat */}
      <span className="font-semibold text-white">{heroValue}</span>

      {/* Metadata + Tags row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {workout.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-400"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Layers className="h-3 w-3" />
            {segmentCount}
          </span>
          {workout.fork_count > 0 && (
            <span className="flex items-center gap-1">
              <GitFork className="h-3 w-3" />
              {workout.fork_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
