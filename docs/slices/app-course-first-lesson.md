# First lesson: "How does AI write an answer?"

2026-12-16. Skill `app-ai-writes` in `seeds/audhs-tutor/`. It replaces "Remember it or do it?", which the owner
found confusing: it was about learning records, its questions used traffic signs and word tests, and some asked for
the app's internal names. The owner chose to start with AI. The pack has no material on how a model works, so this
lesson uses measurements and public research.

## What was checked

| Statement | Checked against |
|---|---|
| The three next-word rows | `gemma3:12b`, Ollama 0.40.4, raw prompt, temperature 0, top log probabilities |
| The invented author, the invented chat, the wrong count | the same model, one try each, temperature 0 |
| The three cafe names | the same model, temperature 1, seeds 1 to 3 |
| About 12 billion numbers | the model's parameter size in Ollama, 11.8B |
| Training by examples and ratings | Ouyang and others 2022, arXiv 2203.02155 |
| Stated reasons can hide the real influence | Turpin and others 2023, arXiv 2305.04388 |

## Rules for questions in this course

Each question is about AI or this app, explains its own words, and asks for one thing. No question tests a name that
only the lesson uses. Four choice questions and one open question per lesson, two later ones.

The skills of the first two lessons have new slugs, because material from before a clean start stays hidden.

## Limits

Single tries show that invention happens, not how often. Nobody has studied the lesson yet.

## Replacing the earlier course

Activating a course never removes lessons. An installation that has the earlier course first retires it with
`scripts/reset_learning_focus.py --renew` (dry run without `--apply`, with a backup). Attempts, evidence and reviews
stay saved. `test_focus_reset.py` covers this path.
