-- RowCraft Seed Data
-- Generated workout SQL lives in seeds/gen_*.sql (built from YAML definitions)
-- To regenerate: make build-seeds (or: cd scripts && npx tsx build-seeds.ts)
--
-- Power zone reference (% of FTP watts). Boundaries come from
-- packages/shared/power-zones.json — the single source of truth that
-- scripts/build-seeds.ts reads when deriving target_power_zone from a
-- workout's intensity. Keep this comment in sync with that file.
--   P1 Recovery:   below 56%  | e.g. 55% recovery rows
--   P2 Endurance:  56-75%     | 60% warmups, 70% steady state
--   P3 Tempo:      76-90%     | 83%
--   P4 Threshold:  91-105%    | 95%
--   P5 VO2max:     106-120%   | 112%
--   P6 Anaerobic:  121%+      | sprints
-- Heart-rate zones (packages/shared/hr-zones.json) are a separate scale for
-- live and recorded heart rate. target_hr_zone is a legacy key kept for app
-- builds that predate power zones.

-- Functions
\ir seeds/00_functions.sql

-- Workouts (generated from packages/shared/workouts/*.yaml)
\ir seeds/gen_all_workouts.sql

-- Training plans (generated from packages/shared/plans/*.yaml)
\ir seeds/gen_training_plans.sql
