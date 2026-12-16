"""Authored checks that wait until some time after the learner has worked through a skill once.

A question answered minutes after the lesson mostly shows that the lesson is still in mind. An
author can set `available_after_days` on an item (typically a transfer task or a second
reconstruction). The ordinary rotation leaves it out until every immediate question still in use has
been answered once and that many days have passed since the last of those *first* answers. Repeating
a question does not restart the wait, and an answer still counts after its question was excluded or
replaced. The optional code exercise, its check question and corrected replacements are extras: they
are neither required nor do they restart the wait, so a question announced as open stays open. This
only decides *when an item may be offered*: it writes nothing, and it does not touch FSRS,
competency or grading. Items without the field behave exactly as before.
"""

from datetime import datetime, timedelta
from typing import Any, NamedTuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import (
    Assessment,
    AssessmentAttempt,
    ProvisionalFeedback,
    QuestionReplacement,
    SkillNode,
)
from app.kernel import question_state, skill_graph
from app.schemas.later_questions import LaterQuestions, LessonProgress

FIELD = "available_after_days"
MAX_DAYS = 30


def valid_delay(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and 1 <= value <= MAX_DAYS


def delay_days(item: dict[str, Any]) -> int:
    """0 for ordinary items. An unusable stored value never hides a question."""
    value = item.get(FIELD)
    return int(value) if value is not None and valid_delay(value) else 0


class Practice(NamedTuple):
    """One skill's questions and the learner's answers on them."""

    items: list[Assessment]  # may be offered by the ordinary rotation
    known: list[Assessment]  # also excluded and replaced ones, and the code exercise
    answers: list[tuple[str, str]]  # (item id, ISO time), provisional feedback included
    extra: frozenset[str] = frozenset()  # the exercise's items and corrected replacements


async def practice(db: AsyncSession, learner_id: str, skill_id: str) -> Practice:
    on_skill = (Assessment.skill_id == skill_id, question_state.visible(learner_id))
    items = list(
        await db.scalars(
            select(Assessment).where(
                *on_skill, Assessment.kind != "code", question_state.eligible(learner_id)
            )
        )
    )
    known = list(await db.scalars(select(Assessment).where(*on_skill)))
    ids = [i.id for i in known]
    answers: list[tuple[str, str]] = []
    for table, at in (
        (AssessmentAttempt, AssessmentAttempt.ts),
        (ProvisionalFeedback, ProvisionalFeedback.created_at),
    ):
        rows = await db.execute(
            select(table.assessment_id, at).where(
                table.learner_id == learner_id, table.assessment_id.in_(ids)
            )
        )
        answers += [(item_id, ts) for item_id, ts in rows]
    corrected = await db.scalars(
        select(QuestionReplacement.replacement_id).where(
            QuestionReplacement.learner_id == learner_id,
            QuestionReplacement.replacement_id.in_(ids),
        )
    )
    extra = {i.id for i in known if "exercise_id" in i.item_json} | set(corrected)
    return Practice(items, known, answers, frozenset(extra))


def _first_round(p: Practice) -> tuple[list[Assessment], datetime | None]:
    """Required questions never answered, and the last first answer on a required question."""
    counted = {i.id for i in p.known if delay_days(i.item_json) == 0} - p.extra
    first: dict[str, datetime] = {}
    for item_id, ts in p.answers:
        if item_id in counted:
            at = datetime.fromisoformat(ts)
            first[item_id] = min(first.get(item_id, at), at)
    open_items = [i for i in p.items if i.id in counted and i.id not in first]
    return open_items, max(first.values(), default=None)


def offered(p: Practice, *, now: datetime) -> list[Assessment]:
    """The items that may be offered now; never empty when there are items."""
    immediate = [i for i in p.items if delay_days(i.item_json) == 0]
    if not immediate:  # the learner excluded the rest: do not lock the skill
        return p.items
    unanswered, start = _first_round(p)
    if unanswered or start is None:
        return immediate
    return [i for i in p.items if now >= start + timedelta(days=delay_days(i.item_json))]


def later(skill: SkillNode, p: Practice, *, now: datetime) -> LaterQuestions | None:
    """What to tell the learner about delayed questions not answered yet. None: nothing to say."""
    answered = {item_id for item_id, _ in p.answers}
    held = [i for i in p.items if delay_days(i.item_json) and i.id not in answered]
    if not held or all(delay_days(i.item_json) for i in p.items):
        return None  # with no immediate question left, `offered` treats these as ordinary ones
    unanswered, start = _first_round(p)
    out = LaterQuestions(
        skill_id=skill.id,
        title=skill.title,
        ready=0,
        waiting=len(held),
        unanswered=len(unanswered),
        wait_days=min(delay_days(i.item_json) for i in held),
    )
    if unanswered or start is None:
        return out
    opens = [start + timedelta(days=delay_days(i.item_json)) for i in held]
    waiting = [at for at in opens if at > now]
    out.ready = len(opens) - len(waiting)
    out.waiting = len(waiting)
    out.opens_at = min(waiting).isoformat() if waiting else None
    return out


async def progress(
    db: AsyncSession, learner_id: str, skill_id: str, *, now: datetime
) -> LessonProgress:
    """How many of a lesson's ordinary questions were answered at least once. Reads only."""
    node = await skill_graph.get_node(db, skill_id, learner_id=learner_id)
    p = await practice(db, learner_id, skill_id)
    held = later(node, p, now=now)
    counted = [i for i in p.items if delay_days(i.item_json) == 0 and i.id not in p.extra]
    answered = {item_id for item_id, _ in p.answers}
    return LessonProgress(
        answered=sum(i.id in answered for i in counted),
        total=len(counted),
        later_ready=held.ready if held else 0,
    )


async def for_skill(
    db: AsyncSession, learner_id: str, skill_id: str, *, now: datetime
) -> LaterQuestions | None:
    node = await skill_graph.get_node(db, skill_id, learner_id=learner_id)
    return later(node, await practice(db, learner_id, skill_id), now=now)


async def ready(db: AsyncSession, learner_id: str, *, now: datetime) -> list[LaterQuestions]:
    """Lessons the learner can open now that hold a ready question. Reads only."""
    skill_ids = await db.scalars(
        select(Assessment.skill_id)
        .where(
            Assessment.item_json[FIELD].as_integer() > 0,
            question_state.visible(learner_id),
            question_state.eligible(learner_id),
        )
        .distinct()
        .order_by(Assessment.skill_id)
    )
    out = []
    for skill_id in skill_ids.all():
        found = await for_skill(db, learner_id, skill_id, now=now)
        if found is None or not found.ready:
            continue
        node = await skill_graph.get_node(db, skill_id, learner_id=learner_id)
        if skill_graph.teachable(node) and await skill_graph.is_unlocked(db, learner_id, skill_id):
            out.append(found)
    return out
