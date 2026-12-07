-- 0008: the question bank's progress follows the account.
--
-- learner_progress mirrored the lesson half of `Progress` (lib/progress.ts)
-- but not the question bank, which has been the centre of the product since
-- 2026-09-30: a member who solved forty questions on a laptop opened their
-- phone to zero. These are the `Progress` fields that say what someone has
-- done there.
--
-- Same rules as 0005: NOT NULL with a zero-ish default, because
-- lib/progress-sync.ts merges by union (the solved ids) and max (the
-- counters), and a NULL would poison that. The solve calendar, drafts and
-- saved questions stay per browser on purpose (CLAUDE.md, "workbench").
--
-- Additive and safe to re-run.

alter table public.learner_progress
  add column if not exists solved_questions text[] not null default '{}',
  add column if not exists qotd_streak integer not null default 0,
  add column if not exists qotd_last_day text not null default '',
  add column if not exists days_active integer not null default 0;
