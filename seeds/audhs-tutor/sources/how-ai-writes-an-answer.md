---
title: "How does AI write an answer? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "How the AI model works"
publication_date: 2026-12-16
---

## The main point {skill: app-ai-writes}

**An AI model like the one in this app writes by guessing which small piece of text comes next. Then it guesses the next piece, and the next. It does not look up the answer in a list of facts.**

You know something similar from your phone: you type "See you", and the keyboard suggests "later".

Where the comparison stops: the keyboard looks at a few words. The AI model looks at your whole question and everything it has written so far. That is why it can write long texts that make sense.

## Look at real guesses {skill: app-ai-writes}

These numbers come from the tutor model on this computer, measured on 16 December 2026. The model got the start of a sentence. The table shows how likely it found each next word.

| Start of the sentence | First guess | Second guess |
|---|---|---|
| The capital of France is … | Paris, 95% | a, 1% |
| For breakfast I usually drink a cup of … | coffee, 64% | black, 18% |
| In the morning I put on my … | running, 22% | favorite, 9% |

**What you can see:** for Paris, the model is almost fixed on one word. For the morning, many words are possible.

**What the percentage means:** how well a word continues the text, according to the model. It does not mean "95% true".

![The model reads the text so far, gives each possible next piece a probability, picks one piece, adds it to the text and starts again.](/lessons/next-word.svg)

Often the model works with parts of words, not whole words. These parts are called **tokens**.

## Where the guesses come from {skill: app-ai-writes}

Before you use a model, it is trained:

1. The program shows it a piece of text and hides what comes next.
2. The model guesses.
3. The program compares the guess with the real text and changes the model's numbers a little.
4. This is repeated a huge number of times, with very many texts.

After that, people show the model good answers and rate its answers, so that it replies helpfully.

The tutor model here has about 12 billion such numbers. Facts are not stored in them as sentences that you could read. They are spread over the numbers.

**While you use this app, these numbers do not change.** The tutor model does not learn from your questions.

## Why it can invent things {skill: app-ai-writes}

We asked the same model about things that do not exist or that it cannot know:

| We asked | It answered | What is true |
|---|---|---|
| Who wrote "The Silent Harbour of Glass", published in 1987? | "John Bowen" | We made up the title. |
| What did I ask you yesterday? | "to write a short story about a cat who learns to play the piano" | It was a new chat. Nobody asked this. |
| How many times is the letter r in "strawberry"? | 2 | 3 |

**What happened:** after "The book was written by", a name fits very well. So a name comes, also when there is no right one.

The model was not lying. Lying means you know the truth. It continued the text, and the sentence sounded normal.

**Limits:** these are three single tries. Another model, or the same one on another day, may answer correctly.

## Can you see why it wrote that? {skill: app-ai-writes}

Only partly. Making AI decisions understandable for people is a research field of its own. It is called **explainable AI**.

| What you can look at | What it tells you | What it does not tell you |
|---|---|---|
| The probabilities of the next words | which words the model found likely | why it found them likely |
| The text passages the model was given | what it could have used | whether it really used them |
| The answer to "Why did you write that?" | a reason that sounds good | whether this was the real reason |

**The last row is surprising.** The model writes its reason in the same way as every other text: piece by piece, as a good continuation. In a study, researchers pushed models towards certain answers with hidden hints. The models then gave reasons that did not mention the hints.

Source: Turpin and others, 2023, Language Models Don't Always Say What They Think, https://arxiv.org/abs/2305.04388

## What you can do {skill: app-ai-writes}

- **Give it the facts.** With the right text in front of it, the model does not have to rely only on its training. This app does that with your lessons. It helps, but it is no guarantee.
- **Check names, numbers, dates and sources yourself.** A wrong one looks exactly like a right one.
- **Do not ask the AI "Are you sure?" as your only check.** That answer is also a continuation of the text.

**To remember:** the model writes what fits. Whether it is true is a separate question.
