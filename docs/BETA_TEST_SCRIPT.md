# DataDraft — 25-minute beta script

Written 2026-12-07; revised 2026-12-08 for password, Google and GitHub sign-in, the feedback link, the second-device check and account deletion. Hand this to a tester who is not technical. The shared path is the same for everyone. The last section changes a few steps for a phone, a beginner, or someone who already writes code.

Site: https://getdatadraft.com

Steps 1–13 take about 20 minutes. Step 14 needs a second device and about 3 more. Step 15 is only for testers whose invitation asks for it. Time budget is a ceiling, not a target. If a step fails, they write the failure and move on. They do not refresh for five minutes trying to be a good tester.

What we are comparing across people: could they tell what the site is, could they finish one small piece of work, and could they get back to it.

## Before they start

- Use the device named in the invitation.
- Use an email they can open on that device.
- Have a notes app ready. Three lines at the end is the whole assignment.
- If a Season Pass, a price, or a waitlist appears, they may close it. They should not enter a card.

## Shared path

### 1. Discovering DataDraft (1 minute)

**Do:** Open the link from the invitation. Do not search for the name first.

**Should happen:** The site loads. On a first visit to the home page, a title screen asks them to press a key, or to tap. After that, a headline is visible.

**We want to learn:** Did the link open the product they expected, or a login wall? How long until something readable appeared?

**Failure:** The page does not load, an error is the only thing on screen, or they cannot get past the title screen after a key press or a tap.

### 2. Understanding the homepage (2 minutes)

**Do:** Read the first screen only. Say out loud, or write, one sentence: what this site is for, and who it is for. Pick a sport under "Step 1 · Pick your sport". Do not read the whole page.

**Should happen:** They can name a sport and a skill (SQL or "code" or "data") without opening a menu. One clear action is on the first screen: **Solve today's question**, with "Easy · free · no signup" under it.

**We want to learn:** Whether a stranger can say the point of the product from the first screen. Note if they think it is a fantasy app, a job board, or a course site.

**Failure:** They cannot say what to do next. Words overlap, run off the screen, or the only next step they can find is a price.

### 3. Exploring courses (2 minutes)

**Do:** Open Courses. Find SQL Fundamentals. Open it, but do not start a lesson yet.

**Should happen:** A list or path of courses. SQL Fundamentals is there and can be opened. The path shows lessons, including a first one they could start.

**We want to learn:** Could they find a course without hunting? Did the number of courses feel like a choice or a wall?

**Failure:** Courses is missing, SQL Fundamentals cannot be opened, or the path looks empty or broken.

### 4. Creating an account (3 minutes)

**Do:** Click **Sign in** at the top right. Make an account the way they would on any site: **Continue with Google**, or **Create account** with an email and a new password. Use the email they have open. (The invitation says which, so the cohort covers both.)

**Should happen:** Google signs them in on the same page, without a screen naming a strange web address. Create account says to confirm the email. The page also offers GitHub, Forgot password and "Email me a sign-in link instead".

**We want to learn:** Did it feel like signing up anywhere else? Did anything look untrustworthy?

**Failure:** The page says accounts are not switched on. A button does nothing. An error appears and does not say what to do. Google's screen names an address that isn't DataDraft.

If this step fails, skip step 5, write what the screen said, and continue at step 6. The rest of the product works without an account.

### 5. Signing in (2 minutes)

**Do:** Google testers skip to "Should happen". Email testers open the "Confirm your email" message from DataDraft and click the button once.

**Should happen:** They land signed in, and a new account is asked to pick an NFL team (it becomes their profile mark). Then the account page shows their email.

**We want to learn:** Did the mail arrive within a minute? Did it land in spam? Did the link work on the first click, on the same device or another?

**Failure:** No email after two minutes and a check of spam. The link opens an error (missing code, expired, or accounts not switched on). A second click is required and neither click signs them in.

### 6. Finding the dashboard (1 minute)

**Do:** From the header, open Dashboard. On a phone, open the menu first if Dashboard is not on screen.

**Should happen:** A dashboard with a sense of what to do next, including today's question or a course to resume.

**We want to learn:** Did "home" inside the product match the marketing home page, or did that confuse them? One sentence on what they think this screen is for.

**Failure:** They cannot find Dashboard from the header or the menu. The page is blank or has no next action.

### 7. Starting a lesson (2 minutes)

**Do:** Go to Courses, SQL Fundamentals, and start the first lesson, "Meet the Stat Sheet." Read the opening. Begin the first check. Do not try to finish the whole course.

**Should happen:** A lesson opens with a short brief and a question. There is one obvious way to answer.

**We want to learn:** The moment they hesitate. What they thought would happen, and what the screen did.

