# Sixth lesson: How does an AI draft become a lesson?

29 December 2026. Inactive editorial draft, derived in new words from K05. Skill `app-lesson-made`; base merged main `e1b35356`.
Teach the difference between an AI proposal, structural validation, checking a claim against its source, and the learner's explicit activation. A correction starts as another draft; earlier records remain history.
Follow the current course pattern: six reading parts, an original diagram with text equivalent, two worked examples, faded practice, four choice questions, explain-back and two questions available after two days.
Use the existing authored seed/draft flow. No kernel, schema, API, model routing, grading, FSRS or event-contract changes. The learner keeps mode/energy, optional confidence, help and stop choices.
Prepare review in isolated data only. No live learner-state changes, activation, publication, paid calls or instructor-key ingestion.

## Existing Claude work checked first

Available Claude history records the cloud session reading the Mac-week plan and code, then waiting for the private K05 input without changing files. All42 remote branch names and recent PRs were checked; no lesson6 branch/PR was found. The old `claude/mac-learning-personas` branch was inspected and contains no `app-lesson-made` work. The cloud-session URL currently redirects to sign-in; later private cloud turns could not be inspected. This content is new work, not attributed to Claude.

## Code-checked claims

| Claim | Current implementation |
| --- | --- |
| Saving a draft does not activate a skill | `kernel/seed.py:draft_seed`, `kernel/curriculum.py:create_draft` |
| Validation checks structure and references, not the truth/support of every claim | `kernel/curriculum.py:_validate_payload`, `validate_payload` |
| Ordinary course activation uses the publish operation | `kernel/curriculum.py:publish_draft`, `routes/Curriculum.tsx:DraftEditor` |
| Published drafts cannot be edited in place | `kernel/curriculum.py:update_draft`, `api/knowledge_authoring.py:revise` |
| Changed lesson-object fields create a new version; earlier objects remain | `kernel/curriculum.py:publish_draft`; identical fields may be reused |
| Question/history records are not silently rewritten by a lesson correction | `kernel/curriculum.py:publish_draft` assessment dedup/addition; changed rubrics/source links alone do not guarantee a new question |
| Unaccepted revisions do not become accepted reading | `kernel/curriculum.py:latest_accepted_material`, `api/knowledge_authoring.py:accepted_reading` |
| Source-review proposals do not automatically replace accepted lessons | `kernel/knowledge_reviews.py:propose_revision` |

The private saved-answer activation flow is different and is not taught as the universal course workflow. K01 is explained briefly rather than added as a missing prerequisite lock. Recall-only requirements follow this course's current policy; open feedback is not promoted to mastery.

## Verification

Completed on the isolated review instance; the lesson remains an inactive draft.

- 59 focused backend checks pass, including extension from the first five lessons without replacing their 35 assessment IDs and absence of the sixth skill before activation.
- `make lint` passes. The linked dependency directory caused a nonfatal dependency-install precheck warning; Ruff, formatting and ESLint completed successfully.
- Independent Codex code and pedagogy reviews completed. Three editorial findings were corrected: optional independent practice with help available throughout, less predictable choice-answer lengths, and literal next-step wording. No unresolved findings were reported. Claude was not called or credited as a reviewer.
- The saved native draft has one skill, seven questions bound to seven source passages, no validation errors, and zero active learning objects, assessments, attempts or competency-evidence rows in its separate review database.
- Browser checks at 320px and 1280px verified the six-part reading preview, diagram, seven questions, native source passage display, no horizontal overflow and no API writes. The reading preview had no detected WCAG A/AA axe violations. The draft remained `draft` after both checks.

The local reading preview is `/local-learning/lesson6-review.html` on the isolated review server; it exposes proposed answer criteria for editorial review and saves no answers. Receipts and screenshots are held outside the application checkout. No live installation, learner progress, publication or activation changed. These checks do not establish learning effectiveness or learner acceptance. Do not activate from automated review results.

## PR review follow-up

Automated review identified useful clarifications: guided practice now precedes independent authoring; the transfer question explicitly asks for an AI-assisted correction workflow; the reading distinguishes built-in file/import updates from in-app editable revisions and explains explicit question exclusion or evidence-backed replacement.

Question-source bindings in the isolated review draft were added to that preview payload. The generic `draft_seed` importer binds lesson objects to source passages but does **not** bind these seven assessments to individual passages. Importing the canonical seed therefore does not reproduce the preview's seven `Read question source` buttons or establish eligibility for evidence-backed question replacement. Lesson source passages remain available. Automatic question binding is separate work; no importer change is claimed here.

The owner subsequently authorized commit/push, PR creation and merge after green CI, then explicitly requested activation of all six lessons in the everyday app. That operational activation is separate from merging the source and follows a private backup and database-copy rehearsal. Earlier inactive-preview observations above describe their verified checkpoint.
