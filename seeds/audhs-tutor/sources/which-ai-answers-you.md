---
title: "Which AI answers you? — study notes"
source_type: doc
trust_tier: 2
course: "How this app works (seed)"
section: "Choosing a model"
publication_date: 2026-12-20
---

## The main point {skill: app-which-model}

**This app does not have one AI. It has a list of models for each kind of job, and the program picks one for every request. A model on the list may only work if a check allows it. A model on the internet is refused unless you have allowed it for this exact task.**

A **model** is one trained AI program, for example Gemma 3 12B or Claude Haiku. Some run on this computer. Others run at a company on the internet, which is called **hosted**.

Think of a workshop with several workers. The workshop has a plan for each job: who does it first, and who steps in if that person is away. Some helpers come from outside. They may only enter if the owner has signed a pass for this job today.

Where the comparison stops: a worker knows that they are standing in. The models do not know about each other. The program decides everything and writes down who did the work.

## One list for each job {skill: app-which-model}

![A list for the job "give a hint". 1: Gemma 3 12B on this computer. 2: Llama 3.1 8B on this computer. 3: Claude Haiku on the internet, refused without your permission. The program takes the first model that is ready and allowed.](/lessons/model-list.svg)

The app splits its work into jobs: explain, give a hint, sum up, check an answer, turn text into speech, and more. Each job has a list.

For example, the list for **give a hint** is:

1. Gemma 3 12B, on this computer
2. Llama 3.1 8B, on this computer
3. Claude Haiku, on the internet

The program goes down the list and takes the **first model that is ready**. Ready means: the model is installed and marked as usable. In Settings › Models you can put your own choice at the top of a list.

Some lists have only one entry. Speech and search use only models on this computer.

## The check before a model may work {skill: app-which-model}

Being on the list is not permission. Before every request, the program checks the model again.

- **A model on this computer:** the program checks that the address really is this computer. It does this before your text is sent. For the models that write answers, it also checks that the model's files are stored here. For the voice that reads text aloud, it checks only the address.
- **A model on the internet:** the program refuses it, unless there is a short permission for exactly this model. Such a permission exists only while a task that the owner started is running, for example writing learning material. It runs out by itself.

If a model is refused, the program tries the next one on the list. If none is left, you get an error message instead of an answer. A refused model gets no text, so it does not appear in the record of model calls.

**This is the most important point:** a model being ready does not mean you agreed. Your text only leaves the computer when you allowed it for this task.

## When something goes wrong {skill: app-which-model}

- **The first model is not ready.** The program takes the next one and writes down that a stand-in answered.
- **The daily limit is reached.** Models on the internet cost money. Before such a request, the program sets aside the highest price it could cost. If that would reach the daily limit, the request is not sent. The program takes the next model on the list. If there is none, it stops with an error. For normal learning the limit is 1.50 dollars, unless the owner changes it. Writing learning material has its own limit, which the owner sets, and only one model, so there is no stand-in.
- **The answer breaks off in the middle.** The program stops with an error. It does not let another model finish the sentence, and it does not quietly send your question somewhere else.

Each time a model is asked, the program writes down which model it was, whether it was the first choice or a stand-in, how long it took, how much text went in and out, what it cost and what went wrong. A request stopped by the daily limit is written down too. Models that were not ready or not allowed are not.

## What can still go wrong {skill: app-which-model}

- **A stand-in can be weaker.** Llama 3.1 8B is smaller than Gemma 3 12B. An answer from a stand-in may be less exact.
- **The list is only as good as its testing.** Someone decided which model goes first. If that test was too small, the order can be wrong for your questions.
- **The check protects where your text goes, not whether the answer is right.** A model on this computer can still be wrong.

## What you can do {skill: app-which-model}

- **Look at Settings › Models** to see which model does which job, and change it if you want.
- **Treat an error message as a safe stop,** not as your mistake. Ask again later or read on.
- **Before you allow a model on the internet,** ask: which texts would it get, and is anything personal in them?

**To remember:** the program chooses, the model writes. A model on the list is not a model you allowed.
