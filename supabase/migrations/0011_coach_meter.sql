-- 0011: a daily count of Ask Coach, so one account cannot spend the model budget.
--
-- The gateway budget on the project is still the hard stop. This is the
-- per-person stop: eight questions a day without a Season Pass once the
-- paywall is on, forty with a Pass (and while the paywall is off).
--
-- Its own table, not columns on learner_progress. The signed-in browser holds
-- a table-level UPDATE grant on learner_progress, and in Postgres revoking a
-- column privilege does not override a table-level grant, so a count kept
-- there could be reset from the browser. This table has RLS on, no policies
-- and no grants for anon or authenticated: only the service role (the coach
-- route) reads or writes it.
--
-- Additive and safe to re-run. If it is not applied, the route's meter read
-- fails alone and Coach falls back to the in-memory caps.

create table if not exists public.coach_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  day text not null default '',
  asks integer not null default 0 check (asks >= 0),
  updated_at timestamptz not null default now()
);

alter table public.coach_usage enable row level security;
revoke all on public.coach_usage from anon, authenticated;

-- An earlier draft of this migration put the count on learner_progress.
alter table public.learner_progress drop column if exists coach_day;
alter table public.learner_progress drop column if exists coach_asks;
