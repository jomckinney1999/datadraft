# DataDraft — beta analytics plan

Written 2026-12-07. This is a measurement plan. It does not add a tracker, a cookie, or a custom event. Installing anything else needs Jo's approval, and it has to stay consistent with the draft privacy note: Vercel Web Analytics, cookieless, no analytics cookies.

## What exists today

Vercel Web Analytics is in the site. On the free plan it shows page views by path, referrer, country, and device. It does not show query strings, custom events, or campaign tags. The product rewrites a few of its own share links into path markers (`/~chart`, `/~challenge`, `/~share`, `/pricing/~from-…`) so those arrivals are visible. `/demo` and `/brand` are not counted.

That is enough to see whether strangers open the homepage, a question, a course, or pricing. It is not enough to see who signed up, who finished a lesson, or who came back on day 7 as a person. Those answers, for a 25-person beta, come from the invitation list and the feedback sheet. Do not buy a product-analytics suite for 25 people.

## How to read the beta without new tools

Keep a private roster next to the feedback sheet:

`name | tag | device | invited | accepted | script finished | signed in | first correct challenge | would return | notes`

Fill "signed in" and "first correct challenge" from their note, not from a guess. Fill "would return" only from their own words.

Use Vercel for the anonymous layer: homepage views, `/questions` views, `/learn` views, `/account` views, `/pricing` views, and referrers during the two weeks. Compare the two weeks with the two weeks before invitations, so a LinkedIn post is visible as a spike rather than as a feeling.

Do not treat a page view as a person. One tester refreshing is several views. The roster is the person. Vercel is the crowd.

## Metrics

Each metric says what it measures, why it matters, how to calculate it for this beta, and what data that needs. "Later" means it is the right metric once accounts and billing are real, and it is not available from today's analytics.

### Acquisition

**Website visitors.** How many browsers opened the site. Matters because invitations should move this number, and a post that does not is the wrong channel. Calculate distinct visitors in Vercel for the cohort window, and say the comparison window beside it. Needs the analytics that are already on. It is not a count of invited people.

**Signup conversion.** Invited people who ended step 5 signed in, divided by people who accepted. Matters because the beta's promise is a returning learner, and a learner without an account is stuck on one browser. Calculate from the roster. Needs their note, plus a live sign-in that works. Vercel `/account` views are a weak hint, not the conversion.

**Referral sources.** Which channel produced acceptances. Matters because the next 25 should come from the channel that actually replied. Calculate acceptances by channel on the roster (personal, LinkedIn, fantasy chat, data community, university). Vercel referrers are the anonymous check on public posts. A personal email will not show as a referrer.

**Landing-page conversion.** Visitors who reached a question or a course, divided by homepage visitors. Matters because the first screen has two asks, and this says whether anyone takes one. Calculate `/questions` plus `/learn` views over homepage views in the same window, and label it a view ratio, not a person ratio. Needs only current analytics. It will over-count refreshes.

### Activation

**Account creation.** People who received a magic link and finished it. Same as signup conversion for this product, because there is no password signup separate from sign-in. Calculate from the roster. Later, count new accounts on the auth provider. Do not turn that count on by pasting user emails into a doc.

**First lesson started.** Accepted testers who opened "Meet the Stat Sheet," divided by acceptances. Matters because the script's beginner path is the course, and a dashboard that never leads there is a miss. Calculate from step 7 in their notes.

**First challenge completed.** Accepted testers who got an Accepted result on a question. Matters because a lesson can be finished by reading, and a correct result is the moment the product is real. Calculate from step 8.

**Time to first successful challenge.** Minutes from opening the question to Accepted. Matters because the homepage talks about a short daily habit. If the median is over 15 minutes for the fan group, the daily is not a daily. Calculate the median of the times they report. If they did not time it, leave the cell blank. Do not invent a stopwatch in the product for the beta.

### Engagement

**Daily active users.** People who did a question, a lesson, a duel, or a dashboard visit on a given day. Matters after the script, as the return habit. For 25 people, count roster names who reply that they came back, by day. Later, this is a distinct signed-in user with a learning event that day. A Vercel daily visitor count is the public-site version and mixes testers with strangers.

**Weekly active users.** The same, over seven days. For the cohort, it is "accepted testers who did anything on the site during the week," from the roster. This is the denominator for the free-to-paid guess in `docs/OFFER.md` later. It is not that guess yet.

