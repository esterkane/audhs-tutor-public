"""Optional subject modules. Off by default; switching one off hides its material, never deletes it."""

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class SubjectModule:
    preference: str
    topic: str  # KnowledgeMaterialInput.focus_topic
    project_slugs: tuple[str, ...]


MODULES = (
    SubjectModule("modules.supabase", "supabase", ("supabase-postgres-support",)),
    SubjectModule("modules.elasticsearch", "elasticsearch", ("elasticsearch-relevance",)),
    SubjectModule("modules.vector_search", "vector-search", ("vector-search-evaluation",)),
    SubjectModule("modules.postgresql", "postgresql", ("postgresql-query-plan",)),
    SubjectModule("modules.qdrant", "qdrant", ("qdrant-filtered-search",)),
    SubjectModule("modules.kubernetes", "kubernetes", ("kubernetes-recovery",)),
)


def _off(values: dict[str, Any]) -> list[SubjectModule]:
    return [module for module in MODULES if values.get(module.preference) is not True]


def hidden_projects(values: dict[str, Any]) -> set[str]:
    return {slug for module in _off(values) for slug in module.project_slugs}


def hidden_topics(values: dict[str, Any]) -> set[str]:
    return {module.topic for module in _off(values)}
