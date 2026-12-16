# Third lesson about this app: "How does the app find the right passage?"

2026-12-16. Skill `app-find-passage` in `seeds/audhs-tutor/`, rewritten in new words from lesson K02 of the owner's
learning pack. Two ways to search, how two lists become one, and why a place at the top is not proof.

## What was checked

| Statement in the lesson | Checked against |
|---|---|
| Word search and meaning search run together | `orchestrator/tools.py`, `knowledge/repository.py` |
| The lists are joined by place, not by score | reciprocal rank fusion in the same repository |
| The simple points give the same order as the app | `test_the_simple_points_give_the_same_winner_as_the_app` |
| Something is returned even when nothing fits | the search has no lowest score |
| In a lesson its own passages come first | `tools.lesson_sources` |
| On the Ask page the learner attaches passages | `SourcePicker.tsx` |

The lesson uses 1, 1/2, 1/3 instead of the real formula and says so.

## Correction to the second lesson

It said the app always searches. In a lesson, the lesson's own passages come first; the text now says this.

## Limits

Nobody has studied the lesson yet, so no learning effect is claimed.
