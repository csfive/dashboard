"""Unit tests for scripts/sync_data.py."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import sync_data as sd  # noqa: E402


SAMPLE_CS50X_README = """# Harvard CS50x

哈佛 [CS50x](https://cs50.harvard.edu/x/) 个人作业代码，配套笔记见 [CS Five](https://csfive.org/cs50x/)。

## 进度

| 周 | 主题 | 作业 | 代码 | 状态 |
| --- | --- | --- | --- | --- |
| 0 | [Scratch](https://cs50.harvard.edu/x/weeks/0/) | [Pset 0](https://cs50.harvard.edu/x/psets/0/) | — | ⏭️ |
| 1 | [C](https://cs50.harvard.edu/x/weeks/1/) | [Pset 1](https://cs50.harvard.edu/x/psets/1/) | [01-c](./01-c) | ✅ |
| 2 | [Arrays](https://cs50.harvard.edu/x/weeks/2/) | [Pset 2](https://cs50.harvard.edu/x/psets/2/) | [02-arrays](./02-arrays) | ✅ |
| ✦ | [Final Project](https://cs50.harvard.edu/x/project/) | — | — | ⏸️ |
"""

SAMPLE_MS_README = """# MIT Missing Semester

配套笔记见 [CS Five](https://csfive.org/missing-semester/)。

| 讲 | 主题 | 练习 | 解答 | 状态 |
| --- | --- | --- | --- | --- |
| 0 | [Course Overview + Shell](https://missing.csail.mit.edu/2026/course-shell/) | [Exercises](https://missing.csail.mit.edu/2026/course-shell/#exercises) | [0-course-shell](./0-course-shell) | ✅ |
| 1 | [Command-line Environment](https://missing.csail.mit.edu/2026/command-line-environment/) | [Exercises](https://missing.csail.mit.edu/2026/command-line-environment/#exercises) | — | ⬜ |
"""

SAMPLE_DONE_README = """# Mini Course

| 周 | 主题 | 作业 | 代码 | 状态 |
| --- | --- | --- | --- | --- |
| 0 | [Intro](https://example.com/0) | — | [00](./00) | ✅ |
"""


def test_parse_readme_handles_skipped_and_links():
    spec = sd.RepoSpec("CS50x", "CS50x", "course", "CS50x", "https://csfive.org/cs50x/")
    summary = sd.summarize_course(spec, SAMPLE_CS50X_README, stars=42)

    assert summary["done"] == 2
    assert summary["skipped"] == 1
    assert summary["total"] == 3  # excludes skipped Scratch
    assert summary["stars"] == 42
    assert summary["status"] == "paused"
    assert summary["current"]["label"] == "Final Project"
    assert summary["notes_url"] == "https://csfive.org/cs50x/"

    c_item = summary["items"][1]
    assert c_item["index"] == "1"
    assert c_item["code"] == "01-c"
    assert c_item["code_url"] == "https://github.com/csfive/CS50x/tree/main/01-c"
    assert c_item["topic_url"] == "https://cs50.harvard.edu/x/weeks/1/"


def test_summarize_course_in_progress_and_done():
    ms_spec = sd.RepoSpec(
        "missing-semester", "Missing Semester", "course", "missing-semester", "https://csfive.org/missing-semester/"
    )
    ms = sd.summarize_course(ms_spec, SAMPLE_MS_README)
    assert ms["done"] == 1
    assert ms["total"] == 2
    assert ms["status"] == "in-progress"
    assert ms["current"]["label"] == "Command-line Environment"

    done_spec = sd.RepoSpec("mini", "Mini", "course", "mini", "https://csfive.org/")
    done = sd.summarize_course(done_spec, SAMPLE_DONE_README)
    assert done["status"] == "done"
    assert done["current"] is None


def test_is_personal_author_filters_bots_and_others():
    assert sd.is_personal_author("mancuoj")
    assert sd.is_personal_author("Mancuoj")
    assert sd.is_personal_author("clcs")
    assert not sd.is_personal_author("dependabot[bot]")
    assert not sd.is_personal_author("renovate[bot]")
    assert not sd.is_personal_author("Congwen-Wang")
    assert not sd.is_personal_author("")


def test_compute_streaks_cross_year_and_broken_streak():
    # Active streak crossing year boundary (Dec 30, Dec 31, Jan 1)
    days = {"2025-12-30", "2025-12-31", "2026-01-01"}
    assert sd.compute_streaks(days, "2026-01-01") == (3, 3)

    # Still active on next day (committed yesterday)
    assert sd.compute_streaks(days, "2026-01-02") == (3, 3)

    # Broken after a full missed day
    assert sd.compute_streaks(days, "2026-01-03") == (0, 3)

    # Empty set
    assert sd.compute_streaks(set(), "2026-01-03") == (0, 0)


def test_is_milestone_commit():
    assert sd.is_milestone_commit("course", "feat(01-c): add mario and credit solutions")
    assert not sd.is_milestone_commit("course", "chore: align makefile flags")
    assert not sd.is_milestone_commit("course", "docs: align README intro")
    assert sd.is_milestone_commit("project", "docs(cs50x): add pointers guide")
    assert sd.is_milestone_commit("project", "docs(cs50p): add core Python notes and refine CS50x titles")
    assert not sd.is_milestone_commit("project", "docs(cs50x): refine wording")
    assert not sd.is_milestone_commit("project", "Merge pull request #88 from csfive/notes-trim")
    assert not sd.is_milestone_commit("project", "feat(theme): adjust dark mode tokens")
    assert sd.is_milestone_commit("project", "feat(pytutor): replace iframe with native SVG diagram")


def test_to_utc_iso_normalizes_offset():
    assert sd.to_utc_iso("2026-12-13T19:56:50+08:00") == "2026-12-13T11:56:50Z"
    assert sd.to_utc_iso("2026-12-08T15:11:53Z") == "2026-12-08T15:11:53Z"
