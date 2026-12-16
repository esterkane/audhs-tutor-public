"""Programming exercises (P8): a small catalogue of source-linked code exercises stored as
`assessment` rows (kind `code`) on their skill node. The learner's code runs **in the browser**
(Pyodide in a Web Worker: no host execution, no network after the runtime loaded, in-memory
filesystem, timeout + output cap) — the backend never executes learner or model code. The client
sends back the deterministic check results; the kernel grades them per criterion, records
`application` evidence through the ordinary grader and schedules a delayed transfer item.

Trust boundary (single-learner local app): the check results come from the learner's own browser;
they are recorded as `grader_level=deterministic` with `source=client-pyodide` in the attempt.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Any

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Assessment, AssessmentRubric, ChunkProvenance, SkillNode
from app.kernel import skill_graph
from app.schemas.grading import CriterionResult, GradeResult

KIND = "code"
MAX_ANSWER_CHARS = 20_000
MAX_HINTS = 3


@dataclass
class Check:
    name: str
    criterion: str
    code: str  # Python run after the learner's code in the same namespace; must not raise


@dataclass
class Exercise:
    exercise_id: str
    skill_slug: str
    title: str
    prompt: str
    starter_code: str
    success_criteria: list[str]
    checks: list[Check]
    hints: list[str]
    solution: str
    check_question: str
    check_rubric: list[dict[str, Any]] = field(default_factory=list)
    packages: list[str] = field(default_factory=list)
    timeout_s: int = 10
    max_output_chars: int = 20_000


CATALOGUE: dict[str, Exercise] = {
    "attn-scaled-softmax": Exercise(
        exercise_id="attn-scaled-softmax",
        skill_slug="attn-scaled",
        title="Scaled dot-product attention in numpy",
        prompt=(
            "Implement `softmax(x)` (row-wise, numerically stable) and "
            "`scaled_attention(Q, K, V)` that returns the attention output for query, key and value "
            "matrices of shape (n, d_k), (m, d_k), (m, d_v). Scores are Q·Kᵀ divided by √d_k, "
            "turned into weights with softmax over each row, then applied to V."
        ),
        starter_code=(
            "import numpy as np\n\n"
            "def softmax(x):\n"
            '    """Row-wise softmax; subtract the row max first so exp() cannot overflow."""\n'
            "    ...\n\n"
            "def scaled_attention(Q, K, V):\n"
            '    """Return softmax(Q K^T / sqrt(d_k)) V."""\n'
            "    ...\n"
        ),
        success_criteria=[
            "softmax rows sum to 1 and are stable for large inputs",
            "scores are scaled by 1/sqrt(d_k) before the softmax",
            "the output has shape (n, d_v) and matches a reference on a small example",
        ],
        checks=[
            Check(
                name="softmax_rows",
                criterion="softmax rows sum to 1 and are stable for large inputs",
                code=(
                    "import numpy as np\n"
                    "_s = softmax(np.array([[1000.0, 1000.0], [1.0, 2.0]]))\n"
                    "assert np.allclose(_s.sum(axis=1), 1.0), 'rows must sum to 1'\n"
                    "assert np.isfinite(_s).all(), 'large inputs must not overflow'\n"
                    "assert abs(_s[1, 1] - 0.7310585786) < 1e-6, 'softmax([1,2]) second entry ~0.731'\n"
                ),
            ),
            Check(
                name="scaling",
                criterion="scores are scaled by 1/sqrt(d_k) before the softmax",
                code=(
                    "import numpy as np\n"
                    "_Q = np.array([[1.0, 0.0, 0.0, 0.0]]); _K = np.array([[4.0, 0, 0, 0], [0, 4.0, 0, 0]])\n"
                    "_V = np.array([[1.0], [0.0]])\n"
                    "_out = scaled_attention(_Q, _K, _V)\n"
                    "_expected = 1.0 / (1.0 + np.exp(-2.0))  # score 4/sqrt(4)=2 vs 0 → sigmoid(2)\n"
                    "assert abs(float(_out[0, 0]) - _expected) < 1e-6, "
                    "f'expected weight on V[0] ≈ 0.881 (softmax of scaled scores [2, 0]); "
                    "got {float(_out[0, 0]):.3f}'\n"
                ),
            ),
            Check(
                name="shape_and_reference",
                criterion="the output has shape (n, d_v) and matches a reference on a small example",
                code=(
                    "import numpy as np\n"
                    "_rng = np.random.default_rng(0)\n"
                    "_Q, _K, _V = _rng.normal(size=(3, 8)), _rng.normal(size=(5, 8)), _rng.normal(size=(5, 2))\n"
                    "_out = scaled_attention(_Q, _K, _V)\n"
                    "assert _out.shape == (3, 2), f'output shape must be (n, d_v) = (3, 2); got {_out.shape}'\n"
                    "_expected = np.array([[0.892289, -0.652128], [0.622313, -0.020145], [0.736093, -0.300997]])\n"
                    "assert np.allclose(_out, _expected, atol=1e-5), "
                    "f'first row expected {_expected[0].round(3).tolist()}, "
                    "got {np.asarray(_out)[0].round(3).tolist()}'\n"
                ),
            ),
        ],
        hints=[
            "softmax works per row: which axis do max and sum reduce over, and what does keepdims=True buy you?",
            "Which dimension is d_k? Look at Q.shape. The prompt gives the scaling — does it "
            "belong before or after the softmax?",
            "The last step is a matrix product: weights of shape (n, m) times V of shape (m, d_v) gives (n, d_v).",
        ],
        solution=(
            "import numpy as np\n\n"
            "def softmax(x):\n"
            "    z = x - x.max(axis=-1, keepdims=True)\n"
            "    e = np.exp(z)\n"
            "    return e / e.sum(axis=-1, keepdims=True)\n\n"
            "def scaled_attention(Q, K, V):\n"
            "    d_k = Q.shape[-1]\n"
            "    scores = Q @ K.T / np.sqrt(d_k)\n"
            "    return softmax(scores) @ V\n"
        ),
        check_question=(
            "Check question: what happens to the softmax weights if you *forget* the 1/sqrt(d_k) "
            "factor and d_k grows to 512? One sentence."
        ),
        check_rubric=[
            {
                "criterion": "names the effect: scores grow with d_k, softmax saturates / becomes peaked",
                "keywords": ["saturat", "peak", "one-hot", "grow", "large", "sharp"],
            },
            {
                "criterion": "mentions the consequence for gradients or attention spread",
                "keywords": ["gradient", "vanish", "spread", "attend", "flat", "uniform"],
            },
        ],
        packages=["numpy"],
    ),
    "kr-triple-query": Exercise(
        exercise_id="kr-triple-query",
        skill_slug="kr-triples-inference",
        title="Query triples, with and without subclass reasoning",
        prompt=(
            "A graph is a Python set of `(subject, predicate, object)` string tuples. Implement "
            "`match(graph, pattern)`: return the set of triples that fit the pattern, where `None` "
            "in a position matches anything. Then implement `instances_of(graph, cls)`: return every "
            "subject whose `type` is `cls` or any direct or indirect subclass of it, following "
            "`subClassOf` triples. The graph may contain a `subClassOf` loop; your function must "
            "still finish."
        ),
        starter_code=(
            "def match(graph, pattern):\n"
            '    """Stated triples only. pattern = (s, p, o); None matches anything."""\n'
            "    ...\n\n"
            "def instances_of(graph, cls):\n"
            '    """Subjects typed as cls or as any direct or indirect subclass of cls."""\n'
            "    ...\n"
        ),
        success_criteria=[
            "match returns exactly the stated triples that fit the pattern",
            "instances_of includes individuals of every direct or indirect subclass of cls, "
            "and leaves out those only known to belong to a superclass",
            "instances_of finishes when subClassOf contains a loop",
        ],
        checks=[
            Check(
                name="pattern_match",
                criterion="match returns exactly the stated triples that fit the pattern",
                code=(
                    "_g = {('v1', 'type', 'Violin'), ('v1', 'madeBy', 'ana'), ('g1', 'type', 'Guitar')}\n"
                    "assert set(match(_g, (None, 'type', None))) == "
                    "{('v1', 'type', 'Violin'), ('g1', 'type', 'Guitar')}, "
                    "'a pattern with only the predicate fixed returns every type triple'\n"
                    "assert set(match(_g, ('v1', None, None))) == "
                    "{('v1', 'type', 'Violin'), ('v1', 'madeBy', 'ana')}, "
                    "'a fixed subject returns all triples about it'\n"
                    "assert set(match(_g, (None, 'type', 'Violin'))) == {('v1', 'type', 'Violin')}, "
                    "'every position that is not None must fit, also the object'\n"
                    "assert set(match(_g, (None, 'type', 'Instrument'))) == set(), "
                    "'match must not invent triples that are not stated'\n"
                ),
            ),
            Check(
                name="subclass_steps",
                criterion="instances_of includes individuals of every direct or indirect subclass "
                "of cls, and leaves out those only known to belong to a superclass",
                code=(
                    "_g = {('BaroqueViolin', 'subClassOf', 'Violin'), ('b1', 'type', 'BaroqueViolin'), "
                    "('Violin', 'subClassOf', 'StringInstrument'), "
                    "('StringInstrument', 'subClassOf', 'Instrument'), "
                    "('Drum', 'subClassOf', 'Instrument'), ('v1', 'type', 'Violin'), "
                    "('d1', 'type', 'Drum'), ('x1', 'type', 'Instrument'), ('r1', 'type', 'Room')}\n"
                    "assert set(instances_of(_g, 'Instrument')) == {'b1', 'v1', 'd1', 'x1'}, "
                    "'Instrument must include instances two and three subclass steps below it'\n"
                    "assert set(instances_of(_g, 'StringInstrument')) == {'b1', 'v1'}, "
                    "'x1 is only known to be an Instrument: do not push it down to a subclass'\n"
                    "_g = {(f'C{i + 1}', 'subClassOf', f'C{i}') for i in range(20)} "
                    "| {('z', 'type', 'C20')}\n"
                    "assert set(instances_of(_g, 'C0')) == {'z'}, "
                    "'follow any number of subclass steps, not a fixed number'\n"
                ),
            ),
            Check(
                name="loop_safe",
                criterion="instances_of finishes when subClassOf contains a loop",
                code=(
                    "_g = {('A', 'subClassOf', 'B'), ('B', 'subClassOf', 'A'), "
                    "('a1', 'type', 'A'), ('b1', 'type', 'B')}\n"
                    "assert set(instances_of(_g, 'A')) == {'a1', 'b1'}, "
                    "'in a loop each class is a subclass of the other, so both instances belong'\n"
                    "_g |= {('A', 'subClassOf', 'Top')}\n"
                    "assert set(instances_of(_g, 'Top')) == {'a1', 'b1'}, "
                    "'a loop further down, which does not contain cls itself, must also finish'\n"
                ),
            ),
        ],
        hints=[
            "For match: a position fits when the pattern value is None or equals the triple's value. "
            "All three positions must fit.",
            "For instances_of: first collect the set of classes that count, starting from {cls}. "
            "Which subClassOf triples add a new class to that set?",
            "Keep a set of classes already seen and only continue from new ones. When no new class "
            "appears, collect the subjects whose type is in the set.",
        ],
        solution=(
            "def match(graph, pattern):\n"
            "    return {t for t in graph if all(p is None or p == v for p, v in zip(pattern, t))}\n\n"
            "def instances_of(graph, cls):\n"
            "    seen, todo = {cls}, [cls]\n"
            "    while todo:\n"
            "        parent = todo.pop()\n"
            "        for child, _, _ in match(graph, (None, 'subClassOf', parent)):\n"
            "            if child not in seen:\n"
            "                seen.add(child)\n"
            "                todo.append(child)\n"
            "    return {s for s, _, o in match(graph, (None, 'type', None)) if o in seen}\n"
        ),
        check_question=(
            "Check question: `graph` contains only ('v1', 'type', 'Violin') and "
            "('Violin', 'subClassOf', 'Instrument'). What do "
            "`match(graph, (None, 'type', 'Instrument'))` and `instances_of(graph, 'Instrument')` "
            "return, and why?"
        ),
        check_rubric=[
            {
                "criterion": "says the match call returns an empty set",
                "keywords": ["empty", "nothing", "no triples", "set()", "{}"],
            },
            {
                "criterion": "says the instances_of call returns v1",
                "keywords": ["v1"],
            },
            {
                "criterion": "says match returns only stated triples",
                "keywords": ["stated", "explicit", "literal", "written", "exact"],
            },
            {
                "criterion": "says instances_of also uses the subClassOf statements to derive types",
                "keywords": ["subclass", "infer", "deriv", "hierarchy", "schema"],
            },
        ],
    ),
}


def for_slug(slug: str) -> Exercise | None:
    return next((e for e in CATALOGUE.values() if e.skill_slug == slug), None)


async def sources_for(db: AsyncSession, node: SkillNode) -> list[dict[str, str]]:
    """Citations of the node's learning object sources (source-linked exercise)."""
    lo = await skill_graph.learning_object_for(db, node.id)
    ids = [str(c) for c in (lo.sources_json if lo else []) if isinstance(c, str)][:6]
    if not ids:
        return []
    rows = (
        await db.execute(select(ChunkProvenance).where(ChunkProvenance.chunk_id.in_(ids)))
    ).scalars()
    out = []
    for prov in rows:
        parts = [p for p in (prov.course, prov.section, prov.lecture) if p]
        out.append({"chunk_id": prov.chunk_id, "citation": "[" + " › ".join(parts) + "]"})
    return out


