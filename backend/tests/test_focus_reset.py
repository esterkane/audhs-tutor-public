from pathlib import Path

from sqlalchemy import func, select, update

from app.db.models import (
    CurriculumDraft,
    KnowledgeArea,
    LearnerPreference,
    LearnerProfile,
    ReviewItem,
    Session,
    SkillNode,
)
from app.kernel import areas, curriculum, focus_reset, focus_topics, preferences, skill_graph
from app.kernel.seed import draft_seed

KE_SEED = Path(__file__).resolve().parents[2] / "seeds" / "knowledge-engineering"
BEFORE = "2026-10-01T00:00:00+00:00"


async def test_reset_is_idempotent_and_retains_history_and_other_owners(db, learner):
    learner_id = learner.id
    other = LearnerProfile(display_name="Other")
    skill = SkillNode(
        slug="historical",
        title="Historical lesson",
        domain="programming",
        created_at="2026-10-01T00:00:00+00:00",
    )
    db.add_all([other, skill])
    await db.commit()
    session = Session(learner_id=learner_id, mode="steady", energy=3)
    own = ReviewItem(learner_id=learner_id, skill_id=skill.id, item_type="recall", prompt_json={})
    foreign = ReviewItem(learner_id=other.id, skill_id=skill.id, item_type="recall", prompt_json={})
    db.add_all([session, own, foreign])
    await db.commit()
    cutoff = await focus_reset.apply(db, learner_id)
    assert await focus_reset.apply(db, learner_id) == cutoff
    await db.refresh(own)
    await db.refresh(foreign)
    await db.refresh(session)
    assert not own.active and foreign.active
    assert session.ended_at == cutoff
    assert await db.scalar(select(func.count()).select_from(Session)) == 1
    assert await db.get(SkillNode, skill.id) is not None
    assert not await skill_graph.all_nodes(db, learner_id=learner_id)
    catalogue = await areas.catalogue(db, learner_id)
    shown = [a["title"] for a in catalogue["areas"]]
    assert shown == [topic.title for topic in focus_topics.FOCUS]  # every technology is optional
    assert all(a["focus"] for a in catalogue["areas"])
    await preferences.set_pref(db, learner_id, "modules.qdrant", True)
    again = (await areas.catalogue(db, learner_id))["areas"]
    assert [a["title"] for a in again] == [*shown, "Qdrant"] and again[-1]["focus"] is False
    assert await db.scalar(select(func.count()).select_from(KnowledgeArea)) == 13


async def _listed(db, learner_id: str) -> dict[str, dict]:
    return {a["slug"]: a for a in (await areas.catalogue(db, learner_id))["areas"]}


async def test_reset_lists_an_area_only_while_it_has_current_material(db, learner):
    learner_id = learner.id
    ids = {}
    for slug in ("agents", "ml", "prompts"):
        area = KnowledgeArea(slug=slug, title=slug, terms_json=[slug], created_at=BEFORE)
        db.add(area)
        await db.flush()
        ids[slug] = area.id
    db.add_all(
        [
            SkillNode(
                slug="old-ml", title="Old", domain="ai", area_id=ids["ml"], created_at=BEFORE
            ),
            CurriculumDraft(
                learner_id=learner_id, title="Old", area_id=ids["agents"], created_at=BEFORE
            ),
        ]
    )
    await db.commit()
    await focus_reset.apply(db, learner_id)
    fixed = set(await _listed(db, learner_id))
    assert fixed == set(
        focus_topics.FOCUS_SLUGS
    )  # retired lessons, retired drafts and empty areas stay hidden

    # A new lesson brings an older area back, without its retired draft.
    db.add(SkillNode(slug="new-agent", title="New", domain="ai", area_id=ids["agents"]))
    await db.commit()
    listed = await _listed(db, learner_id)
    assert set(listed) == fixed | {"agents"}
    assert listed["agents"]["active_lessons"] == 1 and listed["agents"]["draft_ids"] == []

    # Someone else's draft or private lesson does not.
    other = LearnerProfile(display_name="Other")
    db.add(other)
    await db.flush()
    db.add_all(
        [
            CurriculumDraft(learner_id=other.id, title="Theirs", area_id=ids["ml"]),
            SkillNode(
                slug="theirs",
                title="Theirs",
                domain="ai",
                area_id=ids["prompts"],
                owner_learner_id=other.id,
            ),
        ]
    )
    await db.commit()
    assert set(await _listed(db, learner_id)) == fixed | {"agents"}


async def test_knowledge_engineering_is_listed_from_draft_to_active_lesson(db, learner):
    await focus_reset.apply(db, learner.id)
    draft = await draft_seed(db, learner.id, KE_SEED)
    area = (await _listed(db, learner.id))["knowledge-engineering"]
    assert area["draft_ids"] == area["lesson_draft_ids"] == [draft.id]
    assert area["active_lessons"] == 0
    await curriculum.publish_draft(db, learner.id, draft.id, expected_version=draft.version)
    area = (await _listed(db, learner.id))["knowledge-engineering"]
    assert area["active_lessons"] == 1 and area["draft_ids"] == []  # nothing left to review


