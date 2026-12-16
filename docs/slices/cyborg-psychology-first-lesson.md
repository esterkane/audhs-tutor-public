# First cyborg-psychology lesson: "Explain it or do it for me?"

2026-12-16, owner decision. One skill, `cy-explain-or-do`, in `seeds/cyborg-psychology/`. It is created as an
inactive draft (`scripts/draft_seed.py --seed cyborg-psychology`); the learner reviews and activates it.

## What it teaches

A score reached with AI is not the same as a skill of your own, and a study supports a conclusion about cause only
for what chance decided. Seven short text parts, two worked examples, two exercises, six questions, and two more
questions after two days.

## Evidence

Four papers were read in full text (main text, not every appendix).

| Study | Used for | Status |
|---|---|---|
| Bastani and others 2025, [PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/) | Same model, two set-ups, assigned by classroom. Practice and exam percentages are the control mean plus the estimated effect, rounded | Peer reviewed |
| Contractor and Reyes 2026, [IZA 18792](https://docs.iza.org/dp18792.pdf) | AI access was assigned; how it was used was chosen | Working paper |
| Barcaui 2025, [article](https://doi.org/10.1016/j.ssaho.2025.102287) | Surprise test after 45 days; 85 of 120 took it | Journal article |
| Roediger and Karpicke 2006, [article](https://doi.org/10.1111/j.1467-9280.2006.01693.x) | Recalling against rereading. Not about AI, and marked so | Peer reviewed |

A fifth paper, arXiv 2605.21629, was read and left out: it did not observe AI use. This corrects the first research
pass in `CYBORG-PSYCHOLOGY-AND-FLOURISHING.md`: the "three quarters of the gain" holds in percentage points only,
and the gains by kind of use are an uncertain, unassigned pattern.

## How it was written

The owner approved OpenAI for learning material. GPT-6 Luna drafted from an evidence sheet; the text and questions
were then rewritten; GPT-6.1 Sol checked the result against the sheet. It found five defects, all fixed, among them
a claim that a later self-test proves the routine worked. Only public study facts and lesson text were sent. The two
calls cost at most about 0.12 US dollars at the app's ceiling prices.

## Picture

A table in which every number is a percentage is also drawn as bars on one scale from 0 to 100%
(`features/lesson/percentTable.ts`). Nothing is drawn when a cell is missing or is not a percentage.

## Checks and limits

- One walk through the lesson on a private copy with local models. Asked whether the hint version improved learning,
  the tutor answered correctly that the study did not show it. This is one answer, not a measurement.
- Feedback on open answers comes from a local model and stays provisional.
- The reader learns about studies of learning with AI; the lesson does not measure the reader's own use of AI.
- Nobody has studied the lesson yet, so no learning effect is claimed.
