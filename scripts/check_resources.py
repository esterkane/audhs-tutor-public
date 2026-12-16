#!/usr/bin/env python3
"""Check the outside-resource catalogue offline: dates, links, duplicates and open gates.

  check_resources.py [--as-of YYYY-MM-DD] [--json]

Reads the supplied candidates (`source-candidates.jsonl`) and what was actually verified
(`reviews.jsonl`). It opens no network connection and no database, and it cannot activate, index or
download anything. A candidate's own "checked" label is not trusted: only a review closes a gate.
Rules: docs/proposals/audhs-real-world-learning/resources/RESOURCE-PIPELINE.md.
"""

import argparse
import calendar
import ipaddress
import json
import re
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from datetime import date
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "docs/proposals/audhs-real-world-learning/resources"
# A page that lists other items. Its date never dates the items it lists.
CONTAINERS = {"course", "playlist", "proceedings"}
RIGHTS = {"link_only", "reuse_allowed"}
REVIEW_KEYS = {"id", "checked_on", "opened", "date", "date_evidence", "title", "url", "rights", "licence_url", "content_reviewed",
               "note"}


@dataclass
class Finding:
    id: str
    title: str
    url: str
    window: str
    container: bool
    reviewed: bool
    open_gates: list[str] = field(default_factory=list)


def cutoff(as_of: date) -> date:
    """Two calendar years back, inclusive. 29 February falls back to 28 February."""
    year = as_of.year - 2
    return as_of.replace(year=year, day=min(as_of.day, calendar.monthrange(year, as_of.month)[1]))


def bounds(text: str) -> tuple[date, date] | None:
    """Earliest and latest day a written date can mean; None when it cannot be read.

    Seasons count as the whole year: universities place terms differently.
    """
    value = text.strip().lower().replace("–", "-").replace("—", "-").replace(" to ", "..")
    if re.fullmatch(r"\d{4} (winter|spring|summer|autumn|fall)", value):
        value = value[:4]
    if m := re.fullmatch(r"(\d{4})-(\d{4})", value):
        value = f"{m[1]}..{m[2]}"
    if m := re.fullmatch(r"(\d{4}-\d{2})-(\d{2})-(\d{2})", value):
        value = f"{m[1]}-{m[2]}..{m[1]}-{m[3]}"
    first, _, last = value.partition("..")
    try:
        low, high = _one(first), _one(last or first)
    except ValueError:
        return None
    return (low[0], high[1]) if low and high and low[0] <= high[1] else None


def _one(value: str) -> tuple[date, date] | None:
    if re.fullmatch(r"\d{4}", value):
        return date(int(value), 1, 1), date(int(value), 12, 31)
    if re.fullmatch(r"\d{4}-\d{2}", value):
        year, month = int(value[:4]), int(value[5:])
        if not 1 <= month <= 12:
            return None
        return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        day = date.fromisoformat(value)
        return day, day
    return None


def window(text: str, as_of: date) -> str:
    span = bounds(text)
    if span is None:
        return "unknown"
    if span[0] > as_of:
        return "future"
    if span[1] < cutoff(as_of):
        return "older"
    return "inside" if span[0] >= cutoff(as_of) and span[1] <= as_of else "unclear"


def canonical(url: str) -> str:
    """One identity per item: drop tracking, unify YouTube and DOI forms. Timestamps are not identity."""
    parts = urlsplit(url)
    host = (parts.hostname or "").removeprefix("www.")
    query = dict(parse_qsl(parts.query))
    if host == "youtu.be":
        return f"youtube:{parts.path.strip('/')}"
    if host.endswith("youtube.com") and query.get("v"):
        return f"youtube:{query['v']}"
    if host == "doi.org":
        return f"doi:{parts.path.strip('/').lower()}"
    if host == "arxiv.org" and (m := re.search(r"(\d{4}\.\d{4,5})", parts.path)):
        return f"arxiv:{m[1]}"
    kept = urlencode(sorted((k, v) for k, v in query.items() if not k.startswith("utm_")))
    return f"{host}{parts.path.rstrip('/')}" + (f"?{kept}" if kept else "")


def safe_url(url: str) -> bool:
    """Public https address without credentials. Nothing is resolved or opened."""
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
        if parts.scheme != "https" or parts.username or parts.password or parts.port not in (None, 443):
            return False
    except ValueError:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        return "." in host and not host.endswith((".local", ".localhost", ".internal", ".test"))


