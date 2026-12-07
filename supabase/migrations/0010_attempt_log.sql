-- 0010: graded attempts follow the account.
--
-- The browser log (lib/attempt-log.ts) records each Submit: pass or miss,
-- how long it took, and whether a hint was open. It does not store the
-- learner's code or the expected result. Without this column a solve on a
-- laptop still opens on a phone as if those misses never happened.
--
-- jsonb, not a row per try: a question keeps at most a few dozen tries, and
-- the client merges by union before it writes. NOT NULL so a missing value
-- cannot wipe a book on the way through progress sync.
--
-- Additive and safe to re-run. The client writes this column in its own
-- update. If this migration has not been applied, that update fails on its
-- own and lesson progress still syncs.

alter table public.learner_progress
  add column if not exists attempts jsonb not null default '{}'::jsonb;
