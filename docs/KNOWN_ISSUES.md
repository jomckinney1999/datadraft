# Known issues

Real problems found and not yet fixed. Give each one where it lives, why it matters and who found it. Delete an entry when the fix ships.

- **The verifier can't run R keys in Node** (long-standing). `node scripts/check-r-keys.mjs` runs them in local R by hand.
- **Locally, the verifier reports pandas download failures** in a cloud session, where Pyodide can't fetch its packages. CI on GitHub runs it in full.
- **The Season Pass paths that only run with `PAYWALL_LIVE` on have never been tested end to end:** the gates, checkout, the portal and the founding count. See `CLAUDE.md`.
- **A second device pulling an account's progress hasn't been tested on production** (beta roadmap A1, stage 16). Sign-up, sign-in and the upload were verified on 2026-12-07; the pull needs the owner's hand test with a real inbox.
- **Supabase caps a custom mailer at about 30 auth emails an hour** (Brevo, from `no-reply@getdatadraft.com`), and the same address waits 60 seconds between requests. Fine for a small beta; raise it in Supabase before a bigger invite.
