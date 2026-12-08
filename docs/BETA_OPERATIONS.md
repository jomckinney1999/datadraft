# DataDraft — beta operations

Written 2026-12-07. This is the customer-experience workstream for the first invited beta. It does not change the product. Technical beta-readiness (sign-in, accounts, lessons, progress sync, Ask Coach, payments, security) stays with the other workstream.

Companion docs:

- [BETA_TEST_SCRIPT.md](BETA_TEST_SCRIPT.md) — the 20-minute session
- [BETA_FEEDBACK_FRAMEWORK.md](BETA_FEEDBACK_FRAMEWORK.md) — how a report becomes a task
- [BETA_ANALYTICS_PLAN.md](BETA_ANALYTICS_PLAN.md) — what to measure, and what we can measure today
- [BETA_LAUNCH_CHECKLIST.md](BETA_LAUNCH_CHECKLIST.md) — blockers versus later work

## What is true today

Checked against the repo and the 2026-12-07 product audit. "Built" means the page or behavior exists in the product. "Confirmed on the live site" is a separate bar. The December audit did not sign in, did not pay, and did not exercise Ask Coach.

| Claim | Status |
|---|---|
| Public site | Live at https://getdatadraft.com |
| Home page | Live. First visit plays a title screen (press a key, or tap on a phone). Two asks: solve today's question, and chart your league. Sport choice sits under the headline: Football, Baseball, Basketball. |
| Courses | Live at `/learn`. SQL Fundamentals starts at `/learn/track/sql-fundamentals`. First lesson is "Meet the Stat Sheet" at `/learn/u1-l1`. |
| Questions | Live at `/questions`. Wrong SQL gets Query Doctor. Hints are a ladder. A right answer shows Accepted. |
| Dashboard | Live at `/dashboard`. |
| Welcome map | Live at `/welcome`. A short tour can be opened from that page. This is a page, not an email. |
| Account | Live at `/account`. A magic link, a password, Google, and GitHub are on the page. **Live sign-in confirmed 7 Dec 2026:** a signed-out browser requested a link for datadraftofficial@gmail.com, the link was opened once, and after a refresh `/account` still showed that email, the words signed in, and progress synced (200 XP, 1 lesson, 1 streak). The same browser still had the Jojo locker and the drafted team. |
| Progress | In the browser always. When sign-in works, `/account` says progress synced and shows XP, lessons completed, and streak. |
| Ask Coach | Built. If the AI Gateway cannot answer, the request returns 503 and the screen falls back to the written hint or Query Doctor. Treat a missing coach reply as a recorded result, not as a reason to stop the session. |
| Season Pass | Not for sale. `PAYWALL_LIVE` is off. `/pricing` is a pitch and a waitlist. Checkout answers 403. Do not ask testers to buy anything. |
| Support | A panel on the site opens the visitor's own email app. There is no ticket inbox inside DataDraft. |
| Analytics | Vercel Web Analytics, cookieless, page views only on the free plan. It does not record lesson completion, sign-in, or a custom "beta" event. |
| Legal pages | Drafts in `docs/legal/`. They are not linked from the footer. Do not send testers to them as if they were published. |
| Automated email | Not built. Every message in this doc is copy a person sends. |

`docs/HANDOFF.md` (August 2026) and `docs/LAUNCH-PLAN.md` (July 2026) describe an older product: a different URL, football only, and progress that never leaves the browser. Do not brief testers from those files. `docs/PLAN.md` is the pricing and positioning source, and its own header says some earlier sections are history. `docs/OFFER.md` is the Season Pass. Nothing in this pack changes those files.

## Who the first cohort is

Invite about 25 people, with names ready to grow the list to 50 only after the first week is readable. Do not open the site as a public beta.

The product is written for one person: a sports fan, often the numbers person in a fantasy league, who wants those skills to be useful at work. SQL is the wall. Excel is familiar. They do not need a promise of a job, and this beta must not make one.

Mix the 25 so the script's four scenarios all get a few people:

