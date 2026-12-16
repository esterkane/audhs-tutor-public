# Second lesson about this app: "What happens when you ask the tutor?"

2026-12-16. Skill `app-question-path` in `seeds/audhs-tutor/`, rewritten in new words from lesson A01 of the owner's
learning pack. It replaces the pack's seven-layer architecture path with five steps a learner can see, and turns the
pack's question about a missing search engine into a table of what appears on the screen.

## What was checked

| Statement in the lesson | Checked against |
|---|---|
| Order: search, packet, model, save; asking writes no skill evidence | `orchestrator/tutor.py`, `TutorTurn.run` |
| At most six passages and two earlier answers | `k=6` and the two-answer limit in the same method |
| No answer when the search is not available | `tests/test_tutor_lazy_retrieval.py` |
| An interrupted answer stays on the screen | `TutorResponseStatus.tsx`, status `partial` |
| A source number is checked for existing only | `actions.has_unsupported_citation` |
| The lesson text needs neither search nor model | the reading endpoint reads stored passages |

The packet can hold less than these limits when a part is too long. The lesson leaves this out, and also the
special cases for saved replies and recognised calculations.

## Limits

Lessons do not lock each other: an open answer cannot raise the skill record, so a lock could never open. Nobody has
studied the lesson yet, so no learning effect is claimed.
