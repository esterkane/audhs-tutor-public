---
title: "What do skill scores and review dates tell you? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "Skill evidence and review timing"
publication_date: 2026-12-29
---

## The main point {skill: app-know-remember}

**Remembering an answer is useful, but it does not show everything you can do with an idea. A skill score summarizes recorded evidence under the app's rules. A review date says when to practise an item again. Neither is a certificate that you can solve every new problem.**

Suppose you remember that AI can write a plausible answer that is wrong. That is different from finding an unsupported claim in a new AI answer and checking it against its source. Choose a task that shows the ability you want to check.

In this app, **competency** means the recorded picture of a skill. **Memory scheduling** means planning another attempt to remember a particular item. The app keeps different records for these jobs, but they are linked: its skill summary can also use an estimate from memory practice.

## Two records with different jobs {skill: app-know-remember}

The skill record groups evidence by what a task checks:

- **Recall:** recognise or remember an answer.
- **Explanation:** say why an idea works.
- **Application:** use it in a concrete task.
- **Transfer:** use it in a different situation.

These are labels for evidence, not four permanent types of learner. One choice question cannot show all four. The program uses the question's configured kind and grading rules; it does not infer a new ability just because an answer sounds fluent.

The memory record belongs to a review item, such as a question. The scheduler uses that item's review history and ratings to estimate when to ask again. A due date is a plan based on an estimate, not a deadline or proof that you will remember correctly.

![Skill evidence answers what a recorded task checked. Review history helps estimate when to practise an item again. A memory estimate can also feed the recall part of the skill summary. Neither record certifies all abilities.](/lessons/skill-and-memory.svg)

Think of **a folder of work samples and a calendar reminder**. The folder helps you inspect what work was demonstrated; the reminder helps you decide when to return to it.

**Where the comparison stops:** these are linked software records, not independent judges. The folder can contain weak checks or work done with help. The reminder uses an estimate. In this app, memory estimates can influence the recall part of a refreshed skill summary without recording another assessed result.

## What the app can record {skill: app-know-remember}

Here are four invented observations about learning how AI search works:

| Observation | What the current app does | What remains open |
| --- | --- | --- |
| You submit a first, scored choice answer that matches its key. | Records a recall result and updates review scheduling. | Can you explain or apply the idea? Is the answer key sound? |
| You submit that correct choice after using a reported hint. | The scored path can still record recall evidence. The reported hint prevents its automatic review rating from being Easy. | This is supported work, not proof of an unaided answer. |
| An AI checks your free-text explanation. | Saves provisional feedback for you to inspect; that model-checked result does not write competency evidence or update the review schedule. | Does the feedback fit your answer and the source? |
| You reveal a review answer and choose Easy. | Updates that item's memory schedule; the rating alone does not add another assessed result. | Could you use the idea in a new task? |

**Provisional feedback** means saved advice that has not qualified as scored evidence. Its confident wording is not an approval stamp. You can compare it with the source, ask for help or disagree with it.

A correct scored choice is checked against its configured key. It is not a new factual review of the lesson. Repeating an AI's explanation, receiving help and demonstrating an ability are different observations. Record help honestly; a hint flag alone is not a guarantee that all assistance was detected.

## Match the check to the claim {skill: app-know-remember}

Here is a worked example about search. A learner recognises that **keyword search looks for matching words, while meaning search looks for similar meaning**. That is useful recall. It does not yet show that the learner can check a search result.

Now give a new source passage: "The search combines positions from two result lists." An AI answer says, "The top result must therefore be true." Ask the learner to point out what the source supports, identify the unsupported guarantee and suggest what to check next. That task tests using the idea, rather than only recognising the definition. It still needs appropriate checking; merely writing a task does not make the app record application evidence.

Here is a second example. A learner marks a review Easy after remembering a search definition. The next review may be scheduled differently. That does not turn the review rating into evidence that the learner can debug a failed search. A suitable next task would show a search question, a returned passage and the claim made from it, then ask where the mismatch is.

For this course, the configured scored requirement is recall. A strong course score therefore does not certify explanation, application or transfer. The app's mastery number is a summary under that policy. It is not a direct measurement of everything you know, and it need not change after every useful learning activity.

## What can still go wrong {skill: app-know-remember}

- **A high summary can hide an untested ability.** Check which kinds of task contributed.
- **A plausible answer key can be wrong.** A scored match to the key does not settle the source claim.
- **Help can make a task easier.** Supported practice is useful, but label it honestly before drawing conclusions about unaided work. The current app can still count a hinted scored choice as recall evidence.
- **An AI can give mistaken feedback.** Saved provisional advice is not a mastery update.
- **An Easy rating can be too optimistic.** A review date depends on the history supplied; it cannot guarantee future recall or practical skill.
- **A number can change without a new kind of task.** A refreshed summary can use memory estimates. Ask what changed before treating the number as proof of a new ability.

## What you can do {skill: app-know-remember}

1. Name the claim you want to check: remembering a search definition, explaining it, checking a passage, or using the idea in another AI system.
2. Choose a small task that could show that ability. Keep the question, source and expected answer together so you can inspect the check.
3. If you want an unaided sample, try before opening help. You can ask for an explanation at any point, skip or stop. Note which help you used; confidence is optional.
4. Treat scores, review dates and AI feedback as different kinds of information. Compare the work behind them before deciding what to practise next.

**Guided practice:** fill in the missing interpretation. A correct scored choice about keyword search gives recall evidence. An AI's check of a written explanation gives provisional advice. A learner now marks a review Easy: which record is updated, and which claim about using AI search is still untested?

**Independent practice, with help available:** design three imaginary observations about learning AI search: a correct choice, a choice answered after a hint, and a model-checked explanation. For each, say what the current app can record and what it still cannot establish. Then propose a new search task for someone who knows the definitions but cannot spot an unsupported AI claim. Do not edit real progress to simulate the examples.

**To remember:** ask both "What did this task show?" and "When should I practise again?" They are different questions, even when the app uses information from both records.

Implementation sources for these app-specific claims: `backend/app/kernel/competency.py` (dimensions, required dimensions, recall-memory blend and mastery); `backend/app/kernel/memory.py` (ratings and review scheduling); `backend/app/orchestrator/grader.py` (scored choice and provisional model feedback paths); `backend/app/api/review.py` (explicit review ratings). Checked against merged main `f8d67b17`. These are code facts and synthetic examples, not evidence that the app has measured real-world learning effectiveness.