| Seats | Who | Why they are here |
|---|---|---|
| 10 | Fantasy fans who are comfortable in a spreadsheet and new to SQL | The person the homepage is written for |
| 5 | Career changers who started a SQL course or a certificate and stalled | Tests whether the first lesson is kinder than the course they quit |
| 5 | Working analysts who already write SQL | Tests whether the questions feel serious, and whether the interface gets in the way |
| 5 | College students in stats, information systems, or a fantasy club | Tests the beginner path and mobile |

Ask each person which row they belong to before they start, and tag the feedback sheet with that row. A working analyst and a first-time SQL learner failing the same step is a product problem. Only one of them failing it is a matching problem.

People we are not recruiting for this round: anyone we would have to pay, anyone we would ask to post a testimonial, bettors, and anyone looking for resume reviews or interview coaching. Those services are not in the product.

## What we tell them

Say this, in ordinary language, before they open the site:

- This is a beta. Some things will be rough. That is why they are here.
- The session is about 20 minutes. They can stop.
- They should use a real email they can open during the session. Sign-in is a link in that inbox, not a password.
- Nothing is for sale. If they see a Season Pass or a waitlist, they can ignore it or join the list. They should not enter a card.
- Football, baseball, and basketball are all on the site. They should pick the sport they already follow. The lesson in the script is the football SQL course, because that is the course we are asking every tester to start.
- Ask Coach may answer, or it may fall back to a written hint. Either result is useful.
- We want their confusion written down. A blank "it was fine" is a failed session for us, not a polite one.

## Participant expectations

Send this as its own short note, or as the second half of the invitation:

1. One session this week, about 20 minutes, on the device we assigned (phone or computer).
2. Follow the script. Wander only after the last step.
3. Send the feedback note the same day, even if they only finished part of it.
4. Do not post bugs publicly while the cohort is small. Reply to the person who invited them.
5. Do not share answer keys. The questions are the same for everyone that day.
6. Progress in a browser without an account stays in that browser. If they care about keeping it, finish the sign-in step.

We are not offering payment, a free year, or a job lead. If we later offer founding pricing, that is a separate note, and only after the gates in `docs/OFFER.md` are actually cleared.

## Onboarding messages

None of these are wired to send themselves. They are the words to use. They do not mention a learner count, a salary, or a guarantee.

### Welcome email

Subject: You're in the DataDraft beta

> Hi {first name},
>
> You're one of a small group trying DataDraft before we open it up. It's a place to practise SQL, Python, Excel, and R on the sports you already follow. Football, baseball, and basketball are all in there.
>
> This week I'd like about 20 minutes. The script is attached. Use a computer or a phone, whichever I marked on your note, and an email you can open while you do it. Sign-in is a link we email you. There is no password.
>
> Nothing is for sale. If you see a Season Pass, that's a waitlist, not a checkout.
>
> When you're done, reply with what confused you. A short note is more useful than a polished one. If you get stuck before the end, reply from there.
>
> Thank you for being early.
>
> Jo

### First login

There is no separate welcome modal beyond what the product already does. After a successful magic link, `/account` shows the email address and, when sync works, XP, lessons, and streak. If the account has no favorite team, the page opens a team draft. That is the product's own first-login moment. Do not describe a welcome message that is not on the screen.

What the founder says, in the same thread, after they confirm the link worked:

> You're in. The dashboard is where you pick up next time: https://getdatadraft.com/dashboard
>
> If a team draft is on the screen, pick the club you actually watch. It does not lock you out of the other sports.

### Beginner guidance

For the ten fans and five career changers, add this under the welcome email:

> Start with Courses, then SQL Fundamentals, then the first lesson, "Meet the Stat Sheet." You do not need to know football play calls. The page explains the table in front of you.
>
> You get five graded lessons a day. The Practice Field does not use those. For this session, one lesson is enough.

### First lesson

Paste this only if they ask what they are about to do. Do not put it on the lesson page from this workstream.

