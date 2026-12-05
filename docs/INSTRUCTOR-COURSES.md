# Instructor-led courses: a teacher, the tools, and sports (planned 2026-12-05, not built)

The owner's ask, 2026-12-05: "add in plans to make a course like Analyst Builder, where an instructor will teach all these tools through sports."

This document is the plan. Nothing in it is built yet, and it has to clear the decisions below before any of it is.

## This reopens a retired decision, on purpose

`CLAUDE.md` lists "the Udemy-style video Studio" among the things that were **gone on purpose and not to be re-added without a conversation** (2026-09-30). This request is that conversation, so here is what was decided and why it can be different this time.

- **Why video was cut:** the bet is retention, not completion. A course is something you finish once; the daily question is something you come back to. Every hour spent on video authoring was an hour not spent on questions.
- **Why this can be different:** the Studio was a tool for authoring video. This plan is a few produced courses that sit on top of the practice the site already has. Every video segment ends on a real, graded exercise that already exists (a lesson play, a bank question or a sandbox drill). The video is the way into the habit, not a replacement for it.
- **What must stay true:** the daily question, the Stat Duel and the other daily habits stay the centre and stay free. A video course is never the only way to learn a topic; the interactive course keeps working on its own.

## What "like Analyst Builder" means here

Analyst Builder pairs one instructor's video courses with a bank of practice questions and a guided path toward an analyst job. We already have the bank, the interactive courses, the path (`/questions/prep`), mock screens and projects. **What's missing is the person:** someone on screen who explains why, shows how, and makes it feel like a class.

Our version of the format:

1. **Watch (5–8 minutes).** The instructor sets up a real sports question, then works it live in the real tool: SQL in our workspace, Excel in a spreadsheet, Python in a notebook, Tableau or Power BI on screen.
2. **Do (2–5 minutes).** The video stops on an exercise in the browser: an existing lesson play, a bank question, or a Practice Field, Spreadsheet, Viz Builder or DAX Lab drill. It's graded the way they already are.
3. **Check.** At the end of each section, a short quiz from the same pool as Rapid Fire and SQL Teasers.
4. **Build.** Every course ends on one of the existing projects or cases (League Scorecard, Build the Warehouse, the prediction model), so the learner leaves with something to show.

The sports thread runs through all of it: one season's storyline per course (a team's playoff push, a fantasy league's draft, a player's breakout), so each tool's chapter answers the next question in the same story.

## The courses, in order

Built in this order because SQL and Excel are what most analyst screens test, and both already have the deepest interactive courses to attach to.

| # | Course | Attaches to (exists today) | Video length, roughly |
|---|---|---|---|
| 1 | **SQL for sports analysts** | SQL Fundamentals (36 lessons), the bank's nine patterns, mock screens | 4–5 hours |
| 2 | **Excel for sports analysts** | Excel course (17 lessons), the Spreadsheet, the Excel guide | 3 hours |
| 3 | **Tableau** | Tableau course (12), the Viz Builder | 2.5 hours |
| 4 | **Power BI** | Power BI course (12), the DAX Lab | 2.5 hours |
| 5 | **Python and pandas** | Python course (12), Python questions, the prediction-model notebook | 4 hours |
| 6 | **Advanced SQL** | Advanced SQL (41), Film Room, the hard questions | 3 hours |
| 7 | R and Statistics | R (10), Statistics (10) | 2 hours each |
| 8 | **The analyst capstone** | League Scorecard, Build the Warehouse, cases | 2 hours |

Tools are taught on their own terms; the logos stay off our art, the same rule as the course pictures.

## Who teaches

This is the biggest open decision, and the plan depends on it.

- **The owner on camera.** It's the most like Analyst Builder, and the cheapest. But it conflicts with the faceless-channel plan (the brand runs anonymously with Coach Blitz as host, and HR sign-off is still a launch gate). Decide this first.
- **A hired instructor.** A working analyst who knows sports, paid per finished hour or on revenue share. Needs a contract that assigns the recordings to the business, and a business entity to sign it (`docs/BUSINESS-SETUP.md`).
- **Faceless: Coach Blitz as host, the screen as the teacher.** A voice-over (the owner's or a hired voice) over screen capture, with Coach's pose pack (planned in PLAN.md, "Tools for the faceless channels") reacting in the corner. It keeps the brand anonymous and fits the site's look; it's the least like a class.

**Recommendation:** pilot with the faceless format, because it needs no HR or contract decision to start. If the pilot works, revisit a face.

## Making the videos

- **Script first.** Each segment is written in the teaching voice in `CLAUDE.md` (short sentences, picture first, talk to "you"). Every number quoted on screen comes from the data with its query, the same rule as `FACTS`. A video can't be regenerated when the weekly refresh moves a number, so **record on the pinned seasons** (2024 for the league, 2025 for MLB) and never on the season in progress.
- **Record:** screen capture at 1080p, a decent USB mic, one take per segment, light edits. Captions on every video (accessibility, and most people watch muted on a phone).
- **Hosting:** a video host, never our own storage. Mux or Cloudflare Stream for signed, Pass-only playback, or YouTube unlisted for the free preview episodes. Cost is a few dollars per hundred hours watched at launch scale; check current prices when choosing.
- **On the site:** a course page gains a "Watch" track beside the existing roadmap. The same unit shows its video, then its plays. Progress is a watched flag per segment in `Progress`, so it syncs like lessons once accounts are on. No new stinger: finishing a segment isn't a big moment; finishing the unit's plays still is.

## Free and paid

- **Free:** the first section of every video course (the same line as the interactive courses' first unit), and full episodes cut for YouTube and TikTok as the top of the funnel.
- **Season Pass:** every video course. It strengthens the Pass's pitch ("a class, a question bank, and interview practice") rather than adding a third tier. A one-off course purchase can be tested later, the way Gift a Pass is.
- Nothing is sold until the launch gates in `docs/OFFER.md` §9 clear.

## Phases

1. **Pilot (2–3 weeks of evenings).** Script and record SQL section 1 (5 segments, about 35 minutes) in the faceless format. Put it on the SQL Fundamentals roadmap as a Watch track for unit 1, free.
2. **Read the pilot.** It works if people who watch come back more than people who don't: day-7 return, the daily solved, unit 1 finished. It needs Vercel Analytics on, plus a watched flag. If watching doesn't raise coming back, stop here; the bet is retention.
3. **Finish course 1** (SQL), then a YouTube channel of the free sections.
4. **Courses 2–4** (Excel, Tableau, Power BI), one a month.
5. **The rest**, if courses 1–4 earn their keep.

## Before any of this is built

- [ ] The owner decides who teaches (and whether the face/HR question is settled).
- [ ] The owner confirms this re-opens the retired video decision (update the "Gone on purpose" line in `CLAUDE.md`).
- [ ] Analytics switched on, so the pilot can be read.
- [ ] Pick a video host.
- [ ] Script SQL section 1.
