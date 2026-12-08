# DataDraft — 20-minute beta script

Written 2026-12-07. Hand this to a tester who is not technical. The shared path is the same for everyone. The last section changes a few steps for a phone, a beginner, or someone who already writes code.

Site: https://getdatadraft.com

Time budget is a ceiling, not a target. If a step fails, they write the failure and move on. They do not refresh for five minutes trying to be a good tester.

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

**Do:** Read the first screen only. Say out loud, or write, one sentence: what this site is for, and who it is for. Then scroll only far enough to see a way to try something. Do not read the whole page.

**Should happen:** They can name a sport and a skill (SQL or "code" or "data") without opening a menu. Two clear actions are on or near the first screen: today's question, and charting a league.

**We want to learn:** Whether a stranger can say the point of the product from the first screen. Note if they think it is a fantasy app, a job board, or a course site.

**Failure:** They cannot say what to do next. Words overlap, run off the screen, or the only next step they can find is a price.

### 3. Exploring courses (2 minutes)

**Do:** Open Courses. Find SQL Fundamentals. Open it, but do not start a lesson yet.

**Should happen:** A list or path of courses. SQL Fundamentals is there and can be opened. The path shows lessons, including a first one they could start.

**We want to learn:** Could they find a course without hunting? Did the number of courses feel like a choice or a wall?

**Failure:** Courses is missing, SQL Fundamentals cannot be opened, or the path looks empty or broken.

### 4. Creating an account (3 minutes)

**Do:** Open Account. Use **Email me a sign-in link**. Enter the email they have open. Do not type a password on this pass.

**Should happen:** The page can send a link. After they submit, it tells them to check the inbox, and that the link expires and works once. A password box, Google, and GitHub are also on the page. The shared path is still the link.

**We want to learn:** Was the no-password model obvious? Did the message set a clear next step?

**Failure:** The page says accounts are not switched on. The button does nothing. An error appears and does not say what to do. They are asked for a password.

If this step fails, skip step 5, write what the screen said, and continue at step 6. The rest of the product works without an account.

### 5. Signing in (2 minutes)

**Do:** Open the email. Click the link once.

**Should happen:** They land signed in. The account page shows their email. It may also show XP, lessons, and a streak, and it may ask them to pick a favorite team.

**We want to learn:** Did the mail arrive within a minute? Did it land in spam? Did the link work on the first click?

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

**Do:** Find the support panel (a control fixed at the corner of the screen). Open it. Read what it says it will do. They do not have to send a message from the panel. Sending the three lines by reply is enough.

**Should happen:** A short form that opens an email, and text that says so before they rely on it.

**We want to learn:** Could they find help without being told the corner to look in? Did "open in email" feel like help, or like the site giving up?

**Failure:** No help control. The panel claims a person will reply inside the site and then discards the message. They cannot tell where a bug report goes.

### 13. Coming back (1 minute)

**Do:** Close the tab. Open the site again. Go to the dashboard, or to the question they just had.

**Should happen:** They are still signed in if step 5 worked. The question they solved still looks solved. The lesson they finished still looks finished.

**We want to learn:** Did coming back feel like continuing, or like starting over?

**Failure:** They are signed out with no explanation after a successful sign-in. Solved work has disappeared in the same browser. The title screen traps them on every return in the same visit. (Once per visit on the home page is expected. A trap that cannot be dismissed is a failure.)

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