> "Meet the Stat Sheet" is one possession, not a chapter. You'll read a short brief, then answer a few checks. A right answer moves you up the field. A miss costs a down and shows a short explanation. You are done with the lesson when the drive ends, or after 10 minutes, whichever comes first. Write down the first moment you weren't sure what to tap.

### Course recommendation

Use the welcome page's own line, because it is already true: SQL Fundamentals if they have never written a query. Point working analysts at `/questions` after they have finished the shared script, not instead of it. Point Excel-first people at the Excel course only after the script, as optional homework.

Do not recommend Career Track, a job-title picker, or a resume kit. Those were removed on purpose.

### Incomplete-learning reminder

Send on day 3, only to people who have not replied.

Subject: Still got 20 minutes for DataDraft?

> Hi {first name},
>
> No trouble if the week got away from you. The beta script is still the same 20 minutes, and a half-finished note is still useful.
>
> If something stopped you — the sign-in email, the lesson, the phone layout — reply with that and skip the rest.
>
> Jo

### Return-to-learning reminder

Send on day 7, only to people who finished the script.

Subject: The daily question, if you want it

> Hi {first name},
>
> Thanks again for the session. If you want to keep going, one question a day is the habit the site is built around: https://getdatadraft.com/questions
>
> Your streak and XP stay in the browser you used, and they follow you if you sign in with the same email.
>
> If something has broken since the session, reply to this. That's the most useful thing you can send.
>
> Jo

## Recruitment

Personal network first. Public posts second, and only where the community allows them. One honest post from Jo. No extra accounts, no planted comments.

| Channel | How | What not to do |
|---|---|---|
| Personal network | 15 of the 25 seats. Text or email people who fit a row in the table above. | Don't forward the note to a group chat and hope. Name the person. |
| LinkedIn | One post from Jo's account after 10 personal invites are out. Lead with a real chart or a real question, then say a 25-person beta is open. | No "excited to announce," no job claim, no paid boost until we have read the first 10 sessions. |
| Fantasy communities | A league group chat Jo is actually in. For Reddit, read the subreddit rules first. `docs/OFFER.md` already says to lead with the thing (a chart, a question), not the product. | r/fantasyfootball and similar boards often limit promotion. If the rules forbid it, do not post. |
| Data communities | r/SQL, r/dataanalysis, a local meetup. Same rule: the question or the chart is the post. The beta ask is one line and a way to reply. | Do not drop the invitation with no work beside it. |
| Universities | One professor or one club officer Jo knows, asking for five students, with the script attached. | No mass mail through a department list. |

### Invitation

Subject: A 20-minute beta of something I built