def read(path: Path) -> list[dict[str, Any]]:
    rows = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as error:
            raise ValueError(f"{path.name} line {number}: not valid JSON") from error
        if not isinstance(row, dict) or not isinstance(row.get("id"), str):
            raise ValueError(f"{path.name} line {number}: a record needs an id")
        rows.append(row)
    return rows


def check(
    candidates: list[dict[str, Any]], reviews: list[dict[str, Any]], as_of: date
) -> tuple[list[Finding], list[str]]:
    problems: list[str] = []
    ids = Counter(row["id"] for row in candidates)
    problems += [f"{i}: id used {n} times" for i, n in ids.items() if n > 1]
    latest: dict[str, dict[str, Any]] = {}
    for review in reviews:
        if review["id"] not in ids:
            problems.append(f"{review['id']}: review without a candidate")
        if unknown := set(review) - REVIEW_KEYS:
            problems.append(f"{review['id']}: unknown review field {', '.join(sorted(unknown))}")
        if review.get("rights", "link_only") not in RIGHTS:
            problems.append(f"{review['id']}: unknown rights value")
        if review.get("rights") == "reuse_allowed" and not safe_url(str(review.get("licence_url") or "")):
            problems.append(f"{review['id']}: reuse needs the address of the licence text")
        if not isinstance(review.get("content_reviewed", False), bool):
            problems.append(f"{review['id']}: content_reviewed must be true or false")
        if review["id"] in latest:
            problems.append(f"{review['id']}: reviewed twice; keep one current review")
        latest[review["id"]] = review

    users: dict[str, list[str]] = defaultdict(list)
    for row in candidates:
        users[canonical(str(latest.get(row["id"], {}).get("url") or row.get("url") or ""))].append(row["id"])
    findings = []
    for row in candidates:
        review = latest.get(row["id"], {})
        url = str(review.get("url") or row.get("url") or "")
        if row.get("activation") != "not_active":
            problems.append(f"{row['id']}: a catalogue record cannot be active")
        if not safe_url(url):
            problems.append(f"{row['id']}: not a public https address")
        if (parent := row.get("parent_id")) and parent not in ids:
            problems.append(f"{row['id']}: parent {parent} is missing")
        # A review that could not confirm the date says so with an empty string.
        stated = str(review["date"] if "date" in review else row.get("date") or "")
        item = Finding(
            id=row["id"],
            title=str(review.get("title") or row.get("title") or ""),
            url=url,
            window=window(stated, as_of),
            container=(kind := str(row.get("kind") or "")) in CONTAINERS or kind.endswith("-index"),
            reviewed=bool(review),
        )
        if item.window != "inside" or not safe_url(str(review.get("date_evidence") or "")):
            item.open_gates.append("date")
        if item.container:
            item.open_gates.append("pick a single item")
        elif len(users[canonical(url)]) > 1:
            item.open_gates.append("own link")
        if review.get("rights") != "reuse_allowed" or not safe_url(str(review.get("licence_url") or "")):
            item.open_gates.append("rights (link only)")
        if review.get("content_reviewed") is not True:
            item.open_gates.append("content")
        findings.append(item)
    return findings, problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--catalogue", type=Path, default=CATALOGUE)
    parser.add_argument("--as-of", type=date.fromisoformat, default=date.today())
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    reviews = args.catalogue / "reviews.jsonl"
    try:
        findings, problems = check(
            read(args.catalogue / "source-candidates.jsonl"), read(reviews) if reviews.exists() else [], args.as_of
        )
    except (OSError, ValueError) as error:
        print(error)
        return 1
    if args.json:
        print(json.dumps({"as_of": args.as_of.isoformat(), "cutoff": cutoff(args.as_of).isoformat(),
                          "problems": problems, "findings": [asdict(f) for f in findings]}, ensure_ascii=False))
        return 1 if problems else 0
    print(f"as of {args.as_of}, new means published from {cutoff(args.as_of)}")
    print(f"{len(findings)} candidates, {sum(f.reviewed for f in findings)} reviewed, "
          f"{sum(not f.open_gates for f in findings)} with every gate closed")
    print("dates:", ", ".join(f"{n} {name}" for name, n in Counter(f.window for f in findings).most_common()))
    print("open gates:", ", ".join(f"{n} {g}" for g, n in Counter(g for f in findings for g in f.open_gates).most_common()))
    for f in findings:
        if f.reviewed:
            print(f"  {f.id} {f.title[:60]} | {f.window} | open: {', '.join(f.open_gates) or 'none'}")
    for p in problems:
        print("PROBLEM", p)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
