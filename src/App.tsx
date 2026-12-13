import { useEffect, useMemo, useState } from "react";
import Activity from "kubai-icons-react/icons/activity";
import BookStack from "kubai-icons-react/icons/book-stack";
import Code from "kubai-icons-react/icons/code";
import Cpu from "kubai-icons-react/icons/cpu";
import Flag from "kubai-icons-react/icons/flag";
import Flame from "kubai-icons-react/icons/flame";
import Folder from "kubai-icons-react/icons/folder";
import Gamepad from "kubai-icons-react/icons/gamepad";
import GitCommit from "kubai-icons-react/icons/git-commit";
import GraduationCap from "kubai-icons-react/icons/graduation-cap";
import Moon from "kubai-icons-react/icons/moon";
import Notebook from "kubai-icons-react/icons/notebook";
import Sun from "kubai-icons-react/icons/sun";
import Terminal from "kubai-icons-react/icons/terminal";
import ArrowUpRight from "kubai-icons-react/line/icons/arrow-up-right";
import {
  currentStreak,
  day,
  dayToUtcMs,
  diffDays,
  formatDaysAgo,
  itemStateLabel,
  loadCommits,
  loadCourses,
  longestStreak,
  statusLabel,
} from "./lib/data";
import type { CommitsPayload, Course, CourseItem, CoursesPayload } from "./lib/data";

const HEAT_WEEKS = 26;
const MSG_PREFIX_RE = /^(docs|chore|feat|fix|refactor|style|build|test|ci)(\([^)]*\))?:\s*/i;

function cleanCommitMsg(msg: string): string {
  return msg.replace(MSG_PREFIX_RE, "").trim() || msg;
}

function segmentState(item: CourseItem, current: CourseItem | null, courseStatus: Course["status"]) {
  if (item.state === "✅") return "done";
  if (item.state === "🚧") return "active";
  if (item.state === "⏸️") return "paused";
  if (
    courseStatus === "in-progress" &&
    current !== null &&
    item.label === current.label &&
    item.index === current.index
  ) {
    return "active";
  }
  return "todo";
}