> Hi {first name},
>
> I built DataDraft, a site for practising SQL and a few other data tools on football, baseball, and basketball. I'm inviting about 25 people to try it before it opens wider. You'd be a good one because {one true sentence: you run the spreadsheet in our league / you stalled on a SQL course / you already write queries / you're in the stats club}.
>
> It's a beta. Rough edges are the point. The session is about 20 minutes on a {computer or phone}, then a short reply about what confused you. Nothing is for sale, and I won't ask you to post about it.
>
> If you want in, reply and I'll send the script. If this week is bad, no worries.
>
> Jo

### Landing-page copy

Do not add a beta banner or rewrite the homepage from this workstream. If a one-paragraph note is needed for people who arrive from the LinkedIn post, send it in the post itself, or as the first lines of the script. Suggested post close:

> It's a beta, and I'm only taking about 25 people this round. Comment or message me if you want the 20-minute script. You don't need an account to try today's question: https://getdatadraft.com

### Feedback request

Send as the last line of the script, and again if they finish without writing:

> Reply with three things: where you got stuck, what you thought the site was for before you started, and whether you'd open it again this week. One sentence each is enough.

### Follow-up

Day 2, only if they accepted and have not started:

> Checking in once. The script's first step is just opening the site. If sign-in is the part you're avoiding, skip it and say so.

### Test completion

> Got it. I'm reading every note from this group before I change anything. If I need you to retry one step, I'll ask. You don't need to do anything else.

## Help center

This is a structure, not a new site. The live sign-in check passed on 7 Dec 2026, so the account articles below are no longer held. The script is still what a tester gets. Do not publish this as a help site.

Each article below is safe to write because the behavior was verified in the product. Articles marked **hold** must not be published as instructions yet.

| Article | What it may say | Hold? |
|---|---|---|
| Getting started | Open https://getdatadraft.com. On a first visit, press a key or tap to leave the title screen. Pick a sport. You can solve today's question without an account. | No |
| Creating an account | Account is in the header. Enter an email and ask for a link. Click it once, soon. Check spam if it is not there in a minute. The page also offers a password, Google, and GitHub. | No. Confirmed with a live link on 7 Dec 2026. |
| Signing in | Same page. The shared path is the email link. A password, Google, and GitHub are also on the page. | No. Same check. |
| Resetting access | Request a new link. An old link expires and works once. The screen says this. After sign-in, Account has Set or change password. The password-reset email itself has not been opened yet. | Do not describe the reset email as tested. |
| Navigating courses | Courses in the header, then a course, then a lesson on the path. SQL Fundamentals is the beginner course. | No |
| Completing a challenge | On a question, write the answer and submit. Ctrl+Enter or Cmd+Enter also submits. Accepted means the result matched. | No |
| Understanding a miss | SQL questions get Query Doctor: a sentence about the shape of the mistake, not the answer. Lessons show a short explanation and cost a down. | No |
| Using hints | Questions have a hint ladder. Open one step, try again, then the next. | No |
| Using Ask Coach | After a miss, "Ask Coach" can send the diagnosis, not the answer key. If it cannot answer, the written hint is still there. | Say the fallback. Do not promise a reply. |
| Tracking progress | XP, streak, and finished lessons show on the dashboard and on Account after sign-in. Without an account they stay in that browser. | No. On 7 Dec 2026 the signed-in account said progress synced and showed 200 XP, 1 lesson, and a streak of 1, and those were still there after a refresh. |
| Reporting a problem | Use the support panel. It opens an email. Include the page, the device, and what you expected. | No, with the caveat that it depends on the person's mail app |
| Account settings | Signed-in Account shows the email, XP, lessons, and streak, and can start a team draft. Billing controls stay hidden while the Season Pass is not for sale. Sign out, Set or change password, and Delete account were visible on 7 Dec 2026. | Do not say a card can be changed. Do not say deletion was tried. The button is on the page; it was not used. |

## How a beta week runs

1. Jo sends 25 invitations over two days. Ten are people Jo can text if something breaks.
2. Each acceptance gets the script and a row tag (fan, changer, analyst, student) plus a device (desktop or phone).
3. Notes land in `DataDraft Beta/DataDraft-beta-cohort.xlsx`, next to the repo, not in git. Roster and Feedback are the two tabs. Summary counts them.
4. Once a day, Jo reads new rows and marks priority. Critical and high get a same-day look. This workstream does not patch the product.
5. On day 7, count finished sessions, sign-in failures, and "I would open it again."
6. On day 14, decide: invite the next 25, hold invitations until named blockers are fixed, or stop.

A successful first cohort is not 25 signups. It is at least 15 finished scripts, every report triaged, and a written decision on day 14.

## Coordination

This workstream may edit the five `docs/BETA_*.md` files. It does not:

- change authentication, account, or billing code
- redesign the site or shared navigation
- change course or lesson status
- edit `docs/PLAN.md`, `docs/OFFER.md`, `docs/HANDOFF.md`, or the legal drafts
- add analytics, a chat vendor, or an email vendor
- deploy

Live sign-in confirmed: **7 Dec 2026.** On https://getdatadraft.com, a browser that was signed out asked for a link to datadraftofficial@gmail.com. The new message was opened once. The link landed on `/dashboard`. `/account` showed **signed in**, that email, and "Progress synced." A refresh kept the same heading, the same email, 200 XP, 1 lesson, and a streak of 1. The locker in that browser was still Jojo, Washington, with the earlier lesson and questions. Invitations stay held until the founder dry run (stage 4) is written up. Do not invite from this line alone.
