"""The course about AI and this app: inactive until activated, shown as written, true to the code."""

import shutil
from pathlib import Path

import pytest
import yaml
from sqlalchemy import func, select

from app.db.models import Assessment, LearningObject
from app.kernel import curriculum, skill_graph
from app.kernel.learner import get_or_create_owner
from app.kernel.seed import draft_seed
from app.knowledge.repository import rrf

ROOT = Path(__file__).resolve().parents[2]
SEED = ROOT / "seeds" / "audhs-tutor"
SLUG = "app-ai-writes"


@pytest.mark.parametrize(
    ("slug", "parts", "picture"),
    [
        (SLUG, 6, "next-word"),
        ("app-ask-tutor", 6, "question-path"),
        ("app-find-passage", 7, "two-searches"),
    ],
)
async def test_lessons_are_inactive_then_read_as_written(client, db, slug, parts, picture) -> None:
    owner = await get_or_create_owner(db)
    draft = await draft_seed(db, owner.id, SEED)
    assert draft.status == "draft" and draft.area_id
    assert not [p for p in draft.validation_json if p["level"] == "error"]
    assert await skill_graph.get_node_by_slug(db, slug) is None
    await curriculum.publish_draft(db, owner.id, draft.id, expected_version=draft.version)
    first = await skill_graph.next_skill(db, owner.id)
    assert first is not None and first.slug == SLUG  # the course starts with how AI works
    node = await skill_graph.get_node_by_slug(db, slug)
    assert node is not None and await skill_graph.is_unlocked(db, owner.id, node.id)
    reading = (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json()
    titles = [s["title"] for s in reading["sections"]]
    assert titles[0] == "The main point" and titles[-1] == "What you can do"
    assert len(titles) == parts
    assert any(f"](/lessons/{picture}.svg)" in s["text"] for s in reading["sections"])
    assert (ROOT / "frontend" / "public" / "lessons" / f"{picture}.svg").is_file()
    progress = (await client.get("/api/assess/progress", params={"skill_id": node.id})).json()
    assert progress == {"answered": 0, "total": 5, "later_ready": 0}


def test_the_simple_points_give_the_same_winner_as_the_app() -> None:
    """Each entry: places on the two lists. The lesson's 1, 1/2, 1/3 and the real formula agree."""
    cases = {
        "table": {"A": (1, 3), "B": (2, 1), "C": (3, 2)},
        "worked example": {"X": (1, 2), "Y": (4, 1)},
        "exercise": {"P": (2, 2), "Q": (1, 3)},
        "question": {"R": (1, 3), "S": (2, 1), "T": (3, 2)},
    }
    for name, places in cases.items():
        simple = {p: sum(1 / place for place in pair) for p, pair in places.items()}
        lists = []
        for i in (0, 1):
            at = {pair[i]: p for p, pair in places.items()}
            lists.append([at.get(n, f"other-{i}-{n}") for n in range(1, max(at) + 1)])
        for k in (1, 60):  # 1 is what Qdrant's own fusion uses, 60 the offline adapter
            real = [p for p in rrf(lists, k) if p in places]
            assert real == sorted(simple, key=lambda p: -simple[p]), (name, k)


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
