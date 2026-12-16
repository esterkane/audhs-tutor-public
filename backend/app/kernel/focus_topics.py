"""The learner's current focus topics after a focus reset, in display order (owner decision, 2026-12-14).

Each topic is an ordinary knowledge area. Technologies that used to be fixed topics are optional
modules (`kernel/modules.py`).
"""

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import KnowledgeArea


@dataclass(frozen=True)
class FocusTopic:
    slug: str  # KnowledgeArea.slug and KnowledgeMaterialInput.focus_topic
    title: str
    description: str
    terms: tuple[str, ...]


FOCUS = (
    FocusTopic(
        "audhs-tutor",
        "How this app works",
        "Learn AI, learning science and software with this app as the example.",
        ("audhs-tutor", "how this app works", "learning kernel"),
    ),
    FocusTopic(
        "ai",
        "Artificial intelligence",
        "How AI systems work, what they can and cannot do, and how to build and check them.",
        ("artificial intelligence", "language model", "llm", "machine learning"),
    ),
    FocusTopic(
        "knowledge-engineering",
        "Knowledge representation and engineering",
        "Describe knowledge so that people and machines can query it, check it and reason with it.",
        ("knowledge graph", "ontology", "ontologies", "taxonomy", "rdf", "sparql", "shacl", "owl"),
    ),
    FocusTopic(
        "cyborg-psychology",
        "Cyborg psychology",
        "How working with AI changes thinking, memory, motivation and beliefs, and how to keep "
        "your own judgement.",
        ("cyborg psychology", "human-ai interaction", "cognitive offloading"),
    ),
    FocusTopic(
        "ethics",
        "Ethics and moral judgement",
        "Reason about what is right, fair and responsible, above all when AI is involved.",
        ("ethics", "moral philosophy", "moral judgement", "ai ethics"),
    ),
    FocusTopic(
        "human-flourishing",
        "Human flourishing",
        "What it means for a life to go well, how it is measured, and what supports it.",
        ("human flourishing", "wellbeing", "well-being"),
    ),
    FocusTopic(
        "universal-artist",
        "Universal artist",
        "Connect art, science and making: one question, studied and expressed in several ways.",
        ("polymath", "polymathy", "art and science"),
    ),
)
FOCUS_SLUGS = tuple(topic.slug for topic in FOCUS)


def area_slug(topic: str) -> str:
    """Area behind an authoring topic; optional technologies keep their original prefix."""
    return topic if topic in FOCUS_SLUGS else "focus-" + topic


async def ensure_areas(db: AsyncSession) -> bool:
    """Add missing focus areas; True when any were added. Never changes wording the learner edited.

    The caller commits: authoring calls this while holding the lock that makes a save idempotent.
    """
    existing = set(
        await db.scalars(select(KnowledgeArea.slug).where(KnowledgeArea.slug.in_(FOCUS_SLUGS)))
    )
    missing = [topic for topic in FOCUS if topic.slug not in existing]
    for topic in missing:
        await db.execute(
            insert(KnowledgeArea)
            .values(
                slug=topic.slug,
                title=topic.title,
                terms_json=list(topic.terms),
                description=topic.description,
            )
            .on_conflict_do_nothing(index_elements=["slug"])
        )
    return bool(missing)
