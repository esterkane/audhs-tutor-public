# Optional subject modules

2026-12-14, owner decisions: Supabase, Elasticsearch and Cribl, and later the same day Vector search,
PostgreSQL, Qdrant and Kubernetes, are pluggable subjects, not fixed parts of AuDHS-Tutor. The fixed topics are
in [focus-topics.md](focus-topics.md).

## Behaviour

- Preferences → Optional modules has one switch per module. All are off by default.
- A module that is off is hidden in Knowledge projects, on the knowledge map (after a focus reset) and in the
  Topic list for new material. Its page explains that it is off.
- Switching a module off deletes nothing. Writing, evidence and drafts return when it is switched on. An
  existing draft keeps its technology while the module is off.
- Knowledge projects names the modules that are off, so they stay easy to find.

| Module | What it contains | Where the code is |
|---|---|---|
| Supabase | Project brief, SQL practice and the separate tutor and lab | Brief, screens and adapters here; tutor and lab in the private `audhs-module-supabase` repository |
| Elasticsearch | Project brief and Boolean-query practice | Here |
| Vector search, PostgreSQL, Qdrant, Kubernetes | One project brief each | Here |
| Cribl | Nothing yet | No switch, because it would do nothing |

## Install the Supabase tutor

From the repository folder, then restart the app and fill in the `SUPABASE_PROJECT_*` settings in `.env`:

```bash
git clone https://github.com/esterkane/audhs-module-supabase integrations/supabase-tutor
```

The folder is ignored by Git here. Without it the app starts normally and the Supabase page says that the module
is not installed. `PROJECT_REVISION` in `backend/app/integrations/supabase_project.py` names the module commit
these adapters were tested with.

## Add a module

1. Add a project brief in `kernel/projects.py` and, if needed, a topic (`focus_reset.py`, `learning_scope.py`,
   `schemas/knowledge_authoring.py`).
2. Add one entry to `MODULES` in `kernel/modules.py` and a `modules.<name>` preference, default off.
3. Add its title in `frontend/src/features/preferences/modules.ts`.

## Limits

- The switch controls what the learner sees. It does not unload code: the Supabase adapters under
  `backend/app/integrations/` and `frontend/src/features/supabaseTutor/` still ship with the app, idle.
- The tutor API under `/api/supabase-project` depends on installation and `.env`, not on the switch.
- Module files are not loaded from third parties. This is a switch for known modules, not a plug-in marketplace.
- Tests that need the Supabase module are skipped when it is not installed, which includes CI. Run the backend
  tests with the module cloned before changing its adapters.

## History

The module's files were removed from this repository's Git history on 2026-12-14 and kept, with their own
history, in `audhs-module-supabase`. The same rewrite replaced an earlier tutor persona with Morrow in all
earlier commits. Commit identifiers after that point changed; older clones must be replaced, not pushed.
