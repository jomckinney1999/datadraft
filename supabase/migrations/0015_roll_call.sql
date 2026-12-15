-- 0015: Roll Call on the account (lib/roll-call-store.ts), 2026-12-15.
--
-- One jsonb column on the member's own progress row: today's board (the
-- list's id, the players found, the misses, the clues used, when it started
-- and ended) and the score for each day played, the newest 400 kept. With it
-- a member plays each day's board once, whatever the device. It inherits
-- learner_progress's row-level security: a member reads and writes only
-- their own row.
--
-- The check keeps it a small object (a year of scores is about 8 KB).

alter table public.learner_progress
  add column if not exists rollcall jsonb;

alter table public.learner_progress
  drop constraint if exists learner_progress_rollcall_shape;

alter table public.learner_progress
  add constraint learner_progress_rollcall_shape check (
    rollcall is null
    or (
      jsonb_typeof(rollcall) = 'object'
      and octet_length(rollcall::text) <= 32000
    )
  );
