"""The course about this app: inactive until activated, shown as written, true to the code."""

import shutil
from pathlib import Path
from uuid import uuid4

import yaml
from sqlalchemy import func, select

from app.db.models import (
    Assessment,
    AssessmentRubric,
    CompetencyEvidence,
    LearningObject,
    ReviewItem,
)
from app.kernel import curriculum, skill_graph
from app.kernel.learner import get_or_create_owner
from app.kernel.seed import draft_seed
from app.kernel.skill_graph import MASTERY_UNLOCK
from app.models_ai import registry

ROOT = Path(__file__).resolve().parents[2]
SEED = ROOT / "seeds" / "audhs-tutor"
SLUG = "app-remember-or-do"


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
    assert list(sections)[0] == "The main point" and list(sections)[-1] == "What you can do"
    assert len(sections) == 7
    assert "](/lessons/two-records.svg)" in sections["Two records"]
    assert (ROOT / "frontend" / "public" / "lessons" / "two-records.svg").is_file()
    assert "| 75% | 56% |" in sections["Good today is not good next week"]
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 0, "total": 6, "later_ready": 0}


async def test_the_records_change_exactly_as_the_lesson_says(client, db, fake_local) -> None:
    text = (SEED / "sources" / "remember-it-or-do-it.md").read_text(encoding="utf-8")
    assert f"know the earlier one to {MASTERY_UNLOCK:.0%}" in text
    await registry.seed_defaults(db, installed_ollama_tags={"llama3.1:8b"})
    owner = await get_or_create_owner(db)
    draft = await draft_seed(db, owner.id, SEED)
    await curriculum.publish_draft(db, owner.id, draft.id, expected_version=draft.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    session = (await client.post("/api/sessions", json={"mode": "steady", "energy": 3})).json()
    where = {"session_id": session["id"]}
    rows = (
        await db.scalars(select(Assessment).where(Assessment.skill_id == node.id).order_by("id"))
    ).all()
    choice = [r for r in rows if r.kind == "mcq"]
    open_questions = [r for r in rows if r.kind == "explain_back"]

    async def answer(row: Assessment, value: str, hints: int = 0) -> dict:
        shown = (await client.get(f"/api/assess/items/{row.id}", params=where)).json()
        body = {"assessment_id": row.id, "answer": value, "hint_count": hints}
        reply = await client.post(
            "/api/assess/attempt",
            json={**where, **body, "content_version": shown["content_version"]},
            headers={"Idempotency-Key": str(uuid4())},
        )
        assert reply.status_code == 200, reply.text
        return reply.json()

    async def records() -> tuple[list[tuple[str, float, float]], int]:
        evidence = await db.scalars(select(CompetencyEvidence))
        cards = await db.scalar(select(func.count()).select_from(ReviewItem))
        return [(e.dimension, e.score, e.weight) for e in evidence], int(cards or 0)

    for hints, row in enumerate(choice[:2]):  # the second one with a hint
        await answer(row, str(row.item_json["answer"]), hints)
    assert await records() == ([("recall", 1.0, 1.0)] * 2, 2)

    rubric = await db.get(AssessmentRubric, open_questions[0].rubric_id)
    assert rubric is not None
    fake_local.structured = {
        "criterion_results": [
            {"criterion": c["criterion"], "passed": True, "evidence": "synthetic"}
            for c in rubric.criteria_json
        ],
        "confidence": 0.95,
        "feedback": "Synthetic feedback.",
        "next_step": "Synthetic next step.",
    }
    out = await answer(open_questions[0], "The plan says when, the record says what was shown.")
    assert out["outcome"] == "provisional_feedback"
    assert await records() == ([("recall", 1.0, 1.0)] * 2, 2)  # the AI's praise changes nothing

    calls = len(fake_local.calls)
    await answer(open_questions[1], "I don't know")
    evidence, cards = await records()
    assert len(evidence) == 3 and evidence[2][1] == 0.0 and cards == 3
    assert len(fake_local.calls) == calls  # no AI was asked


async def test_the_second_lesson_reads_as_written_and_locks_nothing(client, db) -> None:
    owner = await get_or_create_owner(db)
    draft = await draft_seed(db, owner.id, SEED)
    await curriculum.publish_draft(db, owner.id, draft.id, expected_version=draft.version)
    node = await skill_graph.get_node_by_slug(db, "app-question-path")
    assert node is not None and await skill_graph.is_unlocked(db, owner.id, node.id)
    reading = (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json()
    titles = [s["title"] for s in reading["sections"]]
    assert titles[0] == "The main point" and titles[-1] == "What you can do" and len(titles) == 6
    assert (ROOT / "frontend" / "public" / "lessons" / "question-path.svg").is_file()
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 0, "total": 6, "later_ready": 0}


async def test_adding_a_lesson_keeps_the_first_one_and_its_questions(db, tmp_path) -> None:
    """The course grows by publishing the whole seed again."""
    owner = await get_or_create_owner(db)
    old = tmp_path / "audhs-tutor"
    shutil.copytree(SEED, old)
    data = yaml.safe_load((old / "skills.yaml").read_text(encoding="utf-8"))
    for part in ("learning_objects", "assessments"):
        data[part] = [x for x in data[part] if x["skill"] == SLUG]
    data["skills"] = [x for x in data["skills"] if x["slug"] == SLUG]
    (old / "skills.yaml").write_text(yaml.safe_dump(data), encoding="utf-8")
    first = await draft_seed(db, owner.id, old)
    await curriculum.publish_draft(db, owner.id, first.id, expected_version=first.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    count = select(func.count()).select_from(Assessment).where(Assessment.skill_id == node.id)
    before = await db.scalar(count)

    second = await draft_seed(db, owner.id, SEED)
    await curriculum.publish_draft(db, owner.id, second.id, expected_version=second.version)
    same = await skill_graph.get_node_by_slug(db, SLUG)
    assert same is not None and same.id == node.id and await db.scalar(count) == before
    versions = await db.scalars(
        select(LearningObject.version).where(LearningObject.skill_id == node.id)
    )
    # Publishing keeps the old version as history; every reader takes the newest one.
    assert sorted(versions) == [1, 2]
