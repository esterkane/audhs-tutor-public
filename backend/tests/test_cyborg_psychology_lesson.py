"""The first cyborg-psychology lesson: valid, inactive until activated, and shown as written."""

import shutil
from pathlib import Path

from sqlalchemy import select

from app.db.models import Assessment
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
    # The point and what to do come before the studies; nothing was cut at the passage limit.
    assert list(sections)[:2] == ["The main point", "What you can do"]
    assert list(sections)[-1] == "How to check a claim"
    assert (
        "| GPT Base | 42% | 27% |\n| GPT Tutor | 64% | 32% |"
        in sections["A school that tried both ways"]
    )
    assert len([t for t in sections.values() if "Source: " in t]) == 4
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 0, "total": 6, "later_ready": 0}


async def test_a_reworded_reading_text_keeps_the_answers_already_given(
    client, db, tmp_path
) -> None:
    owner = await get_or_create_owner(db)
    old = tmp_path / "cyborg-psychology"
    shutil.copytree(SEED, old)
    notes = old / "sources" / "explain-it-or-do-it-for-me.md"
    notes.write_text(
        notes.read_text(encoding="utf-8").replace("## The main point", "## Earlier opening"),
        encoding="utf-8",
    )
    first = await draft_seed(db, owner.id, old)
    await curriculum.publish_draft(db, owner.id, first.id, expected_version=first.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    session = (await client.post("/api/sessions", json={"mode": "steady", "energy": 3})).json()
    question = await db.scalar(select(Assessment).where(Assessment.skill_id == node.id))
    assert question is not None
    where = {"session_id": session["id"]}
    shown = (await client.get(f"/api/assess/items/{question.id}", params=where)).json()
    answer = {
        **where,
        "assessment_id": question.id,
        "answer": "1",
        "content_version": shown["content_version"],
    }
    key = {"Idempotency-Key": "52b914ea-2562-4e73-821e-f25431583c87"}
    reply = await client.post("/api/assess/attempt", json=answer, headers=key)
    assert reply.status_code == 200, reply.text

    second = await draft_seed(db, owner.id, SEED)
    assert second.id != first.id and second.status == "draft"
    await curriculum.publish_draft(db, owner.id, second.id, expected_version=second.version)
    current = await skill_graph.get_node_by_slug(db, SLUG)
    assert current is not None and current.id == node.id
    reading = (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json()
    titles = [s["title"] for s in reading["sections"]]
    assert titles[0] == "The main point" and "Earlier opening" not in titles
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 1, "total": 6, "later_ready": 0}
