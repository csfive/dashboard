#!/usr/bin/env python3
"""Sync CS Five course progress and commit activity into public/data/dashboard.json.

Reads local sibling repos under ../ by default (fast, offline-friendly), and
falls back to GitHub REST API / raw.githubusercontent.com in CI or when a
local repo is absent.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

OWNER = "csfive"
HEAT_WEEKS = 26
VALID_STATES = ("✅", "🚧", "⏸️", "⬜", "⏭️")
STATUS_ORDER = {
    "in-progress": 0,
    "paused": 1,
    "not-started": 2,
    "done": 3,
    "unknown": 4,
}


@dataclass(frozen=True)
class RepoSpec:
    repo: str
    group: str  # "course" | "project"
    local_dir: str
    title: str = ""
    notes_url: str = ""
    subtitle: str = ""
    subtitle_en: str = ""


TRACKED_REPOS: tuple[RepoSpec, ...] = (
    RepoSpec(
        repo="CS50-2D",
        title="CS50 2D",
        group="course",
        local_dir="CS50-2D",
        notes_url="https://csfive.org/cs50-2d/",
        subtitle="2D 游戏开发导论",
        subtitle_en="Introduction to Game Development",
    ),
    RepoSpec(
        repo="missing-semester",
        title="Missing Semester",
        group="course",
        local_dir="missing-semester",
        notes_url="https://csfive.org/missing-semester/",
        subtitle="计算机教育中缺失的一课",
        subtitle_en="The Missing Semester of Your CS Education",
    ),
    RepoSpec(
        repo="CS50P",
        title="CS50P",
        group="course",
        local_dir="CS50P",
        notes_url="https://csfive.org/cs50p/",
        subtitle="Python 编程导论",
        subtitle_en="Introduction to Programming with Python",
    ),
    RepoSpec(
        repo="CS50x",
        title="CS50x",
        group="course",
        local_dir="CS50x",
        notes_url="https://csfive.org/cs50x/",
        subtitle="计算机科学导论",
        subtitle_en="Introduction to Computer Science",
    ),
    # Commit-only project repos (counted in heatmap & streak, not shown as courses)
    RepoSpec(repo="composing-programs-zh", group="project", local_dir="composing-programs-zh"),
    RepoSpec(repo="home", group="project", local_dir="csfive-home"),
    RepoSpec(repo="dashboard", group="project", local_dir="dashboard"),
    RepoSpec(repo="workflows", group="project", local_dir="workflows"),
    RepoSpec(repo="books", group="project", local_dir="books"),
    RepoSpec(repo=".github", group="project", local_dir=".github"),
)

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "public" / "data"

MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
CSFIVE_LINK_RE = re.compile(r"https://csfive\.org/[^\s)\]>]+")


def extract_link(cell: str) -> tuple[str, str]:
    """Return (clean_text, url_or_empty) from a Markdown table cell."""
    match = MD_LINK_RE.search(cell)
    url = match.group(2).strip() if match else ""
    text = MD_LINK_RE.sub(r"\1", cell)
    text = text.strip().strip("*").strip("`").strip()
    return text, url


def normalize_code_path(code_text: str, code_href: str) -> str:
    """Normalize a relative code directory cell into a clean repo path."""
    if code_text in ("", "—", "-", "–"):
        return ""
    if code_href and not code_href.startswith(("http://", "https://")):
        cleaned = code_href.lstrip("./").rstrip("/")
        if cleaned:
            return cleaned
    return code_text.lstrip("./").rstrip("/")


def extract_notes_url(md: str, fallback: str) -> str:
    match = CSFIVE_LINK_RE.search(md)
    if match:
        return match.group(0).rstrip("。.,;")
    return fallback


def parse_readme_items(md: str, owner: str, repo: str) -> list[dict[str, str]]:
    """Parse course progress rows from a README Markdown table."""
    items: list[dict[str, str]] = []
    for raw_line in md.splitlines():
        line = raw_line.strip()
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) < 3:
            continue
        state = next((s for s in VALID_STATES if s in cells[-1]), None)
        if not state:
            continue

        index_text, _ = extract_link(cells[0])
        label, topic_url = extract_link(cells[1])
        code_text, code_href = extract_link(cells[3]) if len(cells) >= 5 else ("", "")
        code_path = normalize_code_path(code_text, code_href)
        code_url = (
            code_href
            if code_href.startswith(("http://", "https://"))
            else (f"https://github.com/{owner}/{repo}/tree/main/{code_path}" if code_path else "")
        )

        items.append(
            {
                "index": index_text,
                "label": label,
                "state": state,
                "topic_url": topic_url if topic_url.startswith(("http://", "https://")) else "",
                "code": code_path,
                "code_url": code_url,
            }
        )
    return items


def summarize_course(spec: RepoSpec, md: str | None, owner: str = OWNER) -> dict[str, Any]:
    repo_url = f"https://github.com/{owner}/{spec.repo}"
    if md is None:
        return {
            "repo": spec.repo,
            "title": spec.title,
            "subtitle": spec.subtitle,
            "subtitle_en": spec.subtitle_en,
            "repo_url": repo_url,
            "notes_url": spec.notes_url,
            "items": [],
            "done": 0,
            "total": 0,
            "skipped": 0,
            "status": "unknown",
        }

    items = parse_readme_items(md, owner=owner, repo=spec.repo)
    done = sum(1 for item in items if item["state"] == "✅")
    skipped = sum(1 for item in items if item["state"] == "⏭️")
    total = len(items) - skipped

    in_progress_item = next((i for i in items if i["state"] == "🚧"), None)
    next_unfinished = next((i for i in items if i["state"] not in ("✅", "⏭️")), None)
    current = in_progress_item or next_unfinished

    if not items:
        status = "unknown"
    elif total > 0 and done == total:
        status = "done"
    elif in_progress_item is not None:
        status = "in-progress"
    elif current is not None and current["state"] == "⏸️":
        status = "paused"
    elif done > 0:
        status = "in-progress"
    else:
        status = "not-started"

    # Promote the active ⬜ chapter to 🚧 / ⏸️ so the UI renders consistent item states.
    if current is not None and current["state"] == "⬜":
        if status == "in-progress":
            current["state"] = "🚧"
        elif status == "paused":
            current["state"] = "⏸️"

    return {
        "repo": spec.repo,
        "title": spec.title,
        "subtitle": spec.subtitle,
        "subtitle_en": spec.subtitle_en,
        "repo_url": repo_url,
        "notes_url": extract_notes_url(md, spec.notes_url),
        "items": items,
        "done": done,
        "total": total,
        "skipped": skipped,
        "status": status,
    }


def to_utc_day(raw_date: str) -> str:
    """Normalize any ISO-8601 timestamp into UTC YYYY-MM-DD."""
    parsed = datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
    return parsed.astimezone(timezone.utc).strftime("%Y-%m-%d")


def compute_streaks(day_strings: set[str], reference_day: str) -> tuple[int, int]:
    """Return (current_streak, longest_streak) relative to reference_day."""
    if not day_strings:
        return 0, 0

    sorted_days = sorted(date.fromisoformat(d) for d in day_strings)
    longest = 1
    run = 1
    for i in range(1, len(sorted_days)):
        if (sorted_days[i] - sorted_days[i - 1]).days == 1:
            run += 1
            if run > longest:
                longest = run
        else:
            run = 1

    ref = date.fromisoformat(reference_day)
    day_set = set(sorted_days)
    if ref in day_set:
        cursor = ref
    elif (ref - timedelta(days=1)) in day_set:
        cursor = ref - timedelta(days=1)
    else:
        return 0, longest

    current = 0
    while cursor in day_set:
        current += 1
        cursor -= timedelta(days=1)
    return current, longest


def _github_headers() -> dict[str, str]:
    headers = {
        "User-Agent": "csfive-dashboard",
        "Accept": "application/vnd.github+json",
    }
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def read_readme(spec: RepoSpec, source: str, sibling_root: Path, owner: str = OWNER) -> str | None:
    local_path = sibling_root / spec.local_dir / "README.md"
    if source in ("local", "auto") and local_path.exists():
        return local_path.read_text(encoding="utf-8", errors="replace")
    if source == "local":
        return None

    url = f"https://raw.githubusercontent.com/{owner}/{spec.repo}/main/README.md"
    try:
        req = urllib.request.Request(url, headers=_github_headers())
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.read().decode("utf-8", "replace")
    except Exception as exc:
        print(f"warn: fetch README for {spec.repo} failed: {exc}", file=sys.stderr)
        if local_path.exists():
            return local_path.read_text(encoding="utf-8", errors="replace")
        return None


def read_local_commit_days(spec: RepoSpec, sibling_root: Path) -> list[str]:
    repo_dir = sibling_root / spec.local_dir
    if not (repo_dir / ".git").exists():
        return []
    proc = subprocess.run(
        ["git", "-C", str(repo_dir), "log", "--format=%aI"],
        capture_output=True,
        text=True,
        check=True,
    )
    return [to_utc_day(line.strip()) for line in proc.stdout.splitlines() if line.strip()]


def read_github_commit_days(spec: RepoSpec, owner: str, max_pages: int = 20) -> list[str]:
    seen: set[str] = set()
    days: list[str] = []
    for page in range(1, max_pages + 1):
        qs = urllib.parse.urlencode({"per_page": 100, "page": page})
        url = f"https://api.github.com/repos/{owner}/{spec.repo}/commits?{qs}"
        req = urllib.request.Request(url, headers=_github_headers())
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                rows = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            print(f"warn: GitHub commits fetch failed for {spec.repo}: {exc}", file=sys.stderr)
            break
        if not rows:
            break
        for row in rows:
            sha = row.get("sha", "")
            if not sha or sha in seen:
                continue
            raw_date = (row.get("commit") or {}).get("author", {}).get("date")
            if not raw_date:
                continue
            seen.add(sha)
            days.append(to_utc_day(raw_date))
        if len(rows) < 100:
            break
    return days


def sync(
    *,
    source: str = "auto",
    sibling_root: Path | None = None,
    out_dir: Path = DATA_DIR,
    owner: str = OWNER,
    now_utc: datetime | None = None,
) -> dict[str, Any]:
    sibling = sibling_root or ROOT.parent
    synced_at = (now_utc or datetime.now(timezone.utc)).strftime("%Y-%m-%dT%H:%M:%SZ")
    synced_day = synced_at[:10]

    effective_source = "github" if (source == "auto" and os.environ.get("GITHUB_ACTIONS")) else source

    courses: list[dict[str, Any]] = []
    repo_commit_days: list[tuple[RepoSpec, list[str]]] = []

    for spec in TRACKED_REPOS:
        if spec.group == "course":
            md = read_readme(spec, effective_source, sibling, owner=owner)
            courses.append(summarize_course(spec, md, owner=owner))

        if effective_source in ("local", "auto") and (sibling / spec.local_dir / ".git").exists():
            commit_days = read_local_commit_days(spec, sibling)
        elif effective_source != "local":
            commit_days = read_github_commit_days(spec, owner=owner)
        else:
            commit_days = []
        repo_commit_days.append((spec, commit_days))

    courses.sort(key=lambda c: STATUS_ORDER.get(c["status"], 4))

    all_day_set: set[str] = set()
    latest_repo_day: dict[str, str] = {}
    latest_commit_day: str | None = None

    for spec, commit_days in repo_commit_days:
        for d in commit_days:
            all_day_set.add(d)
            if latest_commit_day is None or d > latest_commit_day:
                latest_commit_day = d
            if spec.repo not in latest_repo_day or d > latest_repo_day[spec.repo]:
                latest_repo_day[spec.repo] = d

    reference_day = (
        latest_commit_day if (latest_commit_day and latest_commit_day > synced_day) else synced_day
    )
    ref_date = date.fromisoformat(reference_day)
    heat_start_date = ref_date - timedelta(days=ref_date.weekday() + (HEAT_WEEKS - 1) * 7)
    heat_start_day = heat_start_date.isoformat()
    heat_start_ms = int(
        datetime(
            heat_start_date.year,
            heat_start_date.month,
            heat_start_date.day,
            tzinfo=timezone.utc,
        ).timestamp()
        * 1000
    )

    days: dict[str, int] = {}
    course_days: dict[str, int] = {}
    repo_days: dict[str, dict[str, int]] = {}
    repo_window_counts: dict[str, int] = {}
    window_course = 0
    window_project = 0

    for spec, commit_days in repo_commit_days:
        for d in commit_days:
            if d < heat_start_day or d > reference_day:
                continue
            days[d] = days.get(d, 0) + 1
            if spec.group == "course":
                window_course += 1
                course_days[d] = course_days.get(d, 0) + 1
                by_repo = repo_days.setdefault(spec.repo, {})
                by_repo[d] = by_repo.get(d, 0) + 1
                repo_window_counts[spec.repo] = repo_window_counts.get(spec.repo, 0) + 1
            else:
                window_project += 1

    total_done = sum(c["done"] for c in courses)
    total_lessons = sum(c["total"] for c in courses)
    completion_pct = round((total_done / total_lessons) * 100) if total_lessons > 0 else 0
    cur_streak, best_streak = compute_streaks(all_day_set, reference_day)

    payload: dict[str, Any] = {
        "owner": owner,
        "syncedAt": synced_at,
        "referenceDay": reference_day,
        "heatStartMs": heat_start_ms,
        "courses": courses,
        "latestRepoDay": latest_repo_day,
        "totalDone": total_done,
        "totalLessons": total_lessons,
        "completionPct": completion_pct,
        "streak": cur_streak,
        "bestStreak": best_streak,
        "windowCourse": window_course,
        "windowProject": window_project,
        "days": dict(sorted(days.items())),
        "courseDays": dict(sorted(course_days.items())),
        "repoDays": {k: dict(sorted(v.items())) for k, v in repo_days.items()},
        "repoWindowCounts": repo_window_counts,
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "dashboard.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return payload


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync CS Five dashboard snapshot.")
    parser.add_argument(
        "--source",
        choices=("auto", "local", "github"),
        default="auto",
        help="Data source mode (default: auto).",
    )
    args = parser.parse_args(argv)

    payload = sync(source=args.source)
    total_win = payload["windowCourse"] + payload["windowProject"]
    print(
        f"Synced {total_win} commits in 26w ({payload['windowCourse']} course, "
        f"{payload['windowProject']} project) | streak {payload['streak']}d (best {payload['bestStreak']}d)",
        file=sys.stderr,
    )
    for c in payload["courses"]:
        print(f"  {c['repo']:<18} {c['done']:>2}/{c['total']:<2}  {c['status']}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
