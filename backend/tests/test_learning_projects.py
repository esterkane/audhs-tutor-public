"""Project evidence is saved safely and never confers mastery by itself."""

import pytest
from sqlalchemy import func, select

from app.api.projects import ProjectUpdate, output, save
from app.core.errors import AppError
from app.db.models import CompetencyEvidence, LearnerProfile, LearningProject
from app.kernel import preferences
from app.kernel.projects import ensure_projects


def body(version=1, **changes):
    values = dict(
        expected_version=version,
        notes="My experiment",
        evidence="",
        reflection="",
        status="working",
    )
    values.update(changes)
    return ProjectUpdate(**values)


@pytest.fixture
async def postgresql_on(db, learner):
    """Every project belongs to an optional module; switch one on."""
    await preferences.set_pref(db, learner.id, "modules.postgresql", True)


async def test_bootstrap_is_idempotent_and_owner_scoped(db, learner, postgresql_on):
    first = await ensure_projects(db, learner.id)
    second = await ensure_projects(db, learner.id)
    assert len(first) == 1
    assert {x.id for x in first} == {x.id for x in second}
    other = LearnerProfile(display_name="Other learner")
    db.add(other)
    await db.commit()
    assert await ensure_projects(db, other.id) == []  # their modules are still off
    await preferences.set_pref(db, other.id, "modules.postgresql", True)
    own = await ensure_projects(db, other.id)
    assert len(own) == 1
    assert not {x.id for x in first} & {x.id for x in own}


async def test_save_retry_and_stale_update_preserve_writing(db, learner, postgresql_on):
    project = (await ensure_projects(db, learner.id))[0]
    project_id = project.id
    request = body()
    saved = await save(project_id, request, db, learner)
    assert saved.version == 2
    assert saved.notes == "My experiment"
    retry = await save(project_id, request, db, learner)
    assert retry.version == 2
    await db.refresh(learner)  # A new HTTP request resolves its learner afresh.
    with pytest.raises(AppError):
        await save(project_id, body(version=1, status="planned"), db, learner)
    await db.rollback()
    latest = await db.get(LearningProject, project_id)
    assert latest.notes == "My experiment"
    assert latest.version == 2


async def test_submission_requires_evidence_and_never_awards_mastery(db, learner, postgresql_on):
    project = (await ensure_projects(db, learner.id))[0]
    project_id = project.id
    with pytest.raises(AppError):
        await save(
            project_id,
            ProjectUpdate(
                expected_version=1, notes="", evidence=" ", reflection="", status="submitted"
            ),
            db,
            learner,
        )
    saved = await save(
        project_id,
        ProjectUpdate(
            expected_version=1,
            notes="",
            evidence="Measured query plan",
            reflection="Explain the observed change",
            status="submitted",
        ),
        db,
        learner,
    )
    assert saved.status == "submitted"
    assert await db.scalar(select(func.count()).select_from(CompetencyEvidence)) == 0


async def test_other_owner_cannot_read_or_overwrite_project(db, learner, postgresql_on):
    project = (await ensure_projects(db, learner.id))[0]
    project_id = project.id
    other = LearnerProfile(display_name="Other learner")
    db.add(other)
    await db.commit()
    with pytest.raises(AppError):
        await save(project_id, body(), db, other)
    await db.rollback()
    latest = await db.get(LearningProject, project_id)
    assert latest.version == 1 and latest.notes == ""


async def test_existing_supabase_project_reads_current_lab_prompts_without_rewriting_work(
    db, learner
):
    await preferences.set_pref(db, learner.id, "modules.supabase", True)
    project = (await ensure_projects(db, learner.id))[0]
    project.brief_json = {**project.brief_json, "test": ["Show a denied cross-user read."]}
    project.notes = "My original observations"
    await db.commit()
    version = project.version
    current = output(project)
    assert "empty result from a permission error" in " ".join(current.brief["test"])
    assert current.notes == project.notes and current.version == version
    assert project.brief_json["test"] == ["Show a denied cross-user read."]


async def test_optional_module_hides_its_project_without_losing_writing(db, learner):
    learner_id = learner.id
    slug = "elasticsearch-relevance"
    off = {"supabase-postgres-support", slug}
    assert not off & {row.slug for row in await ensure_projects(db, learner_id)}
    await preferences.set_pref(db, learner_id, "modules.elasticsearch", True)
    project = next(row for row in await ensure_projects(db, learner_id) if row.slug == slug)
    project_id = project.id
    await save(project_id, body(), db, learner)
    await preferences.set_pref(db, learner_id, "modules.elasticsearch", False)
    assert slug not in {row.slug for row in await ensure_projects(db, learner_id)}
    await preferences.set_pref(db, learner_id, "modules.elasticsearch", True)
    restored = next(row for row in await ensure_projects(db, learner_id) if row.slug == slug)
    assert (restored.id, restored.notes) == (project_id, "My experiment")


async def test_every_module_matches_a_project_a_topic_and_a_preference():
    from app.kernel.focus_reset import TOPIC_SLUGS
    from app.kernel.modules import MODULES
    from app.kernel.preferences import PREFERENCES
    from app.kernel.projects import BRIEFS

    slugs = {brief["slug"] for brief in BRIEFS}
    for module in MODULES:
        assert set(module.project_slugs) <= slugs and module.topic in TOPIC_SLUGS
        assert PREFERENCES[module.preference].default is False
