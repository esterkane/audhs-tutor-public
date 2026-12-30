# Home Ask visibility after loading

29 December 2026. A learner with no saved session can open Ask from the initial mobile viewport after Home finishes loading, including the first-visit comfort notice.
The no-session Ask/project links sit beside the Home heading, before the tall start card. The card keeps its primary Start action and explicit capacity/energy controls; saved-session alternatives stay in their disclosure.
No schema, API, model, event or learning-state change. Existing navigation, preferences, checkpoints and mode/energy semantics remain authoritative.
DOM order matches visual/keyboard order. Preserve reduced motion, narrow layouts, focus and fixed-navigation clearance.
The regression releases a held session lookup, waits for Home data and rendered selection, then checks the unscrolled link is entirely in the viewport and unobscured before keyboard navigation. Original viewport checks remain intact.

## Baseline and reproduction

Audited main `7c47a0b9` was locally fast-forwarded to PR37 head `01871940` on `codex/continue-audited-main`; no remote branch changed. The new settled-state regression failed before the layout fix at390px with viewport ratio0. Previously the same link could pass at y500 during session lookup, then move to y1064 when the600px start card mounted.

This owner-requested visibility fix supersedes the earlier J2 placement of these two no-session links below the topic row. It does not remove the comfort notice, collapse capacity controls, add duplicate links or change saved-session layout.

## Acceptance and verification

- [x] First-visit320×568,320×900,390×667,390×844,390×900 and1280×900 settled no-session Home: complete unscrolled viewport intersection, no fixed-navigation obstruction, keyboard activation, no sideways overflow.
- [x] Existing Ask saved-session preservation, suggestions, streaming/recovery and follow-up journeys.
- [x] Home saved-session alternatives, mode/energy and late-default behavior; shell/comfort accessibility.
- [x] PR37 fifth-lesson/focus-reset backend checks; frontend types, lint, components and build.
- [x] Independent code review; record exact commands/results and limitations here before completion.

## Review fixes

Independent read-only code review found no issues. It noted that startup waits are not a guarantee against arbitrary future refetches; saved-session and late-default journeys were retained and passed. The final regression additionally requires successful startup responses, full viewport ratio1, zero initial scroll, hit testing, no horizontal overflow, keyboard activation and zero axe WCAG A/AA violations. Existing viewport assertions are unchanged.

## Exact validation

- Before the layout fix: the new390px settled-state regression failed at `toBeInViewport({ ratio: 1 })`, viewport ratio0. This preserves the failing-before/fixed-after evidence.
- `pnpm build`: types and production build pass; existing chunk-size warnings remain.
- `pnpm lint`: pass. Owner-requested precommit `UV_NO_SYNC=1 make lint` also passes: backend Ruff,743-file format check, strict mypy372 files, frontend types and ESLint.
- `pnpm test`:181 files,976 component tests pass (30.05s).
- `PYTHONDONTWRITEBYTECODE=1 .venv/bin/python -m pytest -q -p no:cacheprovider tests/test_app_course_lesson.py tests/test_focus_reset.py tests/test_provisional_feedback_policy.py`:24 pass (5.55s), including PR37 lesson content and routing assertions.
- Related Chromium suite:77 pass (3.2m). Exact file selection below. This run used the three initial viewport cases; production code was unchanged afterward.
- Final test-only expansion and successful-response assertions: `pnpm exec playwright test e2e/ask-workspace.spec.ts --grep "Settled Home|Ask preserves sessions" --reporter=list`:8 pass (23.0s), covering all six final viewport sizes plus both original Ask journeys. These exercise the final helper and assertions.
- `git diff --check`: pass.

Related suite command (inside the isolated frontend):

```sh
SANDBOX_API_PORT=8037 SANDBOX_UI_PORT=5237 UV_NO_SYNC=1 pnpm exec playwright test \
  e2e/ask-workspace.spec.ts e2e/home-alternatives.spec.ts e2e/home-resume.spec.ts \
  e2e/home-session-intent.spec.ts e2e/home-area-readiness.spec.ts e2e/home-late-default.spec.ts \
  e2e/design-shell.spec.ts e2e/design-surfaces.spec.ts e2e/comfort-design.spec.ts \
  e2e/brand-system.spec.ts e2e/shell-orientation.spec.ts --reporter=list
```

All browser commands used separate sandbox ports8037/5237, empty hosted keys and budget0. Installed test dependencies were reused, not freshly installed from lockfiles. The package script runner emitted a nonfatal dependency-precheck warning; actual build/lint/component commands completed successfully. No dependency manifests changed. Synthetic/fake browser inference is not real-model qualification. Temporary test servers shut down; no live data/service changes.

## Delivery boundary and next action

The owner authorized committing this slice, pushing it to PR37 and merging only after green CI. This checkpoint is based on PR37 head01871940; local scoped verification is complete and remote CI is pending. No content activation or deployment is included. Final publication status is checked against GitHub rather than assumed from local results. Broader design adoption and human-device acceptance remain separate work.
