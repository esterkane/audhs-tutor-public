# A lesson that works from the waiting link to the recap

A walk through the app on a copy of real data (2026-12-16) found that the one prepared lesson could not be
learned without guessing: the waiting link opened an empty form, a generated explanation replaced the reviewed
text and contained a mistake, and the screen said "Next" after one of six questions and then left the lesson.

## What changed for the learner

- **Home**: when no lesson is active but one is waiting, the main button is "Review your lesson". An old topic
  that is no longer listed does not hide it. With nothing to learn, "Start session" is not offered.
- **Review**: the link opens the lesson itself. After activation there is a direct "Start" link.
- **Start**: "Start the lesson" is the first choice. Movement first stays available as the second one.
- **Lesson**: three parts on one screen.
  1. The reviewed text, one short part at a time, with "Listen".
  2. The tutor: write, talk, or choose an analogy, another example or a simpler explanation. Answers are marked as
     generated, and appear below the question.
  3. The questions, with "Question 2 of 6" and "Next question" until all were answered once. After each
     answer, "Skip to the next activity" leaves the rest for later. Questions that open days later are named as such.
     If the count cannot be read, the screen says so, offers "Check again" and keeps "Next question" first.
- **Recap**: says how many questions of the lesson were answered.
- Less on the screen: the area browser, the experiment notice and the repeated learning goal no longer sit above
  a lesson. The notice and its "Change or stop it" link are in "More session tools".

## Analogies and pictures

The lesson notes have a new section with three comparisons, each with the point where it stops being true. They
are the author's, like the rest of the notes, and say so.

`features/lesson/triples.ts` draws a picture from statements that a text lists as stated, for example
"Stated: (violin1, type, Violin), (Violin, subClassOf, StringInstrument)". "Show what follows" adds the inferred
types as dashed arrows. The rules are the two from the lesson, so no model is involved. A question offers the
stated statements as a picture, but never what follows, because that is the answer.

## How it works

- `GET /api/knowledge-material/skills/{id}/reading` also returns `sections`, `examples` and `exercises` for an
  activated draft whose material is marked `project-authored`. Passages that other drafts cite are evidence, not
  lesson text, and are not shown this way. If a passage is missing, nothing is shown rather than a text with a hole.
- `GET /api/assess/progress?skill_id=` counts ordinary questions answered at least once. It reads only, is not a
  mastery score, and leaves out questions that open days later.
- No migration, no new dependency, no new model call.

## Limits

- The planner still requires a review warm-up in every plan, even with nothing due. "Start the lesson" goes past it.
  Changing that rule is a planner decision and was left alone.
- A draft that was created earlier keeps its text. The comparisons need a new draft
  (`scripts/draft_seed.py --seed knowledge-engineering --live`), which the learner then reviews.
- Pictures exist for lists of statements and for tables of percentages. Other lessons need their own kind.
- A spoken conversation was not tested; the panel opens and connects.
- "Listen or ask about this page" stays above every page, so a lesson shows two ways to ask.
- No learning effect is claimed. Nobody has studied the lesson yet.
