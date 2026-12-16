#!/usr/bin/env python3
"""Offer a project-authored seed as an inactive draft — a dry run on a private snapshot by default.

  draft_seed.py --seed knowledge-engineering [--live]

Without `--live` the configured SQLite database is copied (online backup, source opened read-only),
the draft is built and validated there, and the copy is deleted. `--live` stores the seed's notes as
source passages and one *draft* in the configured database: nothing is activated and no learning
record changes. Review and activate it in the Curriculum screen. No model is called. Search finds the
notes only after `scripts/reindex.py`; reading the lesson does not need that.
"""

import argparse
import asyncio
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from draft_course import _snapshot  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.db.migrate import upgrade_to_head  # noqa: E402
from app.db.session import make_engine, make_session_factory  # noqa: E402
from app.kernel.learner import get_or_create_owner  # noqa: E402
from app.kernel.seed import draft_seed  # noqa: E402


async def _run_on(url: str, seed: str, mode: str) -> int:
    engine = make_engine(url)
    try:
        async with make_session_factory(engine)() as db:
            owner = await get_or_create_owner(db)
            draft = await draft_seed(db, owner.id, ROOT / "seeds" / seed)
            problems = draft.validation_json or []
            payload = draft.payload_json
            print(f"mode={mode} draft={draft.id} status={draft.status} title={draft.title!r}")
            print(
                f"skills={len(payload['skills'])} assessments={len(payload['assessments'])} "
                f"sources={sum(len(o['sources']) for o in payload['learning_objects'])}"
            )
            if mode == "live":
                print(f"review it in the app at /curriculum?draft={draft.id}")
            for p in problems:
                print(f"  {p['level']}: {p['where']}: {p['message']}")
            return 1 if any(p["level"] == "error" for p in problems) else 0
    finally:
        await engine.dispose()


async def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--seed", required=True)
    ap.add_argument("--live", action="store_true")
    args = ap.parse_args()
    if not (ROOT / "seeds" / args.seed / "skills.yaml").is_file():
        ap.error(f"no seed named {args.seed!r}")
    s = get_settings()
    if args.live:
        upgrade_to_head(s.sync_database_url)
        return await _run_on(s.database_url_resolved, args.seed, "live")
    # the snapshot is a plaintext copy of the learner's database: it lives only for this run
    with tempfile.TemporaryDirectory(prefix="audhs-seed-snapshot-") as td:
        url = _snapshot(s.sync_database_url, Path(td) / "snapshot.db")
        upgrade_to_head(url.replace("+aiosqlite", ""))
        return await _run_on(url, args.seed, "snapshot")


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