async def _ensure_check_item(db: AsyncSession, node: SkillNode, ex: Exercise) -> Assessment:
    """The check question as an ordinary explain-back item on the node (rubric-graded, one card),
    so the question is answered and recorded — not just shown."""
    rows = (
        await db.execute(
            select(Assessment)
            .where(
                Assessment.owner_learner_id.is_(None),
                Assessment.skill_id == node.id,
                Assessment.kind == "explain_back",
            )
            .order_by(Assessment.id)
        )
    ).scalars()
    for a in rows:
        if a.item_json.get("exercise_id") == ex.exercise_id:
            return a
    rubric = AssessmentRubric(criteria_json=ex.check_rubric, version=1)
    db.add(rubric)
    await db.flush()
    a = Assessment(
        skill_id=node.id,
        kind="explain_back",
        rubric_id=rubric.id,
        item_json={"exercise_id": ex.exercise_id, "prompt": ex.check_question, "role": "check"},
    )
    db.add(a)
    await db.flush()
    return a


async def ensure_exercise(db: AsyncSession, node: SkillNode) -> Assessment | None:
    """The catalogue exercise for this node as an assessment row (created once). None when the
    catalogue has nothing for the node."""
    ex = for_slug(node.slug)
    if ex is None:
        return None
    existing = (
        select(Assessment)
        .where(
            Assessment.owner_learner_id.is_(None),
            Assessment.skill_id == node.id,
            Assessment.kind == KIND,
            Assessment.item_json["exercise_id"].as_string() == ex.exercise_id,
        )
        .order_by(Assessment.id)
        .limit(1)
    )
    found = (await db.scalars(existing)).first()
    if found is not None:
        return found
    # Concurrent first opens must share both IDs: the browser keys its draft by
    # assessment ID, and grading binds it to the linked check. Recheck under the
    # SQLite write lock and publish the pair in a single transaction.
    await db.execute(update(SkillNode).where(SkillNode.id == node.id).values(id=SkillNode.id))
    found = (await db.scalars(existing)).first()
    if found is not None:
        await db.commit()
        return found
    check = await _ensure_check_item(db, node, ex)
    exercise = Assessment(
        skill_id=node.id,
        kind=KIND,
        rubric_id=None,
        item_json=await _item_for(db, node, ex, check.id),
    )
    db.add(exercise)
    await db.commit()
    return exercise


