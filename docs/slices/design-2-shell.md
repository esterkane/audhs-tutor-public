# Design rework, slice 2: shell

2026-12-16. Builds on [slice 1](design-1-surfaces.md). Presentation and copy only: routes, saved
settings keys, learning logic and data are unchanged.

## What changed

- **Side menu.** It starts as icons on learning screens and with labels in the workbench. A manual choice is
  kept for this tab (`sessionStorage`), separately for each kind of screen.
- **Top bar.** Brand, Search, Save for later, Comfort. Nothing else.
- **Comfort.** One panel with focus mode, text size, theme, motion and sound. The settings use the same
  keys as the Settings page. Escape closes the panel and returns to the button.
- **Stop.** While sound plays or records, a Stop button stands next to Comfort, one Tab away. Stop is no
  longer repeated inside the Comfort panel. Audio controls on other pages keep their own Stop.
- **Area picker.** Only on Home, inside the new-session card. That card already states mode and energy.
- **Names.** The menu label, page heading and browser title are the same word for every page in the design's
  vocabulary. Texts that point to a page use its new name. Saved data and addresses keep their old keys.
- Content starts 32px below the top bar, or right after the tutor button where a page has one.

## Consequences to know

- Leaving focus mode with the mouse takes two steps: Comfort, then Exit focus mode. Escape still works.
- The area picker is no longer on Explore. Explore lists all areas itself.

## Left for later slices

- Session, review and recap headings, "Block" instead of "Activity", and hiding the menu in a session: slice 3.
- The tutor button above the content moves into the action bar: slice 3.
- Home keeps its current cards: slice 4.