**Failure:** The lesson will not open. The first check has no way to answer. Text or code runs off the side of the screen so the question cannot be read. They are blocked because they have no timeouts left (a fresh tester should have five).

### 8. Completing a coding challenge (3 minutes)

**Do:** Leave the lesson if it is still on a reading beat, and open Questions. Open today's question, or any easy SQL question. Submit something small that is probably wrong. Then try once more to get it right. Stop after two submits even if both are wrong.

**Should happen:** A prompt, a place to write, and a way to run or submit. A wrong SQL answer gets a short note about what kind of mistake it was, without showing the right rows. A right answer is marked accepted.

**We want to learn:** Did "submit" versus "run" make sense? Did the miss help, or did it feel like a verdict with no reason? Time from opening the question to the first submit.

**Failure:** Submit does nothing. The page freezes. The editor cannot be typed in. An error is only a raw stack trace. The miss shows the answer key.

Python and R download a large runtime the first time. This script does not ask anyone to wait for that. If they open one by accident, they should go back to SQL and note the wait.

### 9. Hints and explanations (2 minutes)

**Do:** On the question, open one hint. Read it. If they are still in the lesson, read the line the lesson shows after a miss.

**Should happen:** A hint that narrows the task without being the full answer. A lesson miss shows a short explanation.

**We want to learn:** Did they understand the hint was optional? Did they trust it?

**Failure:** No hint control on the question. The hint is the full solution. The explanation contradicts the question. Opening a hint breaks the page.

### 10. Ask Coach, if it is available (1 minute)

**Do:** If a control says Ask Coach, open it once. If it is not on the screen, write "not offered" and move on.

**Should happen:** Either a short tip that does not hand over the answer, or a clear fallback to the hint they already have. Both are acceptable.

**We want to learn:** Did they know what they were asking? Did the reply help, confuse, or never come?

**Failure:** The control spins with no result and no fallback. The reply contains the answer key. The page errors.

### 11. Reviewing progress (1 minute)

**Do:** Open the dashboard again. If they signed in, also open Account.

**Should happen:** Some record of the work they just did: XP, a finished lesson, a solved question, or a streak. Account, when signed in, shows the same kind of totals.

**We want to learn:** Can they tell whether the site noticed them? If they expected a course percentage and saw XP instead, write that.

**Failure:** Dashboard and Account both look like a brand-new visitor after they finished a lesson or a question. Numbers disagree between the two pages.

Progress that lives only in this browser is expected when step 4 or 5 failed. That is a sign-in failure, not a progress failure. Write which one it was.

### 12. Help and feedback (1 minute)

**Do:** Without being told where, find a way to report a problem. (It's **Send feedback** in the profile menu at the top right, in the phone menu, on the dashboard, and in the home page's footer.) Open it and send one line: "Beta test, step 12" and the device.

**Should happen:** Their email app opens addressed to datadraftofficial@gmail.com, with the page they were on already filled in.

**We want to learn:** How long it took to find. Did "opens your email" feel like help, or like the site giving up?

**Failure:** They can't find it within a minute. Nothing opens. The address or the page is missing from the message.

### 13. Coming back (1 minute)

**Do:** Close the tab. Open the site again. Go to the dashboard, or to the question they just had.

**Should happen:** They are still signed in if step 5 worked. The question they solved still looks solved. The lesson they finished still looks finished.

**We want to learn:** Did coming back feel like continuing, or like starting over?

**Failure:** They are signed out with no explanation after a successful sign-in. Solved work has disappeared in the same browser. The title screen traps them on every return in the same visit. (Once per visit on the home page is expected. A trap that cannot be dismissed is a failure.)

### 14. A second device (3 minutes)

**Do:** On a second device or a different browser, open getdatadraft.com and sign in the same way as in step 4. Open the dashboard.

**Should happen:** Within a few seconds the dashboard shows the work from steps 7–8: the lesson or question they did, the same XP and streak, and their team.

**We want to learn:** Did it feel like the same account? How long until their work showed?

**Failure:** The second device looks like a new visitor after a minute and a reload. Numbers disagree between the two devices. Signing in on the second device signs the first one out.

### 15. Download and delete (2 minutes, only if the invitation asks)

**Do:** On Account, press **Download my progress** and open the file. Then press **Delete account**, read the warning, and confirm with **Delete my account**.

**Should happen:** A JSON file downloads. Delete account asks once more (Delete my account or Keep it), then signs them out and returns to the home page with this browser's progress cleared. Signing in again with the same Google account or email starts a brand-new account.

**We want to learn:** Was the warning clear about what goes and what stays in this browser?

**Failure:** No file, or an empty one. Delete fails, or they can still sign in to the old account with its progress.

