-- Concept2 Logbook result id for each synced workout.
--
-- Why: synced_to_c2 was set on any 2xx from Concept2, and from 2026-12-10
-- results were marked synced that never reached the user's logbook. The sync
-- route now only marks a result synced when Concept2 returns 201 with the
-- created result, and stores its id here so a synced result can be looked up.

alter table public.workout_results
  add column c2_result_id bigint;
