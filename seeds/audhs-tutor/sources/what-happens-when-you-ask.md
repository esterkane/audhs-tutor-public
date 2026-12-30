---
title: "What happens when you ask the tutor? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "The path of a question"
publication_date: 2026-12-16
---

## The main point {skill: app-ask-tutor}

**The AI model writes the answer. Ordinary program code does everything around it: it finds the passages, decides what the model sees, and saves the result.**

Think of a restaurant. You order. A waiter takes the order to the kitchen. Someone gets the ingredients. The cook prepares the meal. At the till, the meal is written down.

You see only the plate. But if something is wrong, it helps to know who did what. Was it the cook, or were the ingredients missing?

Where the comparison stops: this cook also has ingredients in their own pockets. An AI model knows many things from its training, and it can mix them in without telling you.

## The path of a question {skill: app-ask-tutor}

![Five steps. 1: you ask a question. 2: the program finds matching passages. 3: the program packs a small packet. 4: the AI model writes the answer. 5: the program saves the answer, and your skill record stays the same.](/lessons/question-path.svg)

Only step 4 is AI writing. The other steps follow fixed rules.

The search in step 2 also uses a small AI model. It turns texts into numbers, so that the program can compare their meaning. It writes nothing.

This is the path of a normal question in a lesson. Some special cases are shorter. For example, a language conversation uses no course passages.

## What the model gets to see {skill: app-ask-tutor}

The model does not see your whole history. For each question it gets a new small packet:

| In the packet | Example |
|---|---|
| Rules for the tutor | "Explain one step at a time." |
| The goal of the lesson | "Say who does what when you ask a question." |
| Your settings | short answers, language |
| A summary of what you have shown | "two answers about remembering" |
| Passages, six at most. In a lesson, its own passages come first | a part of this lesson |
| Earlier answers on this topic, two at most | an explanation from last week |
| Your question | "What is the packet for?" |

**Why so small?** A model can read only a limited amount at once. And more text does not always help: the important part can get lost.

**What this means for you:** the tutor may not know what you said an hour ago. If it matters, write it into your question again.

## When something goes wrong {skill: app-ask-tutor}

Because the steps are separate, you can often see which one had the problem.

| What you see | What probably happened |
|---|---|
| An error message and no answer | The search or the model is not running. |
| The answer stops in the middle | The model stopped. The text so far stays on the screen. |
| "No course source for this" | The AI got no passage, or it found nothing useful in the passages. |
| "This answer could not be saved" | The model was fine. Saving failed. |
| A fluent answer that is wrong | No step noticed anything. |

The last row is the most important one. **A wrong answer does not look like an error.** The program can notice that a step is missing. It cannot notice that a sentence is false.

When the search is not running, you can still read the lesson. The lesson text does not need the search or the model.

## What a source number tells you {skill: app-ask-tutor}

In an answer you may see a number such as [1]. It points to a passage from your material.

**What the program checks:** whether passage 1 was really in the packet.

**What the program does not check:** whether passage 1 says what the answer claims.

It is like a footnote in a book. The footnote shows you where to look. You only know whether it is right when you look.

## What you can do {skill: app-ask-tutor}

When an answer matters to you:

1. Look for a source number. If there is none, the answer may come only from the model's training.
2. Open the passage and read it. Does it really say this?
3. If the answer does not fit, write the missing information into your question and ask again.

For a quick idea or an example, you do not need to do all this.

**To remember:** the program brings and saves, the model writes, and you check.