function BrandLogo() {
  return (
    <svg className="brand-logo" viewBox="0 0 64 64" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d="M26 8A30 30 0 0 1 56 38H26ZM21 16V38H8Z" />
      <path fill="currentColor" d="M8 44H56L46 56H18Z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.95c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.13v3.16c0 .31.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function CourseIcon({ repo, status }: { repo: string; status: Course["status"] }) {
  const color =
    status === "in-progress"
      ? "var(--amber)"
      : status === "done"
        ? "var(--green)"
        : "var(--muted)";
  const props = { size: 20, color, trigger: "parent" as const };
  switch (repo) {
    case "CS50x":
      return <Cpu {...props} />;
    case "CS50P":
      return <Code {...props} />;
    case "CS50-2D":
      return <Gamepad {...props} />;
    case "missing-semester":
      return <Terminal {...props} />;
    default:
      return <Code {...props} />;
  }
}

function ProjectIcon({ repo }: { repo: string }) {
  const props = { size: 15, color: "var(--muted)", trigger: "parent" as const };
  if (repo === "composing-programs-zh") return <BookStack {...props} />;
  return <Notebook {...props} />;
}

function HeatGrid({
  days,
  startMs,
  maxDay,
}: {
  days: Record<string, number>;
  startMs: number;
  maxDay: string;
}) {
  const cols: { monthLabel: string; cells: ({ key: string; n: number } | null)[] }[] = [];
  let prevMonth = -1;

  for (let col = 0; col < HEAT_WEEKS; col++) {
    const colStart = new Date(startMs + col * 7 * 86400000);
    const m = colStart.getUTCMonth();
    const monthLabel = m !== prevMonth ? `${m + 1}月` : "";
    prevMonth = m;

    const cells: ({ key: string; n: number } | null)[] = [];
    for (let row = 0; row < 7; row++) {
      const dt = new Date(startMs + (col * 7 + row) * 86400000);
      const key = dt.toISOString().slice(0, 10);
      cells.push(key > maxDay ? null : { key, n: days[key] || 0 });
    }
    cols.push({ monthLabel, cells });
  }

  return (
    <div className="heat-wrap" role="img" aria-label="近半年学习提交热力图">
      <div className="heat-months">
        {cols.map((c, i) => (
          <span key={i}>{c.monthLabel}</span>
        ))}
      </div>
      <div className="heat-cols">
        {cols.map((c, ci) => (
          <div key={ci} className="heat-col">
            {c.cells.map((cell, ri) => {
              if (!cell) return <i key={ri} className="hcell empty" />;
              const lv =
                cell.n === 0 ? 0 : cell.n === 1 ? 1 : cell.n <= 3 ? 2 : cell.n <= 6 ? 3 : 4;
              return (
                <i
                  key={ri}
                  className={"hcell" + (lv ? " l" + lv : "")}
                  title={`${cell.key} · ${cell.n} 次提交`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [commitsData, setCommitsData] = useState<CommitsPayload | null>(null);
  const [coursesData, setCoursesData] = useState<CoursesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark"
  );
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [rhythmScope, setRhythmScope] = useState<"all" | "course">("all");
  const [logMode, setLogMode] = useState<"milestone" | "all">("milestone");
  const [showAllLogs, setShowAllLogs] = useState(false);

  useEffect(() => {
    Promise.all([loadCommits(), loadCourses()])
      .then(([commits, courses]) => {
        setCommitsData(commits);
        setCoursesData(courses);
      })
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const model = useMemo(() => {
    if (!commitsData || !coursesData) return null;

    const commits = commitsData.commits;
    const allEntries = coursesData.courses;
    const syncedDay = day(commitsData.synced_at || coursesData.synced_at);

    const dayCounts: Record<string, number> = {};
    const repoCount = new Map<string, number>();
    const repoLast = new Map<string, string>();
    let latestCommitDay: string | null = null;

    for (const c of commits) {
      const d = day(c.date);
      dayCounts[d] = (dayCounts[d] || 0) + 1;
      repoCount.set(c.repo, (repoCount.get(c.repo) || 0) + 1);
      if (!repoLast.has(c.repo) || d > repoLast.get(c.repo)!) repoLast.set(c.repo, d);
      if (!latestCommitDay || d > latestCommitDay) latestCommitDay = d;
    }

    const referenceDay = latestCommitDay && latestCommitDay > syncedDay ? latestCommitDay : syncedDay;
    const refMs = dayToUtcMs(referenceDay);
    const dowMon = (new Date(refMs).getUTCDay() + 6) % 7;
    const heatStartMs = refMs - dowMon * 86400000 - (HEAT_WEEKS - 1) * 7 * 86400000;

    let last30Course = 0;
    let last30Project = 0;
    for (const c of commits) {
      const age = diffDays(day(c.date), referenceDay);
      if (age >= 0 && age < 30) {
        if (c.group === "course") last30Course++;
        else last30Project++;
      }
    }

    const statusOrder: Record<Course["status"], number> = {
      "in-progress": 0,
      paused: 1,
      "not-started": 2,
      done: 3,
      project: 4,
      unknown: 5,
    };

    const courses = allEntries
      .filter((c) => c.group === "course")
      .sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
    const projects = allEntries.filter((c) => c.group === "project");
    const repoTitles = new Map(allEntries.map((c) => [c.repo, c.title]));

    const totalDone = courses.reduce((sum, c) => sum + c.done, 0);
    const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);
    const completionPct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;

    return {
      commits,
      courses,
      projects,
      repoTitles,
      repoCount,
      repoLast,
      syncedDay,
      referenceDay,
      heatStartMs,
      totalDone,
      totalLessons,
      completionPct,
      last30Course,
      last30Project,
      streak: currentStreak(dayCounts, referenceDay),
      bestStreak: longestStreak(Object.keys(dayCounts).sort()),
    };
  }, [commitsData, coursesData]);

  if (error) return <div className="shell muted-note">{error}</div>;
  if (!model || !commitsData) return <div className="shell muted-note">加载中…</div>;

  const selectedCourse = selectedRepo
    ? model.courses.find((c) => c.repo === selectedRepo) ?? null
    : null;

  const rhythmCommits = selectedRepo
    ? model.commits.filter((c) => c.repo === selectedRepo)
    : rhythmScope === "course"
      ? model.commits.filter((c) => c.group === "course")
      : model.commits;

  const rhythmDays: Record<string, number> = {};
  for (const c of rhythmCommits) {
    const d = day(c.date);
    rhythmDays[d] = (rhythmDays[d] || 0) + 1;
  }

  const scopedCommits = selectedRepo
    ? model.commits.filter((c) => c.repo === selectedRepo)
    : model.commits;
  const visibleLogs =
    logMode === "milestone" ? scopedCommits.filter((c) => c.is_milestone) : scopedCommits;
  const logSlice = showAllLogs ? visibleLogs.slice(0, 20) : visibleLogs.slice(0, 6);

  const toggleCourse = (repo: string) => {
    setSelectedRepo((prev) => (prev === repo ? null : repo));
    setShowAllLogs(false);
  };

  return (
    <div className="shell">
      {/* Minimal Header */}
      <header className="topbar">
        <div className="brand">
          <BrandLogo />
          <strong>CS Five</strong>
          <span>自学看板</span>
        </div>

        <div className="top-summary">
          <span className="summary-item">
            <GraduationCap size={16} color="var(--green)" trigger="none" />
            <b>
              {model.totalDone}/{model.totalLessons}
            </b>{" "}
            章节 · {model.completionPct}%
          </span>
          <span className="sep" aria-hidden="true" />
          <span className="summary-item">
            <Flame size={15} color="var(--amber)" trigger="none" />
            连续 <b>{model.streak}</b> 天
          </span>
          <button
            className="theme-btn"
            data-kubai-trigger
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="切换浅色或深色主题"
            title="切换主题"
          >
            {theme === "dark" ? (
              <Sun size={16} color="var(--ink)" trigger="parent" />
            ) : (
              <Moon size={16} color="var(--ink)" trigger="parent" />
            )}
          </button>
        </div>
      </header>

      {/* Primary Focal Point: 2x2 Course Grid */}
      <section aria-label="在学课程">
        <div className="course-grid">
          {model.courses.map((course) => {
            const active = selectedRepo === course.repo;
            const visibleItems = (course.items || []).filter((i) => i.state !== "⏭️");
            const cur = course.current;
            const nextLabel =
              course.status === "done"
                ? "全部章节已完成"
                : cur
                  ? `${
                      course.status === "paused"
                        ? "暂停于"
                        : cur.state === "🚧"
                          ? "进行中"
                          : "下一节"
                    } · ${cur.label}`
                  : statusLabel(course.status);

            return (
              <div
                key={course.repo}
                data-kubai-trigger
                className={
                  "course-card" +
                  ` st-${course.status}` +
                  (active ? " selected" : "") +
                  (selectedRepo && !active ? " dimmed" : "")
                }
                role="button"
                tabIndex={0}
                aria-expanded={active}
                onClick={() => toggleCourse(course.repo)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleCourse(course.repo);
                  }
                }}
              >
                <div className="cc-top">
                  <div className="cc-title-wrap">
                    <CourseIcon repo={course.repo} status={course.status} />
                    <h2>{course.title}</h2>
                    <span className={"badge st-" + course.status}>
                      <i />
                      {statusLabel(course.status)}
                    </span>
                  </div>
                  <span className="cc-frac">
                    <b>{course.done}</b>/{course.total}
                  </span>
                </div>

                <div
                  className="seg-bar"
                  aria-label={`${course.title} 进度 ${course.done}/${course.total}`}
                >
                  {visibleItems.map((it, idx) => (
                    <span
                      key={idx}
                      className={"seg " + segmentState(it, cur, course.status)}
                      title={`${it.index ? it.index + " · " : ""}${it.label} · ${itemStateLabel(it.state)}`}
                    />
                  ))}
                </div>

                <div className="cc-foot">
                  <span className="cc-next" title={nextLabel}>
                    {nextLabel}
                  </span>
                  <span className="cc-links" onClick={(e) => e.stopPropagation()}>
                    {cur?.topic_url && (
                      <a
                        className="ext-link"
                        data-kubai-trigger
                        href={cur.topic_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        课程
                        <ArrowUpRight size={13} strokeWidth={2} color="currentColor" trigger="parent" />
                      </a>
                    )}
                    {course.notes_url && (
                      <a
                        className="ext-link"
                        data-kubai-trigger
                        href={course.notes_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        笔记
                        <ArrowUpRight size={13} strokeWidth={2} color="currentColor" trigger="parent" />
                      </a>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Expanded Syllabus Panel */}
        {selectedCourse && (
          <div className="syllabus-panel">
            <div className="sp-head">
              <div className="sp-title">
                <CourseIcon repo={selectedCourse.repo} status={selectedCourse.status} />
                <b>{selectedCourse.title}</b>
                <span>{selectedCourse.subtitle}</span>
              </div>
              <div className="sp-actions">
                {selectedCourse.notes_url && (
                  <a
                    className="ext-link"
                    data-kubai-trigger
                    href={selectedCourse.notes_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    笔记
                    <ArrowUpRight size={13} strokeWidth={2} color="currentColor" trigger="parent" />
                  </a>
                )}
                <a
                  className="icon-link"
                  href={selectedCourse.repo_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <GitHubMark />
                  GitHub
                </a>
                <button
                  onClick={() => {
                    setSelectedRepo(null);
                    setShowAllLogs(false);
                  }}
                >
                  收起
                </button>
              </div>
            </div>

            <div className="sp-list">
              {(selectedCourse.items || []).map((item, idx) => {
                const st =
                  item.state === "⏭️"
                    ? "skip"
                    : segmentState(item, selectedCourse.current, selectedCourse.status);
                return (
                  <div key={idx} className={"sp-row" + (st === "skip" ? " skip" : "")}>
                    <i className={"sp-dot " + st} />
                    <span className="sp-idx">{item.index || idx}</span>
                    {item.topic_url ? (
                      <a
                        className="sp-name"
                        href={item.topic_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <span className="sp-name">{item.label}</span>
                    )}
                    {item.code_url ? (
                      <a
                        className="sp-code"
                        data-kubai-trigger
                        href={item.code_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Folder size={15} color="currentColor" trigger="parent" />
                        {item.code}
                      </a>
                    ) : (
                      <span className="sp-state">{itemStateLabel(item.state)}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Secondary Row: 6-Month Rhythm + Clean Milestones */}
      <section className="lower-grid">
        <div className="panel rhythm-panel">
          <div className="panel-head">
            <h3>
              <Activity size={16} color="var(--green)" trigger="none" />
              学习节奏
              {selectedCourse ? <span>{selectedCourse.title}</span> : <span>近半年</span>}
            </h3>
            {!selectedCourse ? (
              <div className="tabs" role="tablist" aria-label="热力图范围">
                <button
                  role="tab"
                  aria-selected={rhythmScope === "all"}
                  className={rhythmScope === "all" ? "on" : ""}
                  onClick={() => setRhythmScope("all")}
                >
                  全部
                </button>
                <button
                  role="tab"
                  aria-selected={rhythmScope === "course"}
                  className={rhythmScope === "course" ? "on" : ""}
                  onClick={() => setRhythmScope("course")}
                >
                  仅课程
                </button>
              </div>
            ) : (
              <button className="clear-btn" onClick={() => setSelectedRepo(null)}>
                清除筛选 ✕
              </button>
            )}
          </div>

          <HeatGrid
            days={rhythmDays}
            startMs={model.heatStartMs}
            maxDay={model.referenceDay}
          />

          <div className="rhythm-foot">
            <span>
              近 30 天：课程 <b>{model.last30Course}</b> · 项目 <b>{model.last30Project}</b> · 最长{" "}
              <b>{model.bestStreak}</b> 天
            </span>
            <span className="legend" aria-hidden="true">
              少 <i className="hcell" />
              <i className="hcell l1" />
              <i className="hcell l2" />
              <i className="hcell l3" />
              <i className="hcell l4" /> 多
            </span>
          </div>
        </div>

        <div className="panel log-panel">
          <div className="panel-head">
            <h3>
              {logMode === "milestone" ? (
                <Flag size={15} color="var(--amber)" trigger="none" />
              ) : (
                <GitCommit size={16} color="var(--muted)" trigger="none" />
              )}
              近期动态
              {selectedCourse && <span>{selectedCourse.title}</span>}
            </h3>
            <div className="tabs" role="tablist" aria-label="动态筛选">
              <button
                role="tab"
                aria-selected={logMode === "milestone"}
                className={logMode === "milestone" ? "on" : ""}
                onClick={() => {
                  setLogMode("milestone");
                  setShowAllLogs(false);
                }}
              >
                里程碑
              </button>
              <button
                role="tab"
                aria-selected={logMode === "all"}
                className={logMode === "all" ? "on" : ""}
                onClick={() => {
                  setLogMode("all");
                  setShowAllLogs(false);
                }}
              >
                全部
              </button>
            </div>
          </div>

          {visibleLogs.length === 0 ? (
            <div className="log-empty">
              <span>暂无里程碑</span>
              {logMode === "milestone" && scopedCommits.length > 0 && (
                <button onClick={() => setLogMode("all")}>
                  查看全部 {scopedCommits.length} 条提交
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="log-list">
                {logSlice.map((c) => (
                  <a
                    key={c.repo + c.sha}
                    className="log-item"
                    href={`https://github.com/${commitsData.owner}/${c.repo}/commit/${c.sha}`}
                    target="_blank"
                    rel="noreferrer"
                    title={`${day(c.date)} · ${c.msg}`}
                  >
                    <span className="li-date">{day(c.date).slice(5)}</span>
                    <span className={"li-repo" + (c.group === "course" ? " course" : "")}>
                      {model.repoTitles.get(c.repo) || c.repo}
                    </span>
                    <span className="li-msg">{cleanCommitMsg(c.msg)}</span>
                  </a>
                ))}
              </div>
              {visibleLogs.length > 6 && (
                <button
                  className="more-link"
                  onClick={() => setShowAllLogs((v) => !v)}
                >
                  {showAllLogs ? "收起" : `展开更多（共 ${visibleLogs.length} 条）`}
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Quiet Footer with Long-Term Projects */}
      <footer className="foot">
        <div className="foot-projects">
          <span className="foot-label">长期项目</span>
          {model.projects.map((p) => {
            const last = model.repoLast.get(p.repo);
            const ago = last ? diffDays(last, model.referenceDay) : null;
            return (
              <a
                key={p.repo}
                data-kubai-trigger
                href={p.notes_url || p.repo_url}
                target="_blank"
                rel="noreferrer"
                className="proj-pill"
                title={`${p.subtitle} · ${formatDaysAgo(ago)}`}
              >
                <ProjectIcon repo={p.repo} />
                {p.title}
                <span>{model.repoCount.get(p.repo) || 0}</span>
              </a>
            );
          })}
        </div>
        <div className="foot-meta">
          <span>同步于 {model.syncedDay}</span>
          <a
            className="icon-link"
            href={`https://github.com/${commitsData.owner}`}
            target="_blank"
            rel="noreferrer"
          >
            <GitHubMark />
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
