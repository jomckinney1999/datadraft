-- 0011: a daily count of Ask Coach, so one account cannot spend the model budget.
--
-- The gateway budget on the project is still the hard stop. This is the
-- per-person stop: eight questions a day without a Season Pass once the
-- paywall is on, forty with a Pass (and while the paywall is off).
-- The route writes these columns itself. If this migration is not applied,
-- that write fails alone and Coach falls back to the in-memory hourly cap.
--
-- Additive and safe to re-run.
--
-- The signed-in browser can update its own progress row, so these two
-- columns are taken out of that grant. The coach route writes them with
-- the service role, which is the only way the cap stays a cap.

alter table public.learner_progress
  add column if not exists coach_day text not null default '',
  add column if not exists coach_asks integer not null default 0;

revoke update (coach_day, coach_asks) on public.learner_progress from anon, authenticated;
