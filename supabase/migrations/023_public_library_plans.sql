-- Let logged-out visitors (and search crawlers) read library training plans.
--
-- Why: /plans/[slug] queries with the visitor's session, and the only select
-- policy on training_plans is `to authenticated`, so every plan page returned
-- 404 to anonymous visitors — including the pages the Pete Plan blog post
-- links to.
--
-- Only library plans (author_id is null) are exposed. User-created plans stay
-- readable by authenticated users only.

create policy "Anyone can read active library plans"
  on public.training_plans for select
  to anon
  using (is_active = true and author_id is null);
