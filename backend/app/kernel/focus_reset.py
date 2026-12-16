"""Explicit, idempotent active-map reset; historical rows and answers are preserved."""

from sqlalchemy import func, select, update
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import utcnow_iso
from app.db.models import (
    KnowledgeArea,
    LearnerPreference,
    ReviewItem,
    Session,
    SkillNode,
)
from app.kernel.learning_scope import FOCUS_TOPICS, REFERENCE_BEFORE, reference_before

TOPIC_SLUGS = ["elasticsearch", "vector-search", "supabase", "postgresql", "qdrant", "kubernetes"]


async def plan(db: AsyncSession, learner_id: str, *, renew: bool = False) -> dict[str, object]:
    """What `apply` with the same `renew` would do. With a boundary set and no `renew`: nothing."""
    from app.kernel import curriculum, skill_graph

    boundary = await reference_before(db, learner_id)
    changes = {
        "lessons_to_retire": [
            n.title for n in await skill_graph.all_nodes(db, learner_id=learner_id)
        ],
        "drafts_to_retire": [
            f"{d.title} ({d.status})" for d in await curriculum.list_drafts(db, learner_id)
        ],
        "active_sessions_to_end": await db.scalar(
            select(func.count())
            .select_from(Session)
            .where(Session.learner_id == learner_id, Session.ended_at.is_(None))
        ),
        "review_items_to_retire": await db.scalar(
            select(func.count())
            .select_from(ReviewItem)
            .where(ReviewItem.learner_id == learner_id, ReviewItem.active.is_(True))
        ),
    }
    if boundary is not None and not renew:
        changes = {key: [] if isinstance(value, list) else 0 for key, value in changes.items()}
    return {
        **changes,
        "reference_before": boundary,
        "historical_skills_retained": await db.scalar(select(func.count()).select_from(SkillNode)),
        "historical_sessions_retained": await db.scalar(
            select(func.count()).select_from(Session).where(Session.learner_id == learner_id)
        ),
        "topics": FOCUS_TOPICS,
        "purges_course_files": False,
    }


async def apply(db: AsyncSession, learner_id: str, *, renew: bool = False) -> str:
    """Set the boundary once; `renew` moves an existing one to now, so that everything created up
    to this moment becomes history as well. Nothing is deleted either way."""
    existing = await reference_before(db, learner_id)
    if existing is not None and not renew:
        return existing
    cutoff = utcnow_iso()
    if existing is not None and cutoff <= existing:
        raise ValueError("The clock is behind the current boundary; nothing was changed")
    if existing is not None:
        claimed = await db.scalar(
            update(LearnerPreference)
            .where(
                LearnerPreference.learner_id == learner_id,
                LearnerPreference.key == REFERENCE_BEFORE,
                # Two runs may have read the same boundary: only a step forward may be written.
                func.json_extract(LearnerPreference.value_json, "$") < cutoff,
            )
            .values(value_json=cutoff, origin="explicit")
            .returning(LearnerPreference.id)
        )
    else:
        claimed = await db.scalar(
            insert(LearnerPreference)
            .values(
                learner_id=learner_id, key=REFERENCE_BEFORE, value_json=cutoff, origin="explicit"
            )
            .on_conflict_do_nothing(index_elements=["learner_id", "key"])
            .returning(LearnerPreference.id)
        )
    if claimed is None:
        await db.rollback()
        existing = await reference_before(db, learner_id)
        assert existing is not None
        return existing
    for slug, title in zip(TOPIC_SLUGS, FOCUS_TOPICS, strict=True):
        await db.execute(
            insert(KnowledgeArea)
            .values(
                slug="focus-" + slug,
                title=title,
                terms_json=[title],
                description=(
                    "Create and explicitly accept your own knowledge material "
                    "from notes, research and optional uploads."
                ),
            )
            .on_conflict_do_nothing(index_elements=["slug"])
        )
    await db.execute(
        update(ReviewItem)
        .where(ReviewItem.learner_id == learner_id, ReviewItem.created_at <= cutoff)
        .values(active=False)
    )
    await db.execute(
        update(Session)
        .where(
            Session.learner_id == learner_id,
            Session.started_at <= cutoff,
            Session.ended_at.is_(None),
        )
        .values(ended_at=cutoff)
    )
    await db.commit()
    return cutoff
