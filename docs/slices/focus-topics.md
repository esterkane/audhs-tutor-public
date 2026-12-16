# Focus topics on Home

2026-12-14, owner decision: concentrate on AI, knowledge engineering, cyborg psychology, ethics, human
flourishing and a "universal artist" (polymath) way of learning. The technologies from the 27 October reset
become [optional modules](optional-subject-modules.md).

## Behaviour after a focus reset

- Home lists the six topics under "Your topics", each with a true status: active lessons, lesson waiting for
  review, saved material, or no lesson yet. Nothing is activated automatically.
- The same topics come first in Explore, Browse area, the session topic list and the Topic list for new material.
- Any other area is listed only while it has current material: an active lesson or a draft made after the reset.
- Lessons, drafts and reviews retired by the reset stay hidden. Nothing is deleted.
- If the saved session topic is no longer listed, Home offers "Use all my topics". It changes only on that click.

Without a focus reset, the area list is unchanged.

## Where it is

`kernel/focus_topics.py` holds the topics and creates missing areas; wording edited by the learner is kept.
`kernel/areas.py` applies the listing rule. `features/areas/FocusTopics.tsx` shows the list.

## Limits

Five of the six topics have no lesson yet. The order of the first lessons and the sources behind them are in
[CYBORG-PSYCHOLOGY-AND-FLOURISHING.md](../proposals/audhs-real-world-learning/CYBORG-PSYCHOLOGY-AND-FLOURISHING.md).
