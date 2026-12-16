"""The outside-resource catalogue stays link-only until a person has verified each item."""

import importlib.util
import json
import sys
from datetime import date
from pathlib import Path

import pytest

spec = importlib.util.spec_from_file_location(
    "check_resources", Path(__file__).resolve().parents[2] / "scripts/check_resources.py"
)
assert spec and spec.loader
resources = importlib.util.module_from_spec(spec)
sys.modules["check_resources"] = resources  # dataclasses look their module up by name
spec.loader.exec_module(resources)

AS_OF = date(2026, 12, 14)


def row(id: str = "A1", **changes):
    return {
        "id": id,
        "title": "Synthetic lecture",
        "kind": "lecture",
        "url": f"https://example.org/{id}",
        "date": "2026-01-05",
        "parent_id": None,
        "activation": "not_active",
    } | changes


def review(id: str = "A1", **changes):
    return {
        "id": id,
        "checked_on": "2026-12-14",
        "opened": "full page",
        "date_evidence": "https://example.org/date",
        "rights": "reuse_allowed",
        "licence_url": "https://example.org/licence",
        "content_reviewed": True,
    } | changes


def only(candidate, reviewed=None):
    findings, problems = resources.check([candidate], [reviewed] if reviewed else [], AS_OF)
    return findings[0], problems


def test_window_is_two_calendar_years_and_includes_its_first_day():
    assert resources.cutoff(AS_OF) == date(2024, 12, 14)
    assert resources.cutoff(date(2028, 2, 29)) == date(2026, 2, 28)
    assert resources.window("2024-12-14", AS_OF) == "inside"
    assert resources.window("2024-12-13", AS_OF) == "older"


@pytest.mark.parametrize(
    "text,expected",
    [
        ("2025 spring", "inside"),
        ("2024", "unclear"),  # part of that year is too old
        ("2026 autumn", "unclear"),  # may not have happened yet
        ("2025-10 to 2026-06", "inside"),
        ("2026-08-03–07", "inside"),
        ("2025–2026", "unclear"),
        ("2027-01-01", "future"),
        ("2023-05", "older"),
        ("", "unknown"),
        ("recently", "unknown"),
        ("2026-02-30", "unknown"),
        ("2026-13", "unknown"),
        ("2026-06 to 2025-01", "unknown"),
    ],
)
def test_vague_dates_never_count_as_new(text, expected):
    assert resources.window(text, AS_OF) == expected


def test_one_item_has_one_identity_whatever_the_link_looks_like():
    same = resources.canonical
    assert same("https://www.youtube.com/watch?v=abc&utm_source=x&t=90s") == same(
        "https://youtu.be/abc"
    )
    assert same("https://arxiv.org/abs/2506.08872v2") == same("https://arxiv.org/pdf/2506.08872")
    assert same("https://doi.org/10.1/AB?utm_source=x") == same("https://doi.org/10.1/ab")
    assert same("https://example.org/a?id=1") != same("https://example.org/a?id=2")


@pytest.mark.parametrize(
    "url",
    [
        "http://example.org",
        "file:///etc/passwd",
        "https://127.0.0.1/x",
        "https://localhost/x",
        "https://user:pw@example.org/",
        "https://example.org:8443/",
        "javascript:alert(1)",
        "",
    ],
)
def test_unsafe_links_are_reported(url):
    assert any("public https" in p for p in only(row(url=url))[1])


def test_the_supplied_checked_label_closes_nothing():
    finding, problems = only(row(status="candidate_metadata_checked"))
    assert not problems
    assert finding.open_gates == ["date", "rights (link only)", "content"]


def test_a_complete_review_closes_every_gate_and_a_partial_one_does_not():
    assert only(row(), review())[0].open_gates == []
    assert only(row(), review(rights="link_only"))[0].open_gates == ["rights (link only)"]
    assert only(row(), review(content_reviewed=False))[0].open_gates == ["content"]
    assert only(row(), review(date=""))[0].open_gates == ["date"]
    assert only(row(), review(date="2019-04-01"))[0].window == "older"


@pytest.mark.parametrize(
    "change,gate",
    [
        ({"licence_url": None}, "rights (link only)"),
        ({"licence_url": "http://example.org/licence"}, "rights (link only)"),
        ({"content_reviewed": "false"}, "content"),
        ({"content_reviewed": "true"}, "content"),
        ({"content_reviewed": 1}, "content"),
        ({"date_evidence": "seen somewhere"}, "date"),
    ],
)
def test_malformed_evidence_never_closes_a_gate(change, gate):
    assert only(row(), review(**change))[0].open_gates == [gate]


def test_a_course_page_neither_counts_as_an_item_nor_dates_its_lectures():
    course = row("C1", kind="course", url="https://example.org/course")
    lecture = row("L1", parent_id="C1", url="https://example.org/course")
    findings, _ = resources.check([course, lecture], [review("C1"), review("L1")], AS_OF)
    assert findings[0].open_gates == ["pick a single item"]
    assert findings[1].open_gates == ["own link"]
    findings, _ = resources.check([course, lecture | {"date": ""}], [review("C1")], AS_OF)
    assert findings[1].window == "unknown"


@pytest.mark.parametrize(
    "candidates,reviews,expected",
    [
        ([row(), row()], [], "used 2 times"),
        ([row(parent_id="X")], [], "parent X is missing"),
        ([row(activation="active")], [], "cannot be active"),
        ([row()], [review("Z9")], "without a candidate"),
        ([row()], [review(), review()], "reviewed twice"),
        ([row()], [review(rights="public")], "unknown rights"),
        ([row()], [review(licence_url=None)], "licence text"),
        ([row()], [review(approve="yes")], "unknown review field"),
        ([row()], [review(content_reviewed="false")], "must be true or false"),
    ],
)
def test_contradictory_records_are_reported(candidates, reviews, expected):
    assert any(expected in p for p in resources.check(candidates, reviews, AS_OF)[1])


def test_damaged_file_is_refused_with_its_line(tmp_path):
    path = tmp_path / "source-candidates.jsonl"
    path.write_text(json.dumps(row()) + "\n{broken\n", encoding="utf-8")
    with pytest.raises(ValueError, match="line 2"):
        resources.read(path)


def test_the_real_catalogue_is_consistent_and_nothing_is_ready_by_accident():
    candidates = resources.read(resources.CATALOGUE / "source-candidates.jsonl")
    reviews = resources.read(resources.CATALOGUE / "reviews.jsonl")
    findings, problems = resources.check(candidates, reviews, AS_OF)
    assert problems == []
    reviewed = {r["id"] for r in reviews}
    assert all(f.open_gates for f in findings if f.id not in reviewed)