**Lessons completed.** Count of lessons a tester finished. The account page shows a lessons number when they are signed in. Ask them to read that number at step 11 if sign-in worked. Sum it. A view of `/learn/u1-l1` is not a completion.

**Challenges attempted.** Submits, including misses. Their note for step 8 (they were asked for two submits) is the beta count. Later, this is a server log of graded submits. Do not add that log from this plan.

**Questions answered correctly.** Accepted results. Same source as first challenge completed, plus anyone who kept going. A correct answer the grader rejected is a content or coding bug, not a success, and belongs on the feedback sheet.

**AI Coach usage.** Times Ask Coach returned a tip, times it fell back, times it was absent. Matters because the coach is easy to over-claim. Tally the three outcomes from step 10. A fallback is a successful test of the fallback, and a separate product issue if the gateway was supposed to be on.

### Retention

**Day-one retention.** Accepted testers who opened the site again the next day, divided by acceptances. Matters because the product bets on returning, not on finishing a course once. Calculate from a day-2 reply or from their own "I came back" note. This will be sparse. Report the fraction and the small denominator. Do not smooth it.

**Day-seven retention.** The same on day 7, after the return reminder. The reminder itself will inflate this. Say "day-7, after one reminder" so it is not compared later with an organic day-7.

**Day-thirty retention.** Too early for this cohort. Define it now so the second cohort can use it: accepted testers with any learning event on day 30, divided by acceptances, with no extra reminder on day 30. Data needed later: a signed-in event log, or a one-question check-in Jo sends. Do not send a day-30 prompt until day 7 has been read.

**Returning learners.** People with activity on two different days. A stricter and more honest number than a single streak chip. Calculate from the roster.

**Learning streaks.** The streak shown on Account or the dashboard. It counts showing up, and the question streak is a different claim. Ask them which number they saw, and do not add the two together.

**Course completion.** Testers who finish every live lesson in a course. Not a beta goal. Record it if it happens. Do not nudge anyone to finish SQL Fundamentals during the two weeks.

### Monetization

**Pricing-page visits.** Views of `/pricing` during the window. Matters only as a curiosity signal. A high number during a learning beta can also mean they thought they were blocked. Read it next to feedback rows whose kind is confusion and whose step mentioned a price.

**Upgrade interest.** Waitlist joins, and notes that say they would pay. The waitlist form exists. Do not count a view as interest. If the waitlist storage is not something Jo can export without a product change, count only the people who say in their reply that they joined or that they would pay. Write that limitation down rather than estimating.

**Waitlist signups.** People who asked to hear when the Season Pass opens. Same rule. Do not email the waitlist from this beta. `docs/OFFER.md` already limits that list to people who asked, with an unsubscribe, and those emails are for a later launch.

**Subscription conversion.** Not in this beta. Checkout is off and returns 403. The later calculation is new paying subscribers divided by weekly active users, over 30 days, with the 2–5% range in `docs/OFFER.md` as the question to test, not as a number to hit by copying it into a chart.

**Monthly recurring revenue.** Not in this beta. When billing is live, it is the sum of active subscription value per month from Stripe, not from the pricing page. Founding annual plans need a written rule (spread over 12 months, or counted in the month paid) before anyone reports MRR. Do not invent the rule in a spreadsheet.

## What a good first readout looks like

On day 14, one page:

- Acceptances and finished scripts, out of 25 invited
- Sign-in failures
- Median time to a correct SQL answer, for fans and for analysts separately
- The script step with the most high-priority notes
- How many said they would open it again
- Homepage, question, course, and pricing views versus the prior two weeks

If sign-in failed for more than a third of people who tried it, the next action is to fix sign-in before inviting anyone else. If sign-in worked and almost nobody would come back, the next action is the first screen and the first question, not a new sport or a new email tool.

## Privacy

- The roster holds names of people Jo invited. It is not analytics telemetry and it does not go in the git repo.
- Vercel remains cookieless. Do not add a marketing pixel for the LinkedIn post.
- Do not record the text of their queries in the roster. A bug report may quote a query when the grader is wrong. That quote stays on the feedback row.
- When the draft privacy policy is updated for real, this plan has to match it. Today the draft already describes cookieless page views and session cookies only for sign-in.

## Later, only with approval

If the second cohort is larger than email can hold, the smallest next step is a handful of cookieless product events on actions the roster already asks about: account created, lesson finished, answer accepted, coach fallback. Not a session replay tool. Not a heatmap. Not a second analytics vendor "just in case." The technical workstream would add those. This plan does not.
