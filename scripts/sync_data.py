#!/usr/bin/env python3
"""Sync CS Five course progress and personal commit history into public/data/.

Reads local sibling repos under ../ by default (fast, offline-friendly), and
falls back to GitHub REST API / raw.githubusercontent.com when running in CI or
when a local repo is absent.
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
DEFAULT_AUTHORS = ("mancuoj", "clcs")

VALID_STATES = ("✅", "🚧", "⏸️", "⬜", "⏭️")


@dataclass(frozen=True)
class RepoSpec:
    repo: str
    title: str
    group: str  # "course" | "project"
    local_dir: str
    notes_url: str
    subtitle: str = ""


TRACKED_REPOS: tuple[RepoSpec, ...] = (
    RepoSpec(
        repo="CS50x",
        title="CS50x",
        group="course",
        local_dir="CS50x",
        notes_url="https://csfive.org/cs50x/",
        subtitle="计算机科学导论",
    ),
    RepoSpec(
        repo="CS50P",
        title="CS50P",
        group="course",
        local_dir="CS50P",
        notes_url="https://csfive.org/cs50p/",
        subtitle="Python 编程导论",
    ),
    RepoSpec(
        repo="CS50-2D",
        title="CS50 2D",
        group="course",
        local_dir="CS50-2D",
        notes_url="https://csfive.org/cs50-2d/",
        subtitle="2D 游戏开发导论",
    ),
    RepoSpec(
        repo="missing-semester",
        title="Missing Semester",
        group="course",
        local_dir="missing-semester",
        notes_url="https://csfive.org/missing-semester/",
        subtitle="计算机教育中缺失的一课",
    ),
    RepoSpec(
        repo="composing-programs-zh",
        title="Composing Programs",
        group="project",
        local_dir="composing-programs-zh",
        notes_url="https://composingprograms.csfive.org/",
        subtitle="SICP Python 中文版",
    ),
    RepoSpec(
        repo="home",
        title="CS Five 笔记站",
        group="project",
        local_dir="csfive-home",
        notes_url="https://csfive.org/",
        subtitle="自学指北与课程笔记",
    ),
)

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "public" / "data"

MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
CSFIVE_LINK_RE = re.compile(r"https://csfive\.org/[^\s)\]>]+")
CONVENTIONAL_RE = re.compile(
    r"^(?P<type>[a-zA-Z]+)(?:\((?P<scope>[^)]+)\))?!?:\s*(?P<desc>.+)$"
)
COURSE_DOC_SCOPES = {
    "cs50x",
    "cs50p",
    "cs50-2d",
    "cs50g",
    "ms",
    "missing-semester",
    "classic",
    "3ed",
}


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


def summarize_course(
    spec: RepoSpec,
    md: str | None,
    owner: str = OWNER,
    stars: int | None = None,
    subtitle: str | None = None,
) -> dict[str, Any]:
    repo_url = f"https://github.com/{owner}/{spec.repo}"
    resolved_subtitle = subtitle or spec.subtitle
    if spec.group == "project":
        return {
            "repo": spec.repo,
            "title": spec.title,
            "subtitle": resolved_subtitle,
            "group": "project",
            "repo_url": repo_url,
            "notes_url": spec.notes_url,
            "stars": stars,
            "items": None,
            "done": 0,
            "total": 0,
            "skipped": 0,
            "current": None,
            "status": "project",
        }

    if md is None:
        return {
            "repo": spec.repo,
            "title": spec.title,
            "subtitle": resolved_subtitle,
            "group": "course",
            "repo_url": repo_url,
            "notes_url": spec.notes_url,
            "stars": stars,
            "items": [],
            "done": 0,
            "total": 0,
            "skipped": 0,
            "current": None,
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

    return {
        "repo": spec.repo,
        "title": spec.title,
        "subtitle": resolved_subtitle,
        "group": "course",
        "repo_url": repo_url,
        "notes_url": extract_notes_url(md, spec.notes_url),
        "stars": stars,
        "items": items,
        "done": done,
        "total": total,
        "skipped": skipped,
        "current": current,
        "status": status,
    }


def is_personal_author(
    author: str, expected: tuple[str, ...] | list[str] | str = DEFAULT_AUTHORS
) -> bool:
    """Keep only commits authored by the target user(s), excluding all bots."""
    clean = author.strip().lower()
    if not clean or "[bot]" in clean:
        return False
    allowed = (expected,) if isinstance(expected, str) else expected
    return clean in {a.strip().lower() for a in allowed}


def is_milestone_commit(group: str, msg: str) -> bool:
    """Classify commits that represent substantive learning or content milestones."""
    text = msg.strip()
    lower = text.lower()
    if not text or lower.startswith(("merge ", "revert")):
        return False

    match = CONVENTIONAL_RE.match(text)
    if not match:
        return False

    ctype = match.group("type").lower()
    scope = (match.group("scope") or "").strip().lower()
    desc = match.group("desc").strip().lower()

    if group == "course":
        return ctype == "feat"

    # Long-term projects (notes site & translation book)
    if ctype == "feat":
        if scope in ("theme", "seo") or "scrollbar" in desc or "theme" in desc:
            return False
        return True

    if ctype == "docs":
        if desc.startswith(("add ", "complete ", "write ", "retranslate ", "import ")):
            if scope in COURSE_DOC_SCOPES:
                return True
            return any(k in desc for k in ("guide", "note", "notes", "chapter", "outline", "roadmap"))
        return False

    return False


def to_utc_iso(raw_date: str) -> str:
    """Normalize any ISO-8601 timestamp into UTC YYYY-MM-DDTHH:MM:SSZ."""
    parsed = datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
    return parsed.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def compute_streaks(day_strings: set[str], reference_day: str) -> tuple[int, int]:
    """Return (current_streak, longest_streak) relative to reference_day.

    Current streak stays active if the user committed on reference_day or
    reference_day - 1 day; once a full day is missed, current_streak is 0.
    """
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


def read_local_commits(
    spec: RepoSpec, sibling_root: Path, authors: tuple[str, ...]
) -> list[dict[str, Any]]:
    repo_dir = sibling_root / spec.local_dir
    if not (repo_dir / ".git").exists():
        return []
    proc = subprocess.run(
        ["git", "-C", str(repo_dir), "log", "--format=%h%x1f%aI%x1f%an%x1f%s"],
        capture_output=True,
        text=True,
        check=True,
    )
    out: list[dict[str, Any]] = []
    for line in proc.stdout.splitlines():
        parts = line.split("\x1f", 3)
        if len(parts) != 4:
            continue
        sha, raw_date, committer, msg = parts
        if not is_personal_author(committer, authors):
            continue
        out.append(
            {
                "repo": spec.repo,
                "group": spec.group,
                "sha": sha,
                "date": to_utc_iso(raw_date),
                "author": committer.strip(),
                "msg": msg.strip(),
                "is_milestone": is_milestone_commit(spec.group, msg),
            }
        )
    return out


def read_github_commits(
    spec: RepoSpec, owner: str, authors: tuple[str, ...], max_pages: int = 10
) -> list[dict[str, Any]]:
    seen: set[str] = set()
    out: list[dict[str, Any]] = []
    for author in authors:
        for page in range(1, max_pages + 1):
            qs = urllib.parse.urlencode({"author": author, "per_page": 100, "page": page})
            url = f"https://api.github.com/repos/{owner}/{spec.repo}/commits?{qs}"
            req = urllib.request.Request(url, headers=_github_headers())
            try:
                with urllib.request.urlopen(req, timeout=20) as resp:
                    rows = json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as exc:
                print(
                    f"warn: GitHub commits fetch failed for {spec.repo} ({author}): {exc}",
                    file=sys.stderr,
                )
                break
            if not rows:
                break
            for row in rows:
                sha = row["sha"][:7]
                if sha in seen:
                    continue
                commit_info = row.get("commit", {})
                author_info = commit_info.get("author") or {}
                login = (row.get("author") or {}).get("login") or author_info.get("name") or ""
                if not is_personal_author(login, authors):
                    continue
                raw_date = author_info.get("date")
                msg = (commit_info.get("message") or "").splitlines()[0].strip()
                if not raw_date or not msg:
                    continue
                seen.add(sha)
                out.append(
                    {
                        "repo": spec.repo,
                        "group": spec.group,
                        "sha": sha,
                        "date": to_utc_iso(raw_date),
                        "author": login,
                        "msg": msg,
                        "is_milestone": is_milestone_commit(spec.group, msg),
                    }
                )
            if len(rows) < 100:
                break
    return out


def extract_subtitle_from_description(description: str | None) -> str:
    """Extract the subtitle after the middot (`·`) in a GitHub repo description."""
    if not description or "·" not in description:
        return ""
    return description.rsplit("·", 1)[1].strip()


def read_github_repo_meta(owner: str, repo: str) -> tuple[int | None, str | None]:
    url = f"https://api.github.com/repos/{owner}/{repo}"
    req = urllib.request.Request(url, headers=_github_headers())
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            info = json.loads(resp.read().decode("utf-8"))
            count = info.get("stargazers_count")
            stars = int(count) if isinstance(count, int) else None
            desc = info.get("description")
            description = desc.strip() if isinstance(desc, str) else None
            return stars, description
    except Exception as exc:
        print(f"warn: fetch repo meta for {repo} failed: {exc}", file=sys.stderr)
        return None, None


def load_previous_meta(out_dir: Path) -> dict[str, tuple[int | None, str]]:
    path = out_dir / "courses.json"
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        out: dict[str, tuple[int | None, str]] = {}
        for c in data.get("courses", []):
            repo = c.get("repo")
            if not isinstance(repo, str):
                continue
            stars = c["stars"] if isinstance(c.get("stars"), int) else None
            subtitle = c["subtitle"].strip() if isinstance(c.get("subtitle"), str) else ""
            out[repo] = (stars, subtitle)
        return out
    except Exception:
        return {}


def sync(
    *,
    source: str = "auto",
    sibling_root: Path | None = None,
    out_dir: Path = DATA_DIR,
    owner: str = OWNER,
    authors: tuple[str, ...] = DEFAULT_AUTHORS,
    now_utc: datetime | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    sibling = sibling_root or ROOT.parent
    synced_at = (now_utc or datetime.now(timezone.utc)).strftime("%Y-%m-%dT%H:%M:%SZ")
    prev_meta = load_previous_meta(out_dir)

    courses: list[dict[str, Any]] = []
    commits: list[dict[str, Any]] = []

    effective_source = "github" if (source == "auto" and os.environ.get("GITHUB_ACTIONS")) else source

    for spec in TRACKED_REPOS:
        md = read_readme(spec, effective_source, sibling, owner=owner) if spec.group == "course" else None
        prev_stars, prev_subtitle = prev_meta.get(spec.repo, (None, ""))
        if effective_source != "local":
            stars, description = read_github_repo_meta(owner, spec.repo)
        else:
            stars, description = prev_stars, None
        if stars is None:
            stars = prev_stars
        if spec.group == "course":
            subtitle = extract_subtitle_from_description(description) or prev_subtitle or spec.subtitle
        else:
            subtitle = spec.subtitle
        courses.append(summarize_course(spec, md, owner=owner, stars=stars, subtitle=subtitle))

        repo_commits: list[dict[str, Any]] = []
        if effective_source in ("local", "auto") and (sibling / spec.local_dir / ".git").exists():
            repo_commits = read_local_commits(spec, sibling, authors=authors)
        elif effective_source != "local":
            repo_commits = read_github_commits(spec, owner=owner, authors=authors)
        commits.extend(repo_commits)

    commits.sort(key=lambda c: c["date"], reverse=True)

    courses_payload = {
        "owner": owner,
        "synced_at": synced_at,
        "courses": courses,
    }
    commits_payload = {
        "owner": owner,
        "author": ",".join(authors),
        "synced_at": synced_at,
        "commits": commits,
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "courses.json").write_text(
        json.dumps(courses_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (out_dir / "commits.json").write_text(
        json.dumps(commits_payload, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    return courses_payload, commits_payload


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync CS Five courses and personal commits.")
    parser.add_argument(
        "--source",
        choices=("auto", "local", "github"),
        default="auto",
        help="Data source mode (default: auto).",
    )
    parser.add_argument(
        "--authors",
        default=",".join(DEFAULT_AUTHORS),
        help="Comma-separated commit authors to keep.",
    )
    args = parser.parse_args(argv)
    authors = tuple(a.strip() for a in args.authors.split(",") if a.strip()) or DEFAULT_AUTHORS

    courses_payload, commits_payload = sync(source=args.source, authors=authors)
    commits = commits_payload["commits"]
    ref_day = commits_payload["synced_at"][:10]
    cur_streak, max_streak = compute_streaks({c["date"][:10] for c in commits}, ref_day)
    milestones = sum(1 for c in commits if c["is_milestone"])

    print(
        f"Synced {len(commits)} commits ({milestones} milestones) for {','.join(authors)} "
        f"| streak {cur_streak}d (best {max_streak}d)",
        file=sys.stderr,
    )
    for c in courses_payload["courses"]:
        if c["group"] == "course":
            print(f"  {c['repo']:<18} {c['done']:>2}/{c['total']:<2}  {c['status']}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
