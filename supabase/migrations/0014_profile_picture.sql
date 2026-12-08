-- 0014: the profile picture (lib/avatar.ts), 2026-12-08.
--
-- One jsonb column on the member's own progress row: which kind of picture
-- (photo, provider, team, initials), a colour, an uploaded photo as a small
-- data URL (256px, cropped in the browser), the Google/GitHub picture link,
-- and when it last changed. It inherits learner_progress's row-level
-- security: a member reads and writes only their own row.
--
-- The check keeps it a small object, so the column can't be used as file
-- storage: about 90 KB of photo plus the rest.

alter table public.learner_progress
  add column if not exists avatar jsonb;

alter table public.learner_progress
  drop constraint if exists learner_progress_avatar_shape;

alter table public.learner_progress
  add constraint learner_progress_avatar_shape check (
    avatar is null
    or (
      jsonb_typeof(avatar) = 'object'
      and avatar ->> 'kind' in ('photo', 'provider', 'team', 'initials')
      and octet_length(avatar::text) <= 100000
    )
  );
