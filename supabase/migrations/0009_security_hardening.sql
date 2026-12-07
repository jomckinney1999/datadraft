-- 0009: tighten what Supabase's security advisor flagged (2026-12-07),
-- before accounts open to the public.
--
-- 1. weekly_challenges' "viewable by everyone" policy let anyone read the
--    whole row once a challenge opened, `answer` included, which is the
--    column weekly_challenges_public exists to hide. The API roles now get
--    every column but the answer, and the view runs as the caller
--    (security_invoker) instead of as its owner.
-- 2. leaderboard ran as its owner, so anyone could read every member's
--    totals. Nothing reads it yet (CLAUDE.md: the leaderboard comes back
--    when ranks are checked on the server); as the caller, RLS limits each
--    member to their own row until then.
-- 3. The two trigger functions were callable as RPCs. Triggers don't need
--    EXECUTE from the API roles, so it's revoked.
--
-- Safe to re-run.

revoke select on public.weekly_challenges from anon, authenticated;
grant select (id, season, week_number, question, points, opens_at)
  on public.weekly_challenges to anon, authenticated;

alter view public.weekly_challenges_public set (security_invoker = on);
alter view public.leaderboard set (security_invoker = on);

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_learner_progress() from public, anon, authenticated;
