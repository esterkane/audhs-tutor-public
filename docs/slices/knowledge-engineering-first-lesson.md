# First knowledge-engineering lesson and checks that wait

Date: 2026-12-13. Uncommitted. Not applied to any live database. Programme context:
[audit](../proposals/audhs-real-world-learning/AUDIT-2026-12-13.md),
[sources and evidence](../proposals/audhs-real-world-learning/SOURCE-REGISTRY.md).

## What changed

- `seeds/knowledge-engineering/`: one skill, "Triples, subclasses and what a query can infer", with
  project-authored notes from W3C standards and eight questions. Two of them wait two days: a second
  reconstruction from memory, and a transfer task in a setting the lesson never mentions.
- `kernel/delayed_checks.py`: an author can set `available_after_days` (1 to 30) on a question. The ordinary
  question rotation leaves it out until every immediate question still in use has been answered once and that
  many days have passed since the last of those first answers. Repeating a question does not restart the wait;
  answers on excluded questions still count. The optional exercise, its check question and corrected questions
  are neither required nor restart the wait, so a question announced as open stays open. If the learner excludes every immediate question,
  the delayed ones are offered at once, so the skill is never locked. No field means no change. It writes nothing and does not touch
  FSRS, competency or grading. Draft validation rejects unusable values and lessons with only waiting questions.
- `GET /api/assess/later` and `features/assess/LaterQuestions.tsx` tell the learner about those questions:
  - **Home** shows one line with a link once a question is open. Further lessons stay collapsed. Opening the link
    starts nothing. The line is hidden while maintenance planning is on.
  - **In the lesson**, "Answer a later question" opens it directly, so the explanation need not be read first.
  - **After feedback**, one line says how many questions are left to answer, or the date the next one opens.
  - Reading this records nothing and never includes the question text. The line disappears when the question is
    answered or excluded. A failed read shows nothing.
- `kernel/exercises.py`: a Python exercise, "Query triples, with and without subclass reasoning" (no packages).
- `kernel/seed.py:draft_seed` and `scripts/draft_seed.py`: offer a seed as an **inactive** draft with cited
  passages. The default is a dry run on a temporary copy; `--live` creates the draft. Activation stays manual.
- `kernel/areas.py`: default area "Knowledge representation and engineering".
- Two texts that read wrongly for an exercise without packages.

No database, prompt, model routing or event change; one read-only endpoint. Required dimensions are recall and application, because
free-text answers do not create evidence; the audit explains the wider conflict.

## Use it

From `backend/`, dry run first, then create the draft:

    uv run python ../scripts/draft_seed.py --seed knowledge-engineering
    uv run python ../scripts/draft_seed.py --seed knowledge-engineering --live

The second command prints the page where the draft can be reviewed and activated. Run `scripts/reindex.py` if search should also
find the notes.

## Verification

All on 2026-12-13, on the checkout used at the time, which included other unpublished work.

| Check | Result |
|---|---|
| Full backend suite, Linux tree with committed line endings | 3522 passed, 5 skipped |
| Same suite on a copy with Windows line endings, before the review fixes | 3506 passed, 13 failed in three files that use frozen inputs. The one failure read in full is a file-checksum mismatch. The same tests pass with committed line endings |
| Lesson tests (`tests/test_knowledge_engineering_lesson.py`) | 11 passed |
| Delay rule disabled on purpose (first version) | The full-loop test failed, as it should |
| Ruff, mypy on `app` | Clean |
| Draft dry run against a temporary copy of an existing database | Inactive draft created. Run with the first version (7 questions), not repeated with the revised 8 |
| Chromium on an isolated sandbox, real Pyodide, revised lesson | Draft activated by keyboard; starter code failed 3 of 3 checks, the solution passed 3 of 3; no sideways scrolling at 390 px |
| Waiting questions in Chromium, synthetic answers dated 1 and 3 days ago | No notice after 1 day; after 3 days the Home line opened the lesson by keyboard, started nothing by itself, and led to the delayed question without an explanation; no sideways scrolling at 390 px |
| Frontend types, lint and full test suite | Clean, 908 passed |

A read-only pedagogy review found two faults in the first version of the delay rule (the clock started at the first
answer and forgot excluded questions), one wrong definition and several ambiguous questions. These were fixed
before the final runs. Its main remaining points are under Limits. The browser run for the notice found a third fault:
opening the lesson created the exercise's check question, which closed the delayed questions again. It is fixed and
tested. The browser journeys were one-off scripts and are not in the repository.

## Fact check and local model trial, 2026-12-14

An independent check against the W3C texts found no false RDF claim and no wrong answer key. It did find that the
Python checks accepted two wrong solutions (a search with a fixed number of steps, and a loop guard that only
watches the starting class). Both are now rejected and tested. Ambiguous wording in three questions and the
exercise's check question was fixed, and the notes now say that an empty result does not prove a fact false.

The lesson was then used with the routed local models (qwen3:14b explains, gemma3:12b gives hints and feedback),
on a private copy of the learner's database. All answers were synthetic; nothing hosted was called.

| Trial | Result |
|---|---|
| Explanation, follow-ups, hint (4 turns) | Cited and correct in substance, 11 to 25 s. One reply called the direction "downward" |
| Direction questions after the notes said "up" | 8 of 8 replies correct |
| Complete, reversed and "I don't know" answers | Feedback matched the answer each time |
| Thin answer that never states the direction | Credited in 1 of 1 tries before the rubric was made explicit, and in 1 of 3 after |

These are a few samples on synthetic answers, not an accuracy measurement.

## Limits

- Local feedback can credit a thin answer with a point it does not make. It stays provisional and never counts as
  mastery.
- No learning effect is claimed or measured. Nobody has studied the lesson yet.
- The Home line has no "hide" button. It goes away when the questions are answered or excluded.
- If a learner answers only some of a lesson's questions, the delayed ones do not open. The line after feedback
  says how many are left.
- Reviewing the draft shows all questions, including the delayed ones, to the person who will answer them.
- The examples and faded exercises are the last two parts of the lesson text; see `lesson-from-start-to-finish.md`.
- Completion needs the Python exercise, whose graph search and loop protection are taught only by its hints.
- The exercise check runs in the browser and trusts its result, as before.
- A general check on whether the questions are clear to the learner needs the learner.