## The note they send

Reply the same day:

1. Where they got stuck. The step number.
2. What they thought the site was for, in one sentence, before they started the lesson.
3. Whether they would open it again this week, and why.

Optional, one line: anything that felt broken, with the device and the browser.

## Desktop

Same 13 steps, on a laptop or desktop browser, at a normal window size. Extra things to notice:

- After the title screen, both asks on the first screen can be read without scrolling sideways.
- On a question, the editor stays usable while they read the prompt.
- Ctrl+Enter or Cmd+Enter submits.
- They never need the phone menu. Dashboard, Questions, Courses, and Projects are in the header.

**Desktop failure, in addition to the shared ones:** the header wraps over the page, a chip is cut off, or the editor scrolls away while they are reading the question.

## Mobile

Same 13 steps, on a phone, in the normal browser, not a desktop site squeezed down. Extra things to notice:

- The title screen says to tap, and a tap dismisses it. They should not need to find a tiny button.
- Dashboard, Questions, Courses, and Projects are inside the menu if they are not in the bar.
- The question can be read and typed without sideways scrolling.
- Hint and submit controls are reachable with a thumb.

**Mobile failure, in addition to the shared ones:** sideways scrolling, a control they cannot tap, the keyboard covering the only button, or a lesson code block they must swipe sideways to read the line they need.

Do not ask a phone tester to load Python or R.

## Complete beginners

Use the shared path. Add these constraints:

- They start on Football even if they also watch another sport, so every beginner hits the same first lesson.
- Step 7 is required. They should not jump to a mock interview or a project.
- In step 8, if today's SQL question looks hard, they may open the home page's warm-up or the first easy question they can find, and they should say which one.
- They should write the first word they did not know (table, query, down, XP, streak).

**Beginner failure:** they cannot begin "Meet the Stat Sheet" without already knowing SQL. The lesson assumes a play call, a scoring rule, or a career goal they were never given.

## People who already write code

Use the shared path so we still see sign-in and the first lesson. Then, only if the 20 minutes are not gone:

- Open one SQL question they would expect on an interview screen (a join, a group, or a window). Submit a real attempt.
- Say whether Query Doctor respected their intelligence: specific, and not the answer.
- They may ignore the football flavor. Ask them whether it got in the way.

**Experienced failure:** the editor fights a normal SQL habit (no way to run, submit graded the right result wrong, or the hint ladder is the only way to see the tables). A miss that only says "wrong" is a failure for this group even if a beginner would have shrugged.

They should still do steps 4 and 5. An expert who cannot sign in is the same bug as a beginner who cannot.

## Running the beta (for the owner)

**Before the invites:** take the first database backup (`docs/BACKUPS.md`), and run steps 1–14 yourself once on a phone and once on a laptop. A P0 there stops the invites.

**The cohort, 10 people:**

| Group | Count | Device | Sign-up | Notes |
|---|---|---|---|---|
| Complete beginners | 4 | 2 phone, 2 laptop | 2 Google, 2 email and password | Start on Football |
| Already write code | 3 | laptop | 2 email and password, 1 GitHub | The extra SQL section |
| Fans of baseball or basketball | 3 | 2 phone, 1 laptop | Google | Pick their sport in step 2 |

Every tester does step 14. Ask two of them, using an address they don't mind losing, to do step 15.

**Invitation text (fill in the brackets):**

> Hi [name], thanks for helping test DataDraft, a site for learning SQL and data skills through real sports stats. It takes about 25 minutes. Use your [phone / laptop], and sign up with [Google / email and a password / GitHub]. The steps are here: [link to this script, or paste it]. When you're done, reply with three lines: where you got stuck (the step number), what you thought the site was for before you started the lesson, and whether you'd open it again this week. Nothing costs money, and if you see a price, close it.

**Where reports land:** testers' notes and Send feedback go to datadraftofficial@gmail.com. Browser errors land in the Vercel logs as `[client-error]` lines, so search there for each tester's day. Sign-ups show in Analytics as `/~funnel/signup`, first solves as `/~funnel/first-solve`.

**Triage:**
- **P0, stop the beta:** someone can't sign up or sign in, progress is lost, a page won't load, someone sees another person's data, or the miss shows the answer key. Fix it before inviting anyone else.
- **P1, fix within a week:** a step fails but has a way round it (a button that needs two taps, a sync that needs a reload, an email in spam).
- **P2, list for after the beta:** confusion, wording, looks.

Log each finding with the tester, the step, the device and browser, and the severity, and copy P0s and P1s into `docs/KNOWN_ISSUES.md`.

**Done when:** 10 testers have finished the script with no open P0 (stage 28's acceptance).