async def test_focus_topics_keep_the_learners_own_wording(db, learner):
    await areas.seed(db)  # an older default row with the generic description
    await focus_reset.apply(db, learner.id)
    area = (await _listed(db, learner.id))["knowledge-engineering"]
    assert area["description"].startswith("Describe knowledge")
    row = await areas.get(db, area["id"])
    row.title, row.description = "My graphs", "My words"
    await db.commit()
    edited = (await _listed(db, learner.id))["knowledge-engineering"]
    assert (edited["title"], edited["description"]) == ("My graphs", "My words")


async def test_discarded_draft_leaves_the_topic_without_a_lesson(db, learner):
    await focus_reset.apply(db, learner.id)
    draft = await draft_seed(db, learner.id, KE_SEED)
    await curriculum.reject_draft(db, learner.id, draft.id)
    area = (await _listed(db, learner.id))["knowledge-engineering"]
    assert area["draft_ids"] == [] and area["active_lessons"] == 0


async def test_an_area_is_not_kept_by_a_draft_that_was_already_published(db, learner):
    area = KnowledgeArea(slug="agents", title="Agents", terms_json=["agent"], created_at=BEFORE)
    db.add(area)
    await db.commit()
    await focus_reset.apply(db, learner.id)
    db.add(
        CurriculumDraft(learner_id=learner.id, title="Moved", area_id=area.id, status="published")
    )
    await db.commit()
    assert "agents" not in await _listed(db, learner.id)


async def test_adding_focus_areas_leaves_the_commit_to_the_caller(db, learner):
    await focus_reset.apply(db, learner.id)
    assert await focus_topics.ensure_areas(db) is True
    await db.rollback()  # a commit inside would release the lock that keeps a save idempotent
    slugs = set(await db.scalars(select(KnowledgeArea.slug)))
    assert not slugs & set(focus_topics.FOCUS_SLUGS)


async def test_renewing_the_boundary_retires_newer_lessons_and_deletes_nothing(db, learner):
    learner_id = learner.id
    await focus_reset.apply(db, learner_id)
    draft = await draft_seed(db, learner_id, KE_SEED)
    await curriculum.publish_draft(db, learner_id, draft.id, expected_version=draft.version)
    idle = await focus_reset.plan(db, learner_id)  # applying without `renew` would change nothing
    assert idle["lessons_to_retire"] == idle["drafts_to_retire"] == []
    planned = await focus_reset.plan(db, learner_id, renew=True)
    assert len(planned["lessons_to_retire"]) == len(planned["drafts_to_retire"]) == 1
    node = (await skill_graph.all_nodes(db, learner_id=learner_id))[0]
    item = ReviewItem(learner_id=learner_id, skill_id=node.id, item_type="recall", prompt_json={})
    db.add(item)
    await db.commit()
    node_id = node.id

    first = await focus_reset.apply(db, learner_id)  # without renewing, nothing moves
    assert await skill_graph.all_nodes(db, learner_id=learner_id)
    assert await focus_reset.apply(db, learner_id, renew=True) > first
    await db.refresh(item)
    assert not item.active
    assert not await skill_graph.all_nodes(db, learner_id=learner_id)
    assert not await curriculum.list_drafts(db, learner_id)
    assert await db.get(SkillNode, node_id) is not None
    assert await db.get(CurriculumDraft, draft.id) is not None

    new = await draft_seed(db, learner_id, KE_SEED.parent / "audhs-tutor")
    await curriculum.publish_draft(db, learner_id, new.id, expected_version=new.version)
    shown = await skill_graph.all_nodes(db, learner_id=learner_id)
    assert {n.slug for n in shown} == {
        "app-ai-writes",
        "app-ask-tutor",
        "app-find-passage",
        "app-text-orders",
        "app-which-model",
        "app-lesson-made",
        "app-know-remember",
    }


async def test_a_delayed_renewal_never_moves_the_boundary_back(db, learner, monkeypatch):
    """Two runs read the same old boundary and the one with the later time has saved first."""
    learner_id = learner.id
    old = await focus_reset.apply(db, learner_id)
    later = "2099-01-01T00:00:00.000+00:00"
    await db.execute(
        update(LearnerPreference)
        .where(LearnerPreference.key == focus_reset.REFERENCE_BEFORE)
        .values(value_json=later)
    )
    await db.commit()
    real, reads = focus_reset.reference_before, iter([old])

    async def stale_once(session, owner):
        return next(reads, None) or await real(session, owner)

    monkeypatch.setattr(focus_reset, "reference_before", stale_once)
    assert await focus_reset.apply(db, learner_id, renew=True) == later
    assert await real(db, learner_id) == later
