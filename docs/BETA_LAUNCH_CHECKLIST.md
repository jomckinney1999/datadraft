# DataDraft — beta launch checklist

Written 2026-12-07. "Launch" here means inviting the first 25 people. It does not mean turning on the Season Pass, Stripe, or a public signup banner.

Owners: Jo runs the invitations and the sheet. The technical workstream owns anything that changes the product. This checklist does not authorize a deploy.

## Critical blockers

Do not send the first invitation until every line in this section is true.

- [x] Jo has completed one magic-link sign-in on https://getdatadraft.com, in a browser that was signed out, and has written the date in `docs/BETA_OPERATIONS.md` under "Live sign-in confirmed." (7 Dec 2026, datadraftofficial@gmail.com.)
- [x] That same account still shows the email on `/account` after a refresh, and a solved question or a finished lesson is still recorded in that browser. (After refresh: signed in, the same email, 200 XP, 1 lesson, streak 1. The locker still showed the drafted team and the earlier lesson.)
- [x] A wrong SQL answer on a live question shows Query Doctor or a hint, and does not show the answer rows. (15 Dec 2026, Opening Day on getdatadraft.com: a wrong week and a misspelt column both got Query Doctor and the hint button; the answer, 25.1, never showed.)
- [x] The support panel still opens an email instead of pretending a message was received inside the site. (15 Dec 2026: a `mailto:` to the beta inbox.)
- [x] `PAYWALL_LIVE` is still off. Checkout is not something a tester can complete. Confirmed by reading the pricing page: the action is a waitlist, not a card form. (15 Dec 2026: `PAYWALL_LIVE = false`, `/api/checkout` answers 403, `/pricing` asks for an email only.)
- [ ] The 25 names are real people Jo can email, tagged fan, changer, analyst, or student, and tagged desktop or phone.
- [x] The private roster and the feedback sheet exist, with the columns in the analytics plan and the feedback framework, and they are not in the git repo. File: `DataDraft Beta/DataDraft-beta-cohort.xlsx`, opened 7 Dec 2026.
- [ ] Jo has read `docs/BETA_TEST_SCRIPT.md` once on the device a beginner will use, and the step numbers still match the site.

If live sign-in fails, the blocker is product work. Do not rewrite the script to skip accounts and call that a launch. The script already lets a tester continue after a failed sign-in, but the cohort should not start on a sign-in we already know is broken.

## Product readiness

Blockers are above. The rest can ship after the first invitations.

- [ ] Ask Coach either answers or falls back on the live site. Record which, in the first founder's own run of step 10. A fallback is not a blocker if the hint is still there.
- [x] Homepage, `/questions`, `/learn`, `/learn/u1-l1`, `/dashboard`, `/account`, `/welcome`, and `/pricing` return a real page. (15 Dec 2026: all 200, and `node scripts/smoke.mjs` passed 8 of 8 on production.)
- [ ] Phone: the title screen dismisses on tap, and the question in step 8 can be typed without sideways scrolling.
- [ ] Legal drafts stay unlinked until they are reviewed. Do not add footer links as part of the beta.
- [ ] No new dependency, analytics tag, or email vendor was added for the beta.

Improvements that wait: shared result-table styling, a real support inbox, automated reminders, coach quality, Python and R first-load time, a published help center.

## Customer experience

- [ ] Invitation, expectations, welcome, day-3 reminder, and day-7 note are the copies in `docs/BETA_OPERATIONS.md`, with the person's name and one true reason they were invited.
- [ ] The script attached is `docs/BETA_TEST_SCRIPT.md`, not a screenshot of an older flow.
- [ ] Desktop and phone assignments are balanced enough that each has at least five people.
- [ ] Beginners are pointed at "Meet the Stat Sheet." Analysts still do that step, then may go deeper.
- [ ] Nobody is promised a job, a certificate, a free year, or a reply to every low-priority note.

## Communications

- [ ] Personal invites go out before any public post.
- [ ] The public post, if any, says beta, says about 25 people, and links the site without a discount code.
- [ ] Reddit or a Facebook group is used only after Jo has read that community's promotion rules.
- [ ] The waitlist is not mailed as part of this beta.
- [ ] Season Pass prices are not repeated in the invitation. If someone asks, the answer is that it is not for sale yet.

## Recruitment

- [ ] At least 15 of 25 seats are people Jo can reach without a public post.
- [ ] The five students, if included, came through one person (a professor or a club officer), not a blast.
- [ ] A reserve list of names exists so the cohort can reach 50 only after day 7 says the first 25 were readable.
- [ ] No tester is also being asked to recruit, post, or review the product in public.

## Testing

- [ ] Every acceptance has the script and a device.
- [ ] Jo has a place to write step-level failures the same day they arrive.
- [ ] One founder pass of the full script is done on desktop and one on a phone, notes included, before strangers do it.
- [ ] Python and R are explicitly out of the 20 minutes.

## Feedback

- [ ] The sheet uses the kinds and priorities in `docs/BETA_FEEDBACK_FRAMEWORK.md`.
- [ ] Critical and high rows get a same-day status, even when the status is "waiting on product."
- [ ] A row is not marked fixed until the step has been seen working.
- [ ] Screenshots with other people's league names are deleted after the bug is written down.

## Analytics

- [ ] Vercel Web Analytics is on, and Jo can open the pages panel.
- [ ] The two weeks before invitations are noted, so the cohort window has a comparison.
- [ ] No extra tracker is installed.
- [ ] Day 14 readout uses the short list in the analytics plan, with small numbers left as fractions.

## Support

- [ ] Jo's mail app will actually receive what the support panel sends, and spam filtering has been checked with one test message.
- [ ] The reply for a sign-in failure is honest and points at the question they can try without an account.
- [ ] Help-center articles stay unpublished while the sign-in articles are still on hold.

## Post-launch review

Day 7:

- [ ] Finished scripts, sign-in failures, and "I would open it again" are counted.
- [ ] The three highest-priority open rows are listed in one note to the technical workstream.
- [ ] A decision is recorded: keep inviting from the reserve list, or hold.

Day 14:

- [ ] The readout page from the analytics plan is written.
- [ ] Every Critical row is fixed or has a reason it is still open.
- [ ] The next action is one of: invite the next 25, pause for named product work, or stop the beta.
- [ ] `docs/BETA_OPERATIONS.md` status table is updated if sign-in, coach, or the support path changed. The August handoff is not rewritten from this checklist.

## Explicitly not this launch

- Flipping `PAYWALL_LIVE`
- Stripe live mode, or asking a tester to be the first card
- A Redshift, Spark, or model-service bill
- New sports, new courses, or a redesigned homepage
- Publishing the draft terms as if a lawyer had signed them
- A public leaderboard, a testimonial, or a learner count
