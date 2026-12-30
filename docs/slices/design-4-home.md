# Design rework, slice 4: Home

2026-12-16. Source: the owner's wireframes J1, J2 and M1 and the screen document. The owner asked for a
simpler Home. Builds on slices 1 and 2.

## What changed

- Home shows one card with one main button. With a saved session: **Continue**. Without one: **Start**.
- The card says what the button does: where Continue returns to, or which lesson Start opens and why.
- Capacity and energy are in the start card. The line beside Start gives the planned minutes and blocks.
- Everything else is in one closed row: "Start something else" or "Choose another topic". Nothing was
  removed: topics, review only, skill map, saved marks, goal, teaching style, suggestions and
  recent material are in there. The content stays mounted while closed.
- "Change" beside today's settings opens that row and moves the focus to the capacity choice. The choice
  applies to a new session. The saved session keeps its own settings.
- If the saved session cannot be checked, Home shows that with a Retry button and offers neither card.
- "Quick review" is now "Review only", "Learn something else" is "Whole skill map", as in the wireframe.
- Focus topics are rows, not cards. Their descriptions are on the learning area page.

## Data

`SessionOut.saved_at` is new and read-only: the time of the newest checkpoint that Continue can still restore. Home uses it
for "saved 2 days ago". No schema change, no migration. Routes, parameters and storage keys are unchanged.

## Decisions

- The wireframe and the journey text differ in one word: "Block 2 of 4 · New material" against
  "· Explanation". The wireframe is used; the sentence below already says "the explanation".
- When no lesson is active yet, the card keeps its one useful step, such as "Review your lesson".
- `components/ui/status-line.tsx` is the design's status line. Other screens adopt it in slice 6.

- Not in the wireframes: a thought sent to "Show on Home" and the saved next-start cue stay visible below the
  row. They exist only when the learner asked for them on Home; hiding them would break that promise.

- "Ask a question" and "Open a project" stay visible below the row in the start state, as drawn in J2.
- A plan without a new lesson (maintenance, some low-capacity plans) is called "Review and recap".
- The link to `/explore` is named "Explore", like the page. J2's text names a "learning areas list"; the focus
  topics in the row are that list.

## Left as it was

- The comfort box above Home appears until the learner opens or skips it. It belongs to the shell.

## Tests on 2026-12-16

Backend 3202 passed, component tests 973 passed. The complete browser run, together with the new course, had 458
passed and 7 failed, all about things this page moved. Two showed the hidden reminders above, now visible again;
the other tests follow the new layout. Afterwards the 82 browser tests around Home, reminders and Ask passed. The
complete browser run was not repeated.

After the review of pull request 35: 976 component tests and the 24 affected backend tests passed. The complete runs
for that state are the checks on the pull request.
