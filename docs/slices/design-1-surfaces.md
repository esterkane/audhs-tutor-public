# Design rework, slice 1: tokens and surfaces

2026-12-16. Source: the owner's design system, wireframes and screen document. The owner fixed these
designs as not negotiable; the app follows them. This slice changes presentation only.

## What changed

- New tokens: `spacing-measure` 42rem, `text-lesson-title` 28/36, `radius-dialog` 8px. No token was renamed.
- `surfaceFor(pathname)` in `frontend/src/app/navigation.ts` holds the design's route map. The shell sets
  `data-surface` and `data-width` from it. An address that is not in the map is a workbench page.
- Learning screens: one 672px column, 16px text, 28px title. Workbench: 896px or 1280px, 14px text, 22px title.
- The widths are those of the content itself, as drawn in the wireframes. The side padding is added outside.
- The compact density setting used to set every page to 896px. It would have widened the reading column, so
  that width now applies to the workbench only. Compact still reduces the gaps between blocks everywhere.

## Decisions taken from "not negotiable"

The design listed three open questions. All are settled as the design recommends: the names Knowledge
material, Quiet space and Block; the explanation leaves the screen while answering; the navigation rail
starts collapsed on learning screens. They are built in slices 2 and 3.

- Long words in a learning title wrap. Without this, 200% text on a 390px screen scrolled sideways.
- `ingest-recovery.spec.ts` matched a course name that appears in two lists and passed only when the second
  list loaded late. It now selects the resumable run.

## Left as it was

- The broad compact `.grid` rule stays. No test proves that nothing depends on it.
- Focus mode no longer narrows a workbench page, because the width now comes only from the route map.

## Next

[Slice 2, shell](design-2-shell.md).
