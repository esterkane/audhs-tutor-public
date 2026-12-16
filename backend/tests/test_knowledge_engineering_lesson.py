"""First knowledge-engineering lesson: inactive draft → activation → reconstruction, practice and
checks that wait. Synthetic grading: this verifies the loop, not model quality or learning."""

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import pytest
import yaml
from sqlalchemy import func, select

from app.db import models
from app.kernel import competency, curriculum, delayed_checks, exercises, memory, skill_graph
from app.kernel.learner import get_or_create_owner
from app.kernel.seed import draft_seed, load_seed
from app.models_ai import registry
from app.orchestrator.grader import Grader

ROOT = Path(__file__).resolve().parents[2]
SEED = ROOT / "seeds" / "knowledge-engineering"
SLUG = "kr-triples-inference"


async def _count(db, table) -> int:
    return int(await db.scalar(select(func.count()).select_from(table)) or 0)


async def _activated(db, learner_id: str) -> models.SkillNode:
    draft = await draft_seed(db, learner_id, SEED)
    await curriculum.publish_draft(db, learner_id, draft.id, expected_version=draft.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    return node


async def test_seed_is_offered_as_an_inactive_cited_draft(db, learner) -> None:
    draft = await draft_seed(db, learner.id, SEED)
    assert draft.status == "draft" and draft.origin == "authored" and draft.area_id
    assert [p for p in draft.validation_json if p["level"] == "error"] == []
    for table in (models.SkillNode, models.Assessment, models.LearningObject):
        assert await _count(db, table) == 0  # nothing is active before the learner decides
    sources = draft.payload_json["learning_objects"][0]["sources"]
    assert len(sources) >= 5
    passage = await curriculum.passage(db, sources[0])
    assert passage is not None and "triple" in passage.text.lower()
    # unchanged content is offered once, also after it was discarded
    assert (await draft_seed(db, learner.id, SEED)).id == draft.id
    await curriculum.reject_draft(db, learner.id, draft.id)
    assert (await draft_seed(db, learner.id, SEED)).status == "rejected"
    assert await _count(db, models.CurriculumDraft) == 1


async def test_lesson_never_reveals_a_delayed_question(db, learner) -> None:
    data = yaml.safe_load((SEED / "skills.yaml").read_text(encoding="utf-8"))
    lesson = json.dumps(data["learning_objects"]) + "".join(
        p.read_text(encoding="utf-8") for p in (SEED / "sources").glob("*.md")
    )
    delayed = [a for a in data["assessments"] if delayed_checks.FIELD in a["item"]]
    assert {a["kind"] for a in delayed} == {"explain_back", "transfer"}
    for a in delayed:
        assert a["item"]["prompt"] not in lesson
    assert "PostgresServer" not in lesson and "runsOn" not in lesson


async def test_full_loop_from_activation_to_delayed_transfer(client, db, fake_local) -> None:
    await registry.seed_defaults(db, installed_ollama_tags={"llama3.1:8b"})
    owner = await get_or_create_owner(db)
    node = await _activated(db, owner.id)
    session = (await client.post("/api/sessions", json={"mode": "steady", "energy": 3})).json()
    grader = Grader(db, None)  # type: ignore[arg-type]  # selection never reaches a model

    async def submit(view: dict, answer: str) -> dict:
        r = await client.post(
            "/api/assess/attempt",
            json={
                "session_id": session["id"],
                "assessment_id": view["id"],
                "content_version": view["content_version"],
                "answer": answer,
            },
            headers={"Idempotency-Key": str(uuid4())},
        )
        assert r.status_code == 200, r.text
        return r.json()

    async def rubric_reply(assessment_id: str) -> None:
        a = await db.get(models.Assessment, assessment_id)
        rubric = await db.get(models.AssessmentRubric, a.rubric_id)
        fake_local.structured = {
            "criterion_results": [
                {"criterion": c["criterion"], "passed": True, "evidence": "synthetic"}
                for c in rubric.criteria_json
            ],
            "confidence": 0.95,
            "feedback": "Synthetic feedback.",
            "next_step": "Synthetic next step.",
        }

    kinds, seen = [], set()
    for _ in range(6):
        view = (
            await client.get(
                "/api/assess/next", params={"session_id": session["id"], "skill_id": node.id}
            )
        ).json()["item"]
        a = await db.get(models.Assessment, view["id"])
        assert delayed_checks.delay_days(a.item_json) == 0
        assert view["id"] not in seen
        seen.add(view["id"])
        kinds.append(view["kind"])
        if view["kind"] == "mcq":
            out = await submit(view, str(a.item_json["answer"]))
            assert out["score"] == 1.0
        elif view["kind"] == "cloze":
            out = await submit(view, a.item_json["answers"][0])
            assert out["score"] == 1.0
        else:
            await rubric_reply(view["id"])
            out = await submit(view, "Type links to a class, subClassOf links upwards.")
            assert out["outcome"] == "provisional_feedback" and "score" not in out
    assert sorted(kinds) == ["cloze", "explain_back", "explain_back", "mcq", "mcq", "mcq"]

    # same sitting: an earlier question may repeat, a delayed one is never offered
    now = datetime.now(UTC)
    repeat = await grader.next_item(owner.id, node.id, now=now)
    assert repeat is not None and repeat.id in seen
    almost = await grader.next_item(owner.id, node.id, now=now + timedelta(days=1, hours=23))
    assert almost is not None and almost.id in seen

    # two days later: reconstruction from memory first, then transfer
    later = now + timedelta(days=2, minutes=1)
    order = []
    for _ in range(2):
        item = await grader.next_item(owner.id, node.id, now=later)
        assert item is not None and item.id not in seen
        seen.add(item.id)
        order.append(item.kind)
        view = (
            await client.get(f"/api/assess/items/{item.id}", params={"session_id": session["id"]})
        ).json()
        await rubric_reply(item.id)
        out = await submit(view, "db7 is a Server by two subclass steps; validate with SHACL.")
        assert out["outcome"] == "provisional_feedback"
    assert order == ["explain_back", "transfer"]

    # only the deterministic answers became evidence and review cards
    evidence = (await db.scalars(select(models.CompetencyEvidence))).all()
    assert [e.dimension for e in evidence] == ["recall"] * 4
    assert await _count(db, models.ReviewItem) == 4
    due = await memory.due_items(db, owner.id, now=now + timedelta(days=60))
    assert len(due) == 4


async def test_exercise_completes_the_skill_and_returns_after_two_days(client, db) -> None:
    owner = await get_or_create_owner(db)
    node = await _activated(db, owner.id)
    ex = (await client.get(f"/api/exercises/for-skill/{node.id}")).json()
    assert ex["exercise_id"] == "kr-triple-query" and ex["packages"] == []
    assert "Pyodide release is served" in ex["policy"]["runtime_download"]
    assert ex["sources"], "the exercise cites the lesson notes"
    session = (await client.post("/api/sessions", json={"mode": "steady", "energy": 3})).json()
    r = await client.post(
        "/api/assess/attempt",
        json={
            "session_id": session["id"],
            "assessment_id": ex["assessment_id"],
            "content_version": ex["content_version"],
            "answer": json.dumps(
                {
                    "code": "def match(graph, pattern): ...",
                    "results": [{"name": c["name"], "passed": True} for c in ex["checks"]],
                }
            ),
        },
    )
    assert r.status_code == 200 and r.json()["dimension"] == "application"
    card = (await db.scalars(select(models.MemoryState))).one()
    assert datetime.fromisoformat(card.due) >= datetime.now(UTC) + timedelta(days=1, hours=23)
    # the requirements are reachable with the evidence this app actually records
    assert competency.required_dimensions(node) == ["recall", "application"]
    for dimension in ("recall", "recall", "application"):
        await competency.record_evidence(
            db, owner.id, node.id, dimension, 1.0, grader_level="deterministic"
        )
    await competency.refresh(db, owner.id, node.id)
    assert await competency.mastery(db, owner.id, node.id) >= skill_graph.MASTERY_DONE


def _run(code: str, check: exercises.Check) -> None:
    ns: dict = {}
    exec(code, ns)  # project-authored code in a test, never learner code
    exec(check.code, ns)


def test_exercise_checks_accept_the_solution_and_catch_the_usual_mistakes() -> None:
    ex = exercises.CATALOGUE["kr-triple-query"]
    checks = {c.name: c for c in ex.checks}
    assert [c.criterion for c in ex.checks] == ex.success_criteria
    for check in ex.checks:
        _run(ex.solution, check)
        with pytest.raises(Exception):  # noqa: B017 - the untouched starter must fail every check
            _run(ex.starter_code, check)
    match = ex.solution.split("def instances_of")[0]
    stated_only = match + (
        "def instances_of(graph, cls):\n    return {s for s, _, _ in match(graph, (None, 'type', cls))}\n"
    )
    one_step = match + (
        "def instances_of(graph, cls):\n"
        "    kinds = {cls} | {s for s, _, _ in match(graph, (None, 'subClassOf', cls))}\n"
        "    return {s for s, _, o in match(graph, (None, 'type', None)) if o in kinds}\n"
    )
    no_loop_guard = match + (
        "def instances_of(graph, cls):\n"
        "    out = {s for s, _, _ in match(graph, (None, 'type', cls))}\n"
        "    for child, _, _ in match(graph, (None, 'subClassOf', cls)):\n"
        "        out |= instances_of(graph, child)\n"
        "    return out\n"
    )
    two_steps = match + (
        "def instances_of(graph, cls):\n"
        "    kinds = {cls}\n"
        "    for _ in range(2):\n"
        "        kinds |= {s for s, _, o in match(graph, (None, 'subClassOf', None)) if o in kinds}\n"
        "    return {s for s, _, o in match(graph, (None, 'type', None)) if o in kinds}\n"
    )
    four_steps = two_steps.replace("range(2)", "range(4)")
    for wrong in (stated_only, one_step, two_steps, four_steps):
        with pytest.raises(AssertionError):
            _run(wrong, checks["subclass_steps"])
    _run(no_loop_guard, checks["subclass_steps"])
    # Guarding only against a return to cls misses a loop further down.
    guards_only_cls = match + (
        "def instances_of(graph, cls, root=None):\n"
        "    root = root or cls\n"
        "    out = {s for s, _, _ in match(graph, (None, 'type', cls))}\n"
        "    for child, _, _ in match(graph, (None, 'subClassOf', cls)):\n"
        "        if child != root:\n"
        "            out |= instances_of(graph, child, root)\n"
        "    return out\n"
    )
    for looping in (no_loop_guard, guards_only_cls):
        with pytest.raises(RecursionError):
            _run(looping, checks["loop_safe"])


def _item(**item) -> models.Assessment:
    return models.Assessment(id=str(uuid4()), skill_id="s", kind="transfer", item_json=item)


def test_delay_rule_waits_for_the_whole_first_round_and_never_locks() -> None:
    now = datetime(2026, 12, 13, 12, tzinfo=UTC)
    a, b, held = _item(prompt="a"), _item(prompt="b"), _item(prompt="c", available_after_days=2)
    every = [a, b, held]

    def ago(**delta: float) -> str:
        return (now - timedelta(**delta)).isoformat()

    def offer(items, *answers):
        return delayed_checks.offered(delayed_checks.Practice(items, every, answers), now=now)

    assert offer([a, b]) == [a, b]  # opt-in: ordinary items are untouched
    assert offer(every) == [a, b]
    # one old answer is not enough: the rest of the lesson may have been read minutes ago
    assert offer(every, (a.id, ago(days=9))) == [a, b]
    assert offer(every, (a.id, ago(days=9)), (b.id, ago(hours=1))) == [a, b]
    # repeating a question does not push the delayed one back
    done = ((a.id, ago(days=9)), (b.id, ago(days=2)))
    assert offer(every, *done, (a.id, ago(hours=1))) == every
    # an excluded question is no longer required, but its answer still counts
    assert offer([a, held], (a.id, ago(days=9)), (b.id, ago(hours=1))) == [a]
    assert offer([a, held], (a.id, ago(days=9))) == [a, held]
    # extras (exercise, corrections) are not required, and answering one does not close it again
    extra = delayed_checks.Practice(
        [a, b, held], every, [(a.id, ago(days=3)), (b.id, ago(hours=1))], frozenset({b.id})
    )
    assert delayed_checks.offered(extra, now=now) == every
    # with every immediate question excluded the skill still has something to offer, and keeps it
    assert offer([held]) == [held]
    assert offer([held], (held.id, ago(hours=1))) == [held]
    for bad in (0, -1, 31, True, "2", 1.5, None):
        assert not delayed_checks.valid_delay(bad)
        assert delayed_checks.delay_days({delayed_checks.FIELD: bad}) == 0


def test_later_status_says_what_is_left_when_it_opens_and_when_it_is_done() -> None:
    now = datetime(2026, 12, 13, 12, tzinfo=UTC)
    a, b = _item(prompt="a"), _item(prompt="b")
    two, five = _item(prompt="c", available_after_days=2), _item(prompt="d", available_after_days=5)
    skill = models.SkillNode(id="s", title="Lesson")
    every = [a, b, two, five]

    def status(*answers, items=every):
        rows = [(i.id, at.isoformat()) for i, at in answers]
        return delayed_checks.later(skill, delayed_checks.Practice(items, every, rows), now=now)

    def brief(*answers, **kw):
        out = status(*answers, **kw)
        return out and (out.ready, out.waiting, out.unanswered, out.opens_at)

    day = timedelta(days=1)
    assert brief() == (0, 2, 2, None)
    assert brief((a, now - 9 * day)) == (0, 2, 1, None)
    early = ((a, now - 9 * day), (b, now - day))
    assert brief(*early) == (0, 2, 0, (now + day).isoformat())
    done = ((a, now - 9 * day), (b, now - 2 * day))
    assert brief(*done) == (1, 1, 0, (now + 3 * day).isoformat())
    assert brief(*done, (two, now)) == (0, 1, 0, (now + 3 * day).isoformat())
    assert brief(*done, (two, now), (five, now)) is None
    assert brief(items=[a, b]) is None  # ordinary lessons say nothing
    assert brief(items=[two, five]) is None  # nothing to wait for: offered as ordinary questions


async def test_ready_questions_are_announced_until_answered_or_excluded(client, db) -> None:
    owner = await get_or_create_owner(db)
    node = await _activated(db, owner.id)

    async def ready() -> list[dict]:
        r = await client.get("/api/assess/later")
        assert r.status_code == 200
        return r.json()["lessons"]

    async def lesson() -> dict:
        r = await client.get("/api/assess/later", params={"skill_id": node.id})
        return r.json()["lessons"][0]

    assert await ready() == []
    assert (await lesson())["unanswered"] == 6
    rows = (
        await db.scalars(select(models.Assessment).where(models.Assessment.skill_id == node.id))
    ).all()
    held = [a for a in rows if delayed_checks.delay_days(a.item_json)]
    for a in rows:
        if a not in held:
            db.add(
                models.AssessmentAttempt(
                    learner_id=owner.id,
                    assessment_id=a.id,
                    answer="synthetic",
                    ts=(datetime.now(UTC) - timedelta(days=3)).isoformat(),
                )
            )
    await db.commit()
    before = await _count(db, models.LearningEvent)
    (found,) = await ready()
    assert (found["skill_id"], found["ready"], found["waiting"]) == (node.id, 2, 0)
    assert found == await lesson()
    assert "prompt" not in json.dumps(found)  # announcing never shows the question
    assert await _count(db, models.LearningEvent) == before  # reading records nothing

    # opening the lesson creates the optional exercise and its check question: still open, and first
    assert (await client.get(f"/api/exercises/for-skill/{node.id}")).status_code == 200
    assert (await ready())[0]["ready"] == 2
    item = await Grader(db, None).next_item(owner.id, node.id)  # type: ignore[arg-type]
    assert item is not None and item.id == next(a.id for a in held if a.kind == "explain_back")

    db.add(
        models.AssessmentAttempt(learner_id=owner.id, assessment_id=held[0].id, answer="synthetic")
    )
    db.add(
        models.QuestionState(
            learner_id=owner.id,
            assessment_id=held[1].id,
            state="suspended",
            revision=1,
            reason="synthetic",
            updated_at=datetime.now(UTC).isoformat(),
        )
    )
    await db.commit()
    assert await ready() == []
    assert (await client.get("/api/assess/later", params={"skill_id": "nope"})).status_code == 404


async def test_excluding_an_answered_question_does_not_open_delayed_ones(db, learner) -> None:
    node = await _activated(db, learner.id)
    rows = (
        await db.scalars(select(models.Assessment).where(models.Assessment.skill_id == node.id))
    ).all()
    immediate = [a for a in rows if delayed_checks.delay_days(a.item_json) == 0]
    now = datetime.now(UTC)
    for n, a in enumerate(immediate):  # all long ago, except the last one an hour ago
        at = now - (timedelta(hours=1) if n == len(immediate) - 1 else timedelta(days=9))
        db.add(
            models.AssessmentAttempt(
                learner_id=learner.id,
                assessment_id=a.id,
                answer="synthetic",
                ts=at.isoformat(),
            )
        )
    db.add(
        models.QuestionState(
            learner_id=learner.id,
            assessment_id=immediate[-1].id,
            state="suspended",
            revision=1,
            reason="synthetic",
            updated_at=now.isoformat(),
        )
    )
    await db.flush()
    grader = Grader(db, None)  # type: ignore[arg-type]  # selection never reaches a model
    early = await grader.next_item(learner.id, node.id, now=now)
    assert early is not None and delayed_checks.delay_days(early.item_json) == 0
    later = await grader.next_item(learner.id, node.id, now=now + timedelta(days=2))
    assert later is not None and delayed_checks.delay_days(later.item_json) == 2


async def test_draft_validation_reports_unusable_delays(db, learner) -> None:
    payload = (await draft_seed(db, learner.id, SEED)).payload_json
    bad = json.loads(json.dumps(payload))
    bad["assessments"][-1]["item"]["available_after_days"] = "soon"
    errors = [p.message for p in await curriculum.validate_payload(db, bad) if p.level == "error"]
    assert errors == ["available_after_days must be a whole number from 1 to 30"]
    only_delayed = json.loads(json.dumps(payload))
    for a in only_delayed["assessments"]:
        a["item"]["available_after_days"] = 2
    errors = [
        p.message for p in await curriculum.validate_payload(db, only_delayed) if p.level == "error"
    ]
    assert errors == ["every question is delayed; add one that can be asked first"]


async def test_seed_also_loads_directly_for_a_sandbox(db) -> None:
    first = await load_seed(db, SEED)
    again = await load_seed(db, SEED)
    assert first.skills == again.skills == 1 and first.assessments == 8
    assert await _count(db, models.Assessment) == 8


async def test_activated_lesson_shows_its_reviewed_notes_not_a_generated_text(client, db) -> None:
    owner = await get_or_create_owner(db)
    draft = await draft_seed(db, owner.id, SEED)
    await curriculum.publish_draft(db, owner.id, draft.id, expected_version=draft.version)
    node = await skill_graph.get_node_by_slug(db, SLUG)
    assert node is not None
    reading = (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json()
    titles = [s["title"] for s in reading["sections"]]
    assert titles[:2] == ["A statement is a triple", "Types and subclasses add meaning"]
    assert len(titles) == len(set(titles)) < len(reading["sources"])  # split passages are rejoined
    assert all("›" not in s["text"] and "{skill:" not in s["text"] for s in reading["sections"])
    assert reading["examples"] and reading["exercises"] and reading["draft_id"] == draft.id

    # a passage that is gone never leaves a lesson with a silent hole
    chunk = await db.get(models.Chunk, reading["sources"][1])
    assert chunk is not None
    chunk.text = " "
    await db.commit()
    assert (await client.get(f"/api/knowledge-material/skills/{node.id}/reading")).json() is None


async def test_cited_passages_of_other_drafts_are_not_presented_as_the_lesson(db, learner) -> None:
    draft = await draft_seed(db, learner.id, SEED)
    sources = draft.payload_json["learning_objects"][0]["sources"]
    assert await curriculum.prepared_lesson(db, learner.id, SLUG, sources) is None  # not active
    await curriculum.publish_draft(db, learner.id, draft.id, expected_version=draft.version)
    assert await curriculum.prepared_lesson(db, learner.id, SLUG, sources) is not None
    assert await curriculum.prepared_lesson(db, learner.id, SLUG, sources[:1]) is None
    payload = {k: v for k, v in draft.payload_json.items() if k != "authoring_provenance"}
    draft.payload_json = payload
    await db.commit()
    assert await curriculum.prepared_lesson(db, learner.id, SLUG, sources) is None


async def test_lesson_progress_counts_each_ordinary_question_once(client, db, fake_local) -> None:
    owner = await get_or_create_owner(db)
    node = await _activated(db, owner.id)

    async def progress() -> dict:
        r = await client.get("/api/assess/progress", params={"skill_id": node.id})
        assert r.status_code == 200, r.text
        return r.json()

    assert await progress() == {
        "answered": 0,
        "total": 6,
        "later_ready": 0,
    }  # two of the eight wait two days
    session = (await client.post("/api/sessions", json={"mode": "steady", "energy": 3})).json()
    params = {"session_id": session["id"], "skill_id": node.id}
    item = (await client.get("/api/assess/next", params=params)).json()["item"]
    for _ in range(2):  # repeating a question is not progress
        r = await client.post(
            "/api/assess/attempt",
            json={
                "session_id": session["id"],
                "assessment_id": item["id"],
                "content_version": item["content_version"],
                "answer": "0",
            },
            headers={"Idempotency-Key": str(uuid4())},
        )
        assert r.status_code == 200, r.text
        assert await progress() == {"answered": 1, "total": 6, "later_ready": 0}
    missing = await client.get("/api/assess/progress", params={"skill_id": "nope"})
    assert missing.status_code == 404