def policy_for(ex: Exercise) -> dict[str, Any]:
    """What the sandbox enforces — worded as what is actually enforced, no more."""
    return {
        "where": "your browser, in a Web Worker (Pyodide) — never on the backend host",
        "network": (
            "best effort: fetch/XHR/WebSocket and script loading are removed from the worker after "
            "the runtime loads; the real boundary is the browser's worker sandbox — your code cannot "
            "read this Mac's files or run on the backend"
        ),
        "filesystem": "in-memory only, discarded when the worker stops; no host files",
        "runtime_download": "the pinned Pyodide release"
        + (f" + {', '.join(ex.packages)} are" if ex.packages else " is")
        + " served by this app from its own origin (installed once by `make pyodide`); "
        "nothing is fetched from a CDN",
        "timeout_s": ex.timeout_s,
        "output_cap_chars": ex.max_output_chars,
        "run_vs_submit": "Run only executes; Submit records an assessed attempt (confidence first)",
    }


async def _item_for(
    db: AsyncSession, node: SkillNode, ex: Exercise, check_id: str
) -> dict[str, Any]:
    return {
        "exercise_id": ex.exercise_id,
        "title": ex.title,
        "prompt": ex.prompt,
        "starter_code": ex.starter_code,
        "success_criteria": ex.success_criteria,
        "checks": [{"name": c.name, "criterion": c.criterion, "code": c.code} for c in ex.checks],
        "hints": ex.hints,
        "solution": ex.solution,
        "check_question": ex.check_question,
        "check_assessment_id": check_id,
        "packages": ex.packages,
        "timeout_s": ex.timeout_s,
        "max_output_chars": ex.max_output_chars,
        "sources": await sources_for(db, node),
        "runtime": "pyodide-worker",
    }


