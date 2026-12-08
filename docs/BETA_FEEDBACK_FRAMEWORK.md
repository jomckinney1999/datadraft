# DataDraft — beta feedback framework

Written 2026-12-07. This is how Jo reads a note from the first cohort and turns it into a decision. It does not add a form, a widget, or a tracker to the site. The in-app support panel stays as it is: it opens the visitor's email app.

Until a shared inbox exists, every report lives in one private sheet that only Jo can open. Do not put that sheet on a public page.

## What people can report

| Kind | What belongs here | What does not |
|---|---|---|
| Bug | A control did nothing, a page broke, work disappeared, text overlapped | "I wish it did something else" |
| Login | No email, link expired, accounts not switched on, signed out immediately | Forgetting which email they used |
| Coding | Submit froze, a right answer marked wrong, Python or R never finished loading, an error was a stack trace | Getting the question wrong |
| Content | A lesson or question is factually wrong, the explanation contradicts the result, a hint gives away the key or points at the wrong concept | Disliking football as the theme |
| Confusion | They could not tell what to do next, what a word meant, or whether they had succeeded | A feature working as designed that they simply had not reached |
| Request | Something the product does not do and they want | A bug dressed up as an idea |
| General | Praise, "I would come back," or a comment that fits none of the above | — |

One note can carry more than one kind. Split it into two rows rather than picking a single label that hides a bug.

## What every row captures

Required:

- Date received
- Tester first name and the cohort tag: fan, changer, analyst, or student
- Device: desktop or phone. Browser if they gave it
- Script step number, or "unscripted"
- Kind, from the table above
- What they did
- What they expected
- What happened
- Priority, assigned by Jo, not by the tester
- Status: new, accepted, waiting on product, fixed, won't do

Optional, and only if they already offered it:

- The page URL
- A screenshot they chose to send

Do not ask for, and do not store if it arrives by accident:

- Passwords (the product has none)
- Payment card numbers
- The contents of a fantasy league that names other people
- A copy of their answer next to the answer key, unless the bug is "the right answer was marked wrong" and they volunteer the query
- Date of birth, school ID, or employer

If a screenshot shows a teammate's name from a league import, delete the image after reading the bug and describe the bug in words.

## Priority

| Level | Meaning | Examples in this product | Response |
|---|---|---|---|
| Critical | They cannot use the product, or data or security is at risk | Sign-in broken for a fresh account. A page that shows someone else's progress. A support path that asks for a card or a password. | Same day. Stop inviting new people until it is understood. |
| High | An important step in the script fails | Lesson will not open. Submit does nothing. Accepted work vanishes on reload in the same browser. Query Doctor shows the answer. | Within two days. Invitations can continue only if a workaround is written in the script. |
| Medium | They can finish, but a step is badly confusing | They cannot find Dashboard on a phone. The hint reads as the solution. They think the Season Pass is required. | Fix in the product when the technical workstream is free, or clarify the script if the product is behaving as designed. |
| Low | Cosmetic, or a nice-to-have | A label, a color, a wish for dark mode they did not notice is already there, a request for a sport or a language | Park. Do not let these outrank a sign-in failure. |

The tester's adjective is not the priority. "This is critical" because a color bothers them stays Low. "Minor" because they could not sign in is Critical.

## Review process

Once a day during the two-week cohort:

1. Paste new emails into the sheet as one row per issue. Keep their words in "what happened."
2. Assign kind and priority. If two testers hit the same step, link the rows instead of averaging them away.
3. For anything Critical or High, write one sentence a developer can act on: page, what was clicked, what should have happened. That sentence is the task. This document does not file it in the repo and does not change code.
4. Mark "waiting on product" when the task has been handed to the technical workstream. Mark "fixed" only after Jo or the tester has seen the step succeed.
5. Mark "won't do" with a reason, especially when the request is a retired idea: career coaching, a job guarantee, a public leaderboard of real names, betting language.
6. On day 7 and day 14, count rows by priority and by script step. The steps with the most High rows are the beta readout. A pile of Low rows is not.

A task is actionable when a developer who was not in the session can reproduce it from the row alone. "The lesson was confusing" is not a task. "On iPhone Safari, Meet the Stat Sheet, the first check's button sits under the keyboard after the input is focused" is a task.

## Reply they can expect

Critical and high: a reply the same day that says we saw it, even if the fix is not ready.

Medium and low: no promise of a personal reply. The completion note in the operations doc covers the group.

Do not reply with a workaround that is not true. If sign-in is down, say so, and point them at the question they can try without an account.

## Sheet columns

Copy this header into the private sheet:

`received | name | tag | device | step | kind | did | expected | happened | priority | status | task`
