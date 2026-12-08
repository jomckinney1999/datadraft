-- Weekly challenge submissions are scored on the server, never by the browser.
--
-- 0001 let a signed-in user insert their own row, including is_correct and
-- points_awarded, which the public leaderboard view sums. Nothing in the app
-- writes this table yet (no rows when this ran, 2026-12-08), so the client
-- insert path goes before any leaderboard ships: a route that checks the
-- answer will write with the service role, which bypasses RLS.
--
-- Members can still read their own submissions.

drop policy if exists "Users can submit their own answers" on public.challenge_submissions;

revoke insert, update, delete, truncate on public.challenge_submissions from anon, authenticated;
