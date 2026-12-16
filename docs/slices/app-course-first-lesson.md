# First lesson about this app: "Remember it or do it?"

2026-12-16, owner decision: the learning pack about this app becomes the course, and earlier lessons are retired.
One skill, `app-remember-or-do`, in `seeds/audhs-tutor/`, in the new first topic "How this app works".

## Where it comes from

Rewritten in new words from lesson A03 of the owner's pack and its longer text on the learning kernel. The pack's
drafts are outlines for developers; this text puts the main point first and needs no code. The pack itself stays
outside the repository. The picture was drawn for this lesson.

## What was checked

| Statement in the lesson | Checked against |
|---|---|
| Choice questions change both records | `orchestrator/grader.py`, `DIMENSION_FOR_KIND`, and a test |
| Open answers checked by AI change neither | `Grader.apply_result`, and a test with a fake model |
| An explicit "I don't know" changes both | `grader.py`, the abstention rule, and the same test |
| Asking the tutor may add a first review question | `ensure_recall_item_for_explained_skill` in `api/sessions.py` |
| A hint does not change the skill record | a test answers with and without a hint and compares the rows |
| A lesson opens at an estimate of 60% for the lesson before it | `MASTERY_UNLOCK`; the test fails when the number changes. This course has no such order yet |
| AI accepted a wrong explanation in a small test | `docs/design/ASSESSMENT-QUALITY-NEXT.md` |
| Study percentages | Roediger and Karpicke 2006, read for the cyborg-psychology lesson |

When one of these behaviours changes, the lesson must change too.

## Retiring earlier lessons

The order matters: a draft made before the reset is retired with the rest. From `backend/`:

1. Look: `.venv/bin/python ../scripts/reset_learning_focus.py --renew` lists the lessons and drafts by name.
2. Retire: the same command with `--apply --backup <new private file outside the repository>`.
3. Add: `.venv/bin/python ../scripts/draft_seed.py --seed audhs-tutor --live`, then activate the draft in the app.

`--renew` moves the existing boundary to now. Older lessons, drafts and review cards leave the screens; no row is
deleted and answers stay in the history. A lesson retired this way keeps its old date, so
activating the same seed again does not bring it back; moving the boundary back does.

## Limits

Feedback on open answers comes from a local model. Nobody has studied the lesson yet, so no learning effect is claimed.
