# Content review checklist

Written 2026-12-08. Nothing new goes into a live lesson or the question bank until this list is true. Automated checks catch the items marked "machine." A person still has to do the rest. A green verifier is not a writing review.

`docs/CONTENT_STYLE_GUIDE.md` is the standard this list points at. `docs/LESSON-GRAMMAR.md` is the lesson shape.

## The person reading it

- [ ] One idea, and you can name it in four words.
- [ ] It opens on a problem or a decision, not a definition and not a course welcome.
- [ ] The learner can say what they will hand back: columns or values, order, and tie-break.
- [ ] A beginner is not asked to use a word the earlier lessons never showed, unless this lesson is the one that shows it.
- [ ] The situation could happen to someone looking at this data. Sport is the setting. It is not a costume on an unrelated drill.
- [ ] You would say the sentences out loud. No "dive in," "unlock," "leverage," "using df," or "settle it" unless that phrase is the actual task.
- [ ] The same opener is not already on another question. The question lint covers the worst repeats. Read the neighbours anyway.
- [ ] The hint is not the answer. It points at the idea.
- [ ] The explanation says why the right approach works, or what the usual miss gets wrong. It does not only restate the key.
- [ ] Difficulty matches the ladder: a first lesson does not start on a blank editor with a four-clause query. A later question is not a longer version of an easy one with no new idea.
- [ ] Lesson id, question id, and skill tags are unchanged unless the owner agreed to a new item.

## The machine, already in the repo

Run these when the change touches a key, a return line, a hint, or a new question.

- [ ] `node scripts/verify-answer-keys.mjs` for any question or lesson key you edited. It fails a key that errors, returns nothing, has no `returns` line, has no `FROM` on a SQL answer, or sits on a tie at a `LIMIT`.
- [ ] `node scripts/audit-questions.mjs --lint` for question wording. It flags a Return line that misses a column, two questions with the same result grid, and repeated openings.
- [ ] The hint ladder check inside the verifier: a question needs two steps, and the shape step must not leak a name or a number.
- [ ] R keys: `node scripts/check-r-keys.mjs` when an R key changed. The main verifier does not run WebR.
- [ ] After a lesson or unit is added or renamed, `node scripts/build-curriculum-index.mjs`, then the verifier, which fails a stale index.
- [ ] A new question's `added` date is the day after it ships, so today's daily does not change.

## The machine does not check

These are still a person's job. Do not treat a passing verifier as a pass on any of them.

- Whether the prompt is a situation or a lab instruction.
- Whether the hint gives the answer in prose ("the table is called waiver_wire" plus the full statement).
- Whether the explain names a mistake.
- Whether a lesson repeats the course intro.
- Whether two exercises in one lesson are the same task on a different table.
- Whether the catalog's lesson count matches `LIVE_LESSONS`.

## Checks worth adding later

Not built. Do not block a batch on these. Add one when a batch has already been burned by the miss.

- A lesson `hint` that contains the lesson's `expected` string.
- A brief whose first step title is "What you're here to do" or "What to expect."
- A question `prompt` that never mentions a column named in `returns`.
- Two lessons with the same first sentence.

## Publishing

- [ ] The item is in `docs/CONTENT_QUALITY_AUDIT.md` with a score from before the edit, or it is new and this checklist is attached to the change.
- [ ] `docs/CONTENT_QUALITY_ROADMAP.md` status for that batch is updated.
- [ ] The screen was opened: the lesson plays, or the question accepts the key and rejects a wrong answer.
- [ ] Learner progress still attaches. Ids did not change.
