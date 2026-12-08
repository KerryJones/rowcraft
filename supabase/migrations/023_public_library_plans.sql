-- Plan visibility, mirroring workouts.
--
-- Why: the only select policy on training_plans was `to authenticated` with
-- `is_active = true`, so (a) every plan page returned 404 to logged-out
-- visitors and crawlers, including the pages the Pete Plan blog post links
-- to, and (b) any logged-in user could read every user-created plan.
--
-- Library plans (author_id is null) are always public. User-created plans get
-- an is_public flag like workouts; existing user plans default to private.

alter table public.training_plans
  add column is_public boolean not null default false;

drop policy "Anyone can read active training plans" on public.training_plans;

create policy "Anyone can read active library plans"
  on public.training_plans for select
  using (is_active = true and author_id is null);

create policy "Anyone can read public plans"
  on public.training_plans for select
  using (is_active = true and is_public = true);

create policy "Users can read own plans"
  on public.training_plans for select
  using (auth.uid() = author_id);
