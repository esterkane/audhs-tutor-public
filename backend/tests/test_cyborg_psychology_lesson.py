"""The first cyborg-psychology lesson: valid, inactive until activated, and shown as written."""

from pathlib import Path

from app.kernel import curriculum, skill_graph
from app.kernel.learner import get_or_create_owner
from app.kernel.seed import draft_seed

SEED = Path(__file__).resolve().parents[2] / "seeds" / "cyborg-psychology"
SLUG = "cy-explain-or-do"


async def test_lesson_is_an_inactive_draft_then_reads_as_written(client, db) -> None:
    owner = await get_or_create_owner(db)
    draft = await draft_seed(db, owner.id, SEED)
    assert draft.status == "draft" and draft.area_id
    assert not [p for p in draft.validation_json if p["level"] == "error"]
    assert await skill_graph.get_node_by_slug(db, SLUG) is None
    await curriculum.publish_draft(db, owner.id, draft.id, expected_version=draft.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    reading = (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json()
    sections = {s["title"]: s["text"] for s in reading["sections"]}
    assert list(sections)[-1] == "A routine you can try"  # nothing was cut at the passage limit
    assert (
        "| GPT Base | 42% | 27% |\n| GPT Tutor | 64% | 32% |"
        in sections["The same AI, set up in two ways"]
    )
    assert len([t for t in sections.values() if "Source: " in t]) == 4
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 0, "total": 6, "later_ready": 0}
