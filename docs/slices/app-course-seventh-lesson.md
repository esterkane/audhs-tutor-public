# Seventh lesson: What do skill scores and review dates tell you?

29 December 2026. A03 editorial draft, skill `app-know-remember`, based on merged main `f8d67b17` after PR38.
Teach task evidence versus review timing, their recall-memory link, supported practice and provisional model feedback using AI-search examples.
Follow the course pattern: six reading parts, an original diagram with text equivalent, two worked examples, guided then optional independent practice, four choice questions, explain-back and two later questions.
Use the existing inactive seed/draft flow in a separate synthetic review database. No live learner changes, activation, schema, API, model, scheduler, grading or UI-logic changes.
Keep help, stopping, mode/energy and optional confidence choices; no forced unaided attempt, score reset or hosted model call.

## Existing work and spec

The Mac-week plan selects A03 after lesson6 is merged; it does not select the next numeric import file P01. Read A03 and the expanded kernel-and-orchestration bundle before writing new words. The pack and instructor answers are not copied into the repository.

Available Claude history, prior audit findings, current remote branches and recent PRs were checked first. No `app-know-remember` branch or PR was found. Claude's older A03 lesson `app-remember-or-do` entered PR33 and was replaced after the owner rejected its off-topic examples and questions. That older source and its history were inspected, not reactivated. This draft uses AI-search examples and the new requested slug. The prior cloud session required sign-in when checked during lesson6; later private cloud turns remain uninspected. No new Claude consultation was launched or implied.

## Current-code claim map

| Claim | Current code |
| --- | --- |
| Evidence is grouped by recall, explanation, application and transfer | `kernel/competency.py:DIMENSIONS`, `record_evidence`; `orchestrator/grader.py:DIMENSION_FOR_KIND` |
| Mastery summarizes required dimensions under policy; this seed requires recall | `kernel/competency.py:required_dimensions`, `mastery_from_states`; `seeds/audhs-tutor/skills.yaml` |
| Memory and competency have separate records but recall can use memory estimates | `kernel/memory.py:mean_retrievability`; `kernel/competency.py:refresh` |
| First scored choice attempts can add recall evidence and update memory, including reported hints | `orchestrator/grader.py:attempt`; `kernel/memory.py:rating_from_score` |
| Reported hints prevent a scored attempt's automatic Easy rating; they do not prove all support was detected | Same paths; learner-supplied `AttemptRequest.hint_count` |
| Model-checked free-text results are provisional feedback without competency/FSRS writes | `orchestrator/grader.py` model-result branch; `orchestrator/provisional_feedback.py:persist_staged` |
| Explicit review ratings update item memory/history, not a separate competency-evidence row | `api/review.py:rate`, `kernel/memory.py:review` |
| Confidence is optional self-report, distinct from grader confidence | `schemas/grading.py:AttemptRequest`, `orchestrator/grader.py`; `kernel/competency.py:record_evidence` |

Do not generalize model-checked free text to every free-text path: deterministic cloze/code and explicit rubric-only paths differ. Do not promise that hinted choices cannot count or that a review rating can never affect the later skill summary. No efficacy, independent-ability certification or guaranteed forgetting date is asserted. A03's conceptual exercises use invented observations and do not write learning state.

## Review boundary

The canonical seed importer binds learning objects to source passages but does not bind each assessment to an individual passage. The saved review draft uses that same payload, so lesson-source reading is available without claiming per-question source buttons or evidence-backed question-replacement eligibility. No preview-only question bindings are added.

## Verification

- **92 focused tests pass** after the final editorial changes: course reading, focus reset, curriculum, conflicts, knowledge authoring, kernel competency/memory, provisional-feedback policy, review requests and progress evidence. The extension regression checks both the earlier 35-question boundary and the current 42-question boundary, preserving prior assessment IDs and adding seven new questions only on isolated test activation. Fresh tests do not activate the saved review draft.
- **Full `make lint` passes:** Ruff, formatting, mypy, TypeScript and ESLint. The linked dependency directory caused the same nonfatal dependency-install precheck warning as lesson6; actual checks completed successfully. No dependency or lockfile change.
- **Independent Codex reviews completed:** no code correctness findings. Two minor pedagogy findings were fixed and rechecked: define filter/field in the transfer question, and replace database-row jargon with plain wording. No unresolved findings. No Claude model consultation or efficacy study is implied.
- **Persisted canonical inactive draft:** one skill, seven questions, eight lesson-source passages, zero per-question source bindings and no validation errors. It remains `draft`, version1. Its synthetic database contains zero active skills, lesson objects, assessments, attempts, competency evidence, review items, memory states or model calls after browser review.
- **Browser checks at 320px and 1280px:** six reading sections, loaded SVG, seven questions, keyboard opening/closing of proposed criteria, no detected WCAG A/AA axe violations in the reading preview and no horizontal overflow. Native draft review exposes all eight source passages, correctly exposes zero individual question-source buttons, and keeps activation unclicked. No API writes occurred.

The local editorial reading page is `/local-learning/lesson7-review.html` on the separate review instance. It shows proposed keys/criteria for review, saves no answers and cannot activate a lesson. Local receipts and screenshots remain outside the application checkout. This verifies preparation and bounded review flows, not real learner-session acceptance or learning effectiveness.

At the editorial checkpoint, lesson7 was not activated, committed, pushed, merged or installed in the everyday app. The owner subsequently authorized commit, push, PR creation and merge after all CI checks pass, explicitly keeping lesson7 inactive. Merging the source does not activate a lesson; no live import, publication/activation operation or runtime deployment is included. The everyday app retains lessons1–6 and its existing private state and routing configuration. Do not activate lesson7 from automated results.
