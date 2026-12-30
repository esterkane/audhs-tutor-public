---
title: "How does an AI draft become a lesson? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "From AI draft to accepted lesson"
publication_date: 2026-12-29
---

## The main point {skill: app-lesson-made}

**An AI can help write a lesson draft. Saving it does not make it true or ready to study. The program checks its structure; you check what it says and choose whether to activate it. A correction begins as another draft.**

A **draft** is a version you can still change. A **source** is the text you use to check a claim. A source number shows where to look; it does not prove that the claim is right.

This matters because an AI can turn a doubtful sentence into a clear, confident explanation. If that sentence becomes an answer key, the app may later mark a good answer wrong.

## From a source to a draft {skill: app-lesson-made}

Start with a small passage you are allowed to use. Read it. Pick one thing you want to understand, then write an explanation, a worked example, a practice question and what a good answer should contain. The AI can help when you ask; its proposal still needs checking.

![A text supplies evidence for an editable, inactive draft. The program checks its structure. You check its claims and questions. You choose whether to activate it. Changed accepted content needs a new draft and review; earlier records remain history.](/lessons/draft-to-lesson.svg)

Saving the draft keeps your work. **It does not activate a new lesson for study.** Home can offer a link to review a waiting draft. You can leave, return, edit it or decide not to use it. In this course's normal authoring flow, activating a draft makes its accepted material available to study. The code calls this operation publishing; it is not posting the lesson on the public internet.

Think of an AI writing a recipe for a notebook. Having a list of ingredients and numbered steps is useful, but a neat recipe may still be wrong. You check it before treating it as the recipe to use.

**Where the comparison stops:** the app does not cook the recipe or test every claim for you. Its automatic checks and your review do different jobs.

## Two different checks {skill: app-lesson-made}

The program can notice missing parts, an unknown source reference or a broken prerequisite chain. These are **structure checks**. They help make a draft usable, but they do not prove that an explanation follows from a passage.

Here is an invented draft about search:

| Source passage | AI draft | Your review |
| --- | --- | --- |
| "This search combines places on two result lists." | "The passage at the top is guaranteed to be true." | That conclusion is not in the source. A place on a list is not a truth check. |

The source can exist and the question can have four answer options, while the explanation and its answer key are still wrong.

Check one claim at a time: **Does this passage support it? Does the example use the same rule? Would the expected answer accept a correct explanation in different words?** Mark an uncertainty instead of letting the AI fill it with a guess.

## When a lesson changes {skill: app-lesson-made}

Suppose an accepted lesson says that a search result at the top must be true. You notice the mistake. Editing an accepted draft in place is refused: you make another draft, correct it, review it and choose whether to activate it.

For a lesson you wrote inside the app, **Create editable revision** starts that draft. This built-in course uses a different route: its course files must be corrected and imported as another inactive draft. Its accepted draft does not offer that revision button. You can ask for help with the file update and import.

For changed lesson content, the program stores another lesson version and keeps the earlier one. The new accepted material becomes the reading version. Saving an unaccepted correction does not change that reading.

**Earlier answers remain records of earlier work.** A correction does not turn an old answer into an answer to a different question. Check the questions and expected answers as well as the explanation: old question records can remain, and a text correction does not by itself prove they are suitable now.

Activating a corrected lesson does not automatically remove an old question from practice. You can explicitly exclude that question from future practice. The separate question-correction flow can replace it when the question has the required source evidence. Both keep earlier answers. If no question-source link is available, do not assume replacement is ready: review the lesson's source passages and ask for help connecting the evidence.

An updated source also needs review. It does not silently rewrite and activate every lesson that used it. Compare the changed passage with the explanation, examples, questions, expected answers and source links before accepting a correction.

## What can still go wrong {skill: app-lesson-made}

- **A valid draft can teach something false.** Passing structure checks is not a fact check.
- **A real source can be misunderstood or out of date.** A quote can be exact while the conclusion is unsupported.
- **A question can reward the wrong thing.** An AI-written answer key may reject a defensible answer or ask about something the lesson never explained.
- **A corrected paragraph can leave a bad question behind.** Review the whole example and its question, not just the sentence you changed.
- **Activation is not learning.** Making a lesson available says nothing yet about what you can remember or do independently.

## What you can do {skill: app-lesson-made}

1. Keep one small source passage beside the draft. Note exactly which text and revision you used, why you are allowed to use it and what you have checked.
2. If you want to try independently, first write your own explanation of the passage and one question you still have. You can ask for an explanation at any point; note which help you used. Treat an AI reply as a proposal to compare.
3. Check the explanation, example, question and expected answer together. Keep the draft inactive while anything important is unresolved.
4. If accepted material needs a correction, make another draft. Keep the earlier work as history rather than pretending it was always the corrected version.

**Guided practice:** two lists place passage A at positions 1 and 2, and passage B at 2 and 1. The simplified points from the search lesson give A: 1 + 1/2 = 1.5. Complete B, compare them, then say what these points still cannot establish about either passage's truth.

**Independent authoring, with help available:** use a reviewed passage from the earlier search lesson to write about 150 words on combining result lists (RRF). Include two clear criteria for a good answer, your own partly completed example for the learner to finish, and a question about a different search situation. Keep the source/revision note with it. Leave it as a draft for review.

**To remember:** an AI proposal, a usable structure, a checked claim and your decision to activate are different things.

Implementation sources for this app-specific explanation: `backend/app/kernel/seed.py` (`draft_seed`); `backend/app/kernel/curriculum.py` (validation, draft editing and publication); `backend/app/api/knowledge_authoring.py` (revision and accepted reading); `backend/app/kernel/knowledge_reviews.py` (correction proposals). Checked against merged main `e1b35356`; these are code facts, not a study of learning outcomes.
