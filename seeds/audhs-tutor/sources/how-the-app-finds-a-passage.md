---
title: "How does the app find the right passage? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "Search"
publication_date: 2026-12-16
---

## The main point {skill: app-find-passage}

**The app searches in two ways at once: for the same words and for a similar meaning. Then it combines both lists. A place at the top means "this fits your question". It does not mean "this is true".**

Think of two librarians. You ask both for help.

- The first one looks for books that contain **your exact words**.
- The second one thinks about **what you mean**.

Each gives you a list. A book that is high on both lists is a good one to start with. But neither of them has checked whether the book is right.

Where the comparison stops: real librarians understand what they read. The app only compares words and numbers.

## Two ways to search {skill: app-find-passage}

![Your question goes to two searches. The word search asks which texts have the same words. The meaning search asks which texts are about the same. Both lists are combined into one list with the best fit at the top. The list is not checked for truth.](/lessons/two-searches.svg)

| | Word search | Meaning search |
|---|---|---|
| **Good at** | names, numbers, error codes | questions in your own words |
| **Weak at** | other words for the same thing | exact codes and rare names |
| **How it works** | Counts shared words. Rare words count more. | A small AI model turns each text into a long row of numbers. Similar texts get similar numbers. |

## An example {skill: app-find-passage}

You have three passages:

- **A:** "Error E-4012 appears when the disk is full."
- **B:** "When there is no space left, the computer cannot save anything."
- **C:** "A disk can be replaced in ten minutes."

**You ask: "What is E-4012?"** The word search finds A at once, because the code is in it. For the meaning search, the code says very little.

**You ask: "Why can't I save my file?"** B fits best. The meaning search can find it, although "file" is not in B. The word search finds "save" in B, but it does not know that a full disk is also a reason. So it misses A.

One search alone would fail for some questions. Together they miss less.

## How two lists become one {skill: app-find-passage}

The two searches give points on different scales. You cannot just add them. It would be like adding degrees and kilometres.

So the app looks only at the **place** on each list. Here is a simple version: place 1 gives 1 point, place 2 gives a half, place 3 gives a third.

| Passage | Word search | Meaning search | Points together |
|---|---|---|---:|
| **A** | place 1 | place 3 | 1 + 0.33 = 1.33 |
| **B** | place 2 | place 1 | 0.5 + 1 = **1.5** |
| **C** | place 3 | place 2 | 0.33 + 0.5 = 0.83 |

**What happened:** B wins, although it is only second in the word search. It is high on both lists.

The app uses a slightly different formula, with smaller steps between the places. The idea is the same. Afterwards, a second AI model may sort the passages once more. So the list you see can have a different order than this table.

## What the search cannot do {skill: app-find-passage}

- **It cannot find what is not there.** If your material has no answer, no search can find one.
- **It does not notice that a passage fits badly.** It offers the closest ones it has, even when they are not close at all. If you ask about baking bread and there are only texts about computers, you can still get a computer text. Sometimes it finds nothing. But getting a result does not mean that it fits.
- **It does not check the truth.** An old or wrong passage can be at the top, because it fits the words.

**Why this matters:** the AI model gets these passages. If they do not fit, the answer can sound good and still miss your question.

## When the app searches {skill: app-find-passage}

In a lesson like this one, the app does not depend on the search alone. It takes the lesson's own passages first. If there is room left in the packet, it adds passages from the search.

On the Ask page there is no lesson. There you choose the passages yourself:

1. Open "Attach local sources (optional)".
2. Search, and look at what comes up.
3. Tick the passages that fit, six at most.

If you attach nothing, the model answers without passages from your material.

## What you can do {skill: app-find-passage}

1. **Looking for something exact?** Write the exact name, number or error code.
2. **Looking for an idea?** Write a whole question, not only one word.
3. **The passage does not fit?** Ask again with other words. The two searches then give other lists.
4. **Important?** Open the passage. Check whether it answers your question, and how old it is.

**To remember:** the search finds what is similar. You decide whether it is right.