def public_item(item: dict[str, Any]) -> dict[str, Any]:
    """Everything the client needs to run and check — never the solution or the hints."""
    return {k: v for k, v in item.items() if k not in ("solution", "hints", "check_question")}


def hint(item: dict[str, Any], level: int) -> tuple[str, int]:
    """Hint ladder: one step at a time; level clamps to the last hint."""
    hints: list[str] = list(item.get("hints") or [])
    if not hints:
        return "No hint recorded for this exercise.", 0
    lvl = max(1, min(level, len(hints)))
    return hints[lvl - 1], lvl


def grade_code(item: dict[str, Any], answer: str) -> tuple[GradeResult, bool | None]:
    """Deterministic grade from the client's check results. `answer` is JSON:
    {code, results: [{name, passed, detail}], truncated?, error?}. Missing or unknown checks count
    as failed; an error (syntax/runtime/timeout) before the checks fails every criterion, with the
    error text as the evidence."""
    try:
        payload = json.loads(answer) if answer else {}
    except json.JSONDecodeError as e:
        raise ValueError("submission must be JSON with code and check results") from e
    if not isinstance(payload, dict) or not isinstance(payload.get("code"), str):
        raise ValueError("submission must carry the code that was run")
    checks: list[dict[str, Any]] = list(item.get("checks") or [])
    error = str(payload.get("error") or "").strip()
    raw_results = payload.get("results")
    # an error before the checks means no check ran: results next to an error are ignored
    results: list[Any] = raw_results if isinstance(raw_results, list) and not error else []
    by_name = {
        str(r.get("name")): r for r in results if isinstance(r, dict) and r.get("name") is not None
    }
    crit: list[CriterionResult] = []
    for c in checks:
        r = by_name.get(str(c["name"]))
        if error and r is None:
            crit.append(
                CriterionResult(criterion=c["criterion"], passed=False, evidence=error[:300])
            )
        elif r is None:
            crit.append(
                CriterionResult(criterion=c["criterion"], passed=False, evidence="check not run")
            )
        else:
            crit.append(
                CriterionResult(
                    criterion=c["criterion"],
                    passed=bool(r.get("passed")),
                    evidence=str(r.get("detail") or ("passed" if r.get("passed") else "failed"))[
                        :300
                    ],
                )
            )
    solution_shown = bool(payload.get("solution_shown"))
    passed_n = sum(1 for c in crit if c.passed)
    total = len(crit) or 1
    correct: bool | None = True if passed_n == total else (False if passed_n == 0 else None)
    failed = [c for c in crit if not c.passed]
    if error:
        feedback = f"Your code stopped before the checks: {error[:200]}"
        next_step = "Fix the error the runtime reported, run again, then submit."
    elif not failed:
        feedback = f"All {total} checks passed."
        next_step = str(
            item.get("check_question") or "Next: explain your solution in one sentence."
        )
    else:
        feedback = f"{passed_n} of {total} checks passed. Not yet: " + "; ".join(
            f"{c.criterion} ({c.evidence})" for c in failed
        )
        next_step = (
            "Run the failing check's message against your code, change one thing, run again."
        )
    if payload.get("truncated"):
        feedback += " (Output was cut at the limit.)"
    if solution_shown:
        feedback += " Submitted after the full solution was shown: recorded at half weight."
    return (
        GradeResult(
            criterion_results=crit,
            misconception=None,
            confidence=0.5 if solution_shown else 1.0,
            feedback=feedback,
            next_step=next_step,
        ),
        correct,
    )
