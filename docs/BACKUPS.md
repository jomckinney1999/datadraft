# Backups and restore

What protects DataDraft's data, what doesn't, and the exact steps to take a backup and to restore one. Written 2026-12-08 for the beta.

## What there is to lose

The Supabase project **DataDraft** (`dimllzzsccspnlcijvmd`, us-east-2, Postgres 17) holds everything a member has that isn't in their own browser:

| Data | Where | If it were lost |
| --- | --- | --- |
| Accounts (email, sign-in providers) | `auth.users` | Members would have to sign up again. |
| Progress (lessons, solved questions, XP, streaks) | `public.learner_progress` | **Largely recoverable**: every signed-in browser keeps its own copy in localStorage, and the merge unions lessons and solves and keeps the larger counters, so the next sign-in pushes it back up. A member who only ever used one browser and cleared it is the loss. |
| Profiles (username, favourite team) | `public.profiles` | Re-picked on next sign-in (the team draft). |
| Waitlist emails | `public.waitlist` | Gone. |
| Coach meter | `public.coach_usage` | Harmless; today's counts reset. |
| Season Pass (`subscriptions`) | `public.subscriptions` | Empty while `PAYWALL_LIVE` is off. Once selling, Stripe is the source of truth and its webhook can rebuild it. |

The **schema** is never at risk: it's `supabase/migrations/0001`–`0012` in this repo, applied in order.

On 2026-12-08 the database held 1 profile, 2 progress rows and nothing else, so today a loss would cost almost nothing. That changes the day the beta invites go out.

## What Supabase does for us today: nothing restorable

The organisation is on the **Free plan**. Supabase takes and shows restorable daily backups only on Pro (7 days), Team (14) and Enterprise (30), and its docs tell Free projects to export their own data with `supabase db dump` and keep it off-site.

Two more Free-plan facts:
- **A Free project pauses after a week with no traffic.** Paused isn't deleted (it's restored from the dashboard), but sign-in and sync stop until it is.
- **Deleting the project deletes every backup with it.** Never delete it to "start fresh".

## Recommendation

1. **Before the beta invites:** take one manual backup (below) and keep it somewhere private, such as an encrypted folder or a password manager's file store. **Never commit it**: the repo is public and the dump holds member emails.
2. **While on Free:** take a fresh backup every week of the beta, and before any migration that drops or rewrites a column.
3. **Before selling anything:** move the organisation to **Pro** ($25/month). That gives 7 days of daily backups with a one-click restore. Point-in-time recovery (from ~$100/month) isn't worth it at this size.

A scheduled dump from GitHub Actions was considered and rejected: the repo is public, so its artifacts can be downloaded by anyone, and encrypting them would put a key in the workflow for a gain the Pro plan gives better.

## Taking a backup

You need the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and Docker running (the CLI runs `pg_dump` in a container), on your own computer.

1. In the dashboard, open **Connect** and copy the **Session pooler** connection string. Put the database password in it; reset it under **Database → Settings** if you don't have it. Keep it in your shell only, never in a file in the repo.
2. Run, in an empty folder outside the repo:

```sh
export DB_URL='postgresql://postgres.dimllzzsccspnlcijvmd:[PASSWORD]@aws-0-us-east-2.pooler.supabase.com:5432/postgres'
stamp=$(date +%Y-%m-%d)
supabase db dump --db-url "$DB_URL" -f "roles-$stamp.sql" --role-only
supabase db dump --db-url "$DB_URL" -f "schema-$stamp.sql"
supabase db dump --db-url "$DB_URL" -f "data-$stamp.sql" --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

(Copy the real pooler host from the Connect panel; it may differ from the one above.)

3. Check `data-*.sql` has a `COPY auth.users` and a `COPY public.learner_progress` block, then move the three files somewhere private.

`supabase db dump` includes `auth.users`, so accounts come back with the data. It leaves out Supabase's internal schemas, which is why it's used instead of raw `pg_dump`.

## Restoring

Restore into a **new** project and switch the site to it. Never restore over the live one while it still has data you might want.

1. Create a project at [database.new](https://database.new) in the same region.
2. Get its Session pooler connection string as above, then:

```sh
psql \
  --single-transaction \
  --variable ON_ERROR_STOP=1 \
  --file roles-YYYY-MM-DD.sql \
  --file schema-YYYY-MM-DD.sql \
  --command 'SET session_replication_role = replica' \
  --file data-YYYY-MM-DD.sql \
  --dbname "$NEW_DB_URL"
```

If it stops on an `ALTER ... OWNER TO "supabase_admin"` line, comment those lines out of the schema file. If it stops on `GRANT "postgres" TO "cli_login_postgres"`, comment that line out of the roles file. Supabase's guide lists both.

3. Set up the new project as the old one was, because none of this is in a dump:
   - **Authentication → URL Configuration:** Site URL `https://getdatadraft.com`, redirect URLs `https://getdatadraft.com/**` and `http://localhost:3000/**`.
   - **Authentication → Providers:** Google (the same client ID as `GOOGLE_CLIENT_ID` in `lib/site.ts`) and GitHub, with each provider's console redirect pointed at the new project's callback.
   - **Authentication → Emails:** paste the three templates from `supabase/templates/`, and the Brevo SMTP settings.
   - Leaked-password protection, if it was on.
4. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the new publishable key) and `SUPABASE_SERVICE_ROLE_KEY` to the new project's, then redeploy.
5. Check:
   - `select count(*) from auth.users;` and the same on `public.learner_progress` match the backup.
   - Supabase's security advisor is clean apart from what it flagged before.
   - Signing in on the site with a real account shows its progress.

Members' old sessions stop working (the new project signs with a different key), so everyone signs in once more. Their browsers then push anything newer than the backup.

## Migrations

The project's migration log records 0003–0006 and 0008–0012. 0001, 0002 and 0007 were applied by hand in the SQL editor before the log existed; their tables, columns and checks are in the database (checked 2026-12-08). So the folder is the schema. When a new migration is applied, add the file here in the same commit.
