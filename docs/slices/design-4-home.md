# Design rework, slice 4: Home

2026-12-16. Source: the owner's wireframes J1, J2 and M1 and the screen document. The owner asked for a
simpler Home. Builds on slices 1 and 2.

## What changed

- Home shows one card with one main button. With a saved session: **Continue**. Without one: **Start**.
- The card says what the button does: where Continue returns to, or which lesson Start opens and why.
- Capacity and energy are in the start card. The line beside Start gives the planned minutes and blocks.
- Everything else is in one closed row: "Start something else" or "Choose another topic". Nothing was
  removed: topics, review only, skill map, saved marks, goal, teaching style, suggestions, reminders and
  recent material are in there. The content stays mounted while closed.
- "Change" beside today's settings opens that row and moves the focus to the capacity choice. The choice
  applies to a new session. The saved session keeps its own settings.
- If the saved session cannot be checked, Home shows that with a Retry button and offers neither card.
- "Quick review" is now "Review only", "Learn something else" is "Whole skill map", as in the wireframe.
- Focus topics are rows, not cards. Their descriptions are on the learning area page.

## Data

`SessionOut.saved_at` is new and read-only: the time of the newest checkpoint of the session. Home uses it
for "saved 2 days ago". No schema change, no migration. Routes, parameters and storage keys are unchanged.

## Decisions

- The wireframe and the journey text differ in one word: "Block 2 of 4 · New material" against
  "· Explanation". The wireframe is used; the sentence below already says "the explanation".
- When no lesson is active yet, the card keeps its one useful step, such as "Review your lesson".
- `components/ui/status-line.tsx` is the design's status line. Other screens adopt it in slice 6.

## Left as it was

- The comfort box above Home appears until the learner opens or skips it. It belongs to the shell.

## State on 2026-12-16: not finished

Passed: code checks, type checks and the 31 Home browser tests. In the last component test run two Home tests
failed; both tests were corrected afterwards and have not been confirmed by a complete run. Still open: the
complete backend, component and browser runs, and a look at the final pictures.
