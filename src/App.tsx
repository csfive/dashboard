import { Fragment, useEffect, useMemo, useState } from "react";
import Code from "kubai-icons-react/icons/code";
import Cpu from "kubai-icons-react/icons/cpu";
import Folder from "kubai-icons-react/icons/folder";
import Gamepad from "kubai-icons-react/icons/gamepad";
import Languages from "kubai-icons-react/line/icons/languages";
import Moon from "kubai-icons-react/icons/moon";
import Sun from "kubai-icons-react/icons/sun";
import Terminal from "kubai-icons-react/icons/terminal";
import ArrowUpRight from "kubai-icons-react/line/icons/arrow-up-right";
import {
  currentStreak,
  day,
  dayToUtcMs,
  diffDays,
  loadCommits,
  loadCourses,
  localDay,
  longestStreak,
} from "./lib/data";
import type { CommitsPayload, Course, CourseItem, CoursesPayload } from "./lib/data";
import { Tooltip, TooltipProvider, useTooltip } from "./components/Tooltip";
import { detectLocale, getMessages } from "./lib/i18n";

const HEAT_WEEKS = 26;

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
    <svg className="brand-logo" viewBox="8 8 48 48" width="15" height="15" aria-hidden="true">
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
  const props = { size: 19, color, trigger: "parent" as const };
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

function ChevronDown() {
  return (
    <svg
      className="cr-chev"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 4.5L6 7.5L9 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeatGrid({
  days,
  startMs,
  maxDay,
  ariaLabel,
  monthLabel,
  commitTip,
}: {
  days: Record<string, number>;
  startMs: number;
  maxDay: string;
  ariaLabel: string;
  monthLabel: (monthIdx: number) => string;
  commitTip: (dayStr: string, n: number) => string;
}) {
  const { activeTarget, show, toggle, hide, isRecentTouch } = useTooltip();

  const cols: { month: string; cells: ({ key: string; n: number } | null)[] }[] = [];
  let prevMonth = -1;

  for (let col = 0; col < HEAT_WEEKS; col++) {
    const colStart = new Date(startMs + col * 7 * 86400000);
    const m = colStart.getUTCMonth();
    const label = m !== prevMonth ? monthLabel(m) : "";
    prevMonth = m;

    const cells: ({ key: string; n: number } | null)[] = [];
    for (let row = 0; row < 7; row++) {
      const dt = new Date(startMs + (col * 7 + row) * 86400000);
      const key = dt.toISOString().slice(0, 10);
      cells.push(key > maxDay ? null : { key, n: days[key] || 0 });
    }
    cols.push({ month: label, cells });
  }

  return (
    <div
      className="heat-wrap"
      role="img"
      aria-label={ariaLabel}
      onMouseLeave={() => hide()}
    >
      <div className="heat-months">
        {cols.map((c, i) => (
          <span key={i} className={i === HEAT_WEEKS - 1 ? "end" : undefined}>
            {c.month}
          </span>
        ))}
      </div>
      <div className="heat-cols">
        {cols.map((c, ci) => (
          <div key={ci} className="heat-col">
            {c.cells.map((cell, ri) => {
              if (!cell) return <i key={ri} className="hcell empty" />;
              const lv =
                cell.n === 0 ? 0 : cell.n === 1 ? 1 : cell.n <= 3 ? 2 : cell.n <= 6 ? 3 : 4;
              const text = commitTip(cell.key, cell.n);
              const isActive = activeTarget?.dataset.day === cell.key;
              return (
                <i
                  key={ri}
                  data-day={cell.key}
                  className={"hcell" + (lv ? " l" + lv : "") + (isActive ? " active" : "")}
                  onMouseEnter={(e) => {
                    if (!isRecentTouch()) show(e.currentTarget, text, { mono: true });
                  }}
                  onClick={(e) => {
                    if (isRecentTouch()) {
                      e.stopPropagation();
                      toggle(e.currentTarget, text, { mono: true });
                    }
                  }}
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
  return (
    <TooltipProvider>
      <Dashboard />
    </TooltipProvider>
  );
}

function Dashboard() {
  const { show, hide, isRecentTouch } = useTooltip();
  const [locale, setLocale] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("csfive-locale");
      if (saved === "zh" || saved === "en") return saved;
    }
    return detectLocale();
  });
  const t = useMemo(() => getMessages(locale), [locale]);

  const toggleLocale = () => {
    setLocale((prev) => {
      const next = prev === "zh" ? "en" : "zh";
      try {
        window.localStorage.setItem("csfive-locale", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [commitsData, setCommitsData] = useState<CommitsPayload | null>(null);
  const [coursesData, setCoursesData] = useState<CoursesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem("csfive-theme");
        if (saved === "dark" || saved === "light") return saved;
      } catch {
        // ignore storage errors
      }
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
    }
    return "dark";
  });

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem("csfive-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [rhythmScope, setRhythmScope] = useState<"all" | "course">("all");

  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
  }, [t]);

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

  useEffect(() => {
    if (!selectedRepo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRepo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedRepo]);

  const model = useMemo(() => {
    if (!commitsData || !coursesData) return null;

    const commits = commitsData.commits;
    const allEntries = coursesData.courses;
    const syncedDay = day(commitsData.synced_at || coursesData.synced_at);

    const dayCounts: Record<string, number> = {};
    let latestCommitDay: string | null = null;

    for (const c of commits) {
      const d = day(c.date);
      dayCounts[d] = (dayCounts[d] || 0) + 1;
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

    const totalDone = courses.reduce((sum, c) => sum + c.done, 0);
    const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);
    const completionPct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;

    return {
      commits,
      courses,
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

  if (error) return <div className="page state-msg">{error}</div>;
  if (!model || !commitsData) return <div className="page state-msg">{t.loading}</div>;

  const selectedCourse = selectedRepo
    ? model.courses.find((c) => c.repo === selectedRepo) ?? null
    : null;

  const rhythmCommits = selectedRepo
    ? model.commits.filter((c) => c.repo === selectedRepo)
    : rhythmScope === "course"
      ? model.commits.filter((c) => c.group === "course")
      : model.commits;

  const rhythmDays: Record<string, number> = {};
  let rhythmLast30 = 0;
  for (const c of rhythmCommits) {
    const d = day(c.date);
    rhythmDays[d] = (rhythmDays[d] || 0) + 1;
    const age = diffDays(d, model.referenceDay);
    if (age >= 0 && age < 30) rhythmLast30++;
  }

  const rhythmSummary = selectedCourse
    ? t.last30dCourse(selectedCourse.title, rhythmLast30)
    : rhythmScope === "course"
      ? t.last30dCourses(model.last30Course)
      : t.last30d(model.last30Course, model.last30Project);

  const toggleCourse = (repo: string) => {
    setSelectedRepo((prev) => (prev === repo ? null : repo));
  };

  return (
    <div className="page">
      {/* Header */}
      <header className="topbar">
        <div className="brand">
          <BrandLogo />
          <strong>{t.brandMain}</strong>
          <span>{t.brandSub}</span>
        </div>
        <div className="top-actions">
          <Tooltip content={locale === "zh" ? "Switch to English" : "切换到中文"} side="bottom">
            <button
              className="icon-btn"
              data-kubai-trigger
              onClick={toggleLocale}
              aria-label={locale === "zh" ? "Switch to English" : "切换到中文"}
            >
              <Languages size={16} strokeWidth={1.8} color="currentColor" trigger="parent" />
            </button>
          </Tooltip>
          <Tooltip content={t.themeTitle} side="bottom">
            <button
              className="icon-btn"
              data-kubai-trigger
              onClick={toggleTheme}
              aria-label={t.themeAria}
            >
              {theme === "dark" ? (
                <Sun size={16} color="var(--ink)" trigger="parent" />
              ) : (
                <Moon size={16} color="var(--ink)" trigger="parent" />
              )}
            </button>
          </Tooltip>
        </div>
      </header>

      {/* Hero Focal Point */}
      <section className="hero" aria-label={t.overviewAria}>
        <div className="hero-main">
          <div className="hero-figure">
            <span>{model.completionPct}</span>
            <small>%</small>
          </div>
          <div className="hero-meta">
            <div>
              <b className="mono">
                {model.totalDone}/{model.totalLessons}
              </b>
              <span>{t.lessons}</span>
            </div>
            <i className="vsep" aria-hidden="true" />
            <div>
              <b className="mono">{model.streak}</b>
              <span>{t.streakDays}</span>
            </div>
            <i className="vsep" aria-hidden="true" />
            <div>
              <b className="mono">{model.bestStreak}</b>
              <span>{t.bestDays}</span>
            </div>
          </div>
        </div>
        <div className="hero-rule" aria-hidden="true">
          <span style={{ width: `${model.completionPct}%` }} />
        </div>
      </section>

      {/* Core: Architectural Course List */}
      <section className="courses-sec" aria-label={t.coursesAria}>
        <div className="course-list">
          {model.courses.map((course) => {
            const subtitle =
              locale === "en" && course.subtitle_en ? course.subtitle_en : course.subtitle;
            const open = selectedRepo === course.repo;
            const visibleItems = (course.items || []).filter((i) => i.state !== "⏭️");
            const cur = course.current;
            const nextText =
              course.status === "done" ? subtitle : cur ? cur.label : subtitle;

            return (
              <Fragment key={course.repo}>
                <div
                  data-kubai-trigger
                  className={
                    "course-row" +
                    (open ? " open" : "") +
                    (selectedRepo && !open ? " dimmed" : "")
                  }
                  role="button"
                  tabIndex={0}
                  aria-expanded={open}
                  onClick={() => toggleCourse(course.repo)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleCourse(course.repo);
                    }
                  }}
                >
                  <div className="cr-id">
                    <CourseIcon repo={course.repo} status={course.status} />
                    <div className="cr-name-col">
                      <span className="cr-name">{course.title}</span>
                      <span className="cr-status">
                        <i className={"dot " + course.status} />
                        {t.courseStatus(course.status)}
                      </span>
                    </div>
                  </div>

                  <div className="cr-track">
                    <div
                      className="seg-bar"
                      aria-label={t.progressAria(course.title, course.done, course.total)}
                      onMouseLeave={() => hide()}
                    >
                      {visibleItems.map((it, idx) => {
                        const segTip = `${it.index ? it.index + " · " : ""}${it.label} · ${t.itemState(it.state)}`;
                        return (
                          <span
                            key={idx}
                            className={"seg " + segmentState(it, cur, course.status)}
                            onMouseEnter={(e) => {
                              if (!isRecentTouch()) show(e.currentTarget, segTip);
                            }}
                          />
                        );
                      })}
                    </div>
                    <span className="cr-next">{nextText}</span>
                  </div>

                  <div className="cr-frac mono">
                    <b>{course.done}</b>
                    <span>/{course.total}</span>
                    <ChevronDown />
                  </div>
                </div>

                <div
                  className={"syllabus-wrap" + (open ? " open" : "")}
                  aria-hidden={!open}
                >
                  <div className="syllabus">
                    <div className="syl-bar">
                      <span className="syl-sub">{subtitle}</span>
                      <div className="syl-links">
                        {course.notes_url && (
                          <a
                            className="ext-link"
                            data-kubai-trigger
                            href={course.notes_url}
                            target="_blank"
                            rel="noreferrer"
                            tabIndex={open ? 0 : -1}
                          >
                            {t.notes}
                            <ArrowUpRight
                              size={12}
                              strokeWidth={2}
                              color="currentColor"
                              trigger="parent"
                            />
                          </a>
                        )}
                        <a
                          className="ext-link"
                          href={course.repo_url}
                          target="_blank"
                          rel="noreferrer"
                          tabIndex={open ? 0 : -1}
                        >
                          <GitHubMark />
                          {t.repo}
                        </a>
                      </div>
                    </div>

                    <div className="syl-grid">
                      {(course.items || []).map((item, idx) => {
                        const st =
                          item.state === "⏭️"
                            ? "skip"
                            : segmentState(item, course.current, course.status);
                        return (
                          <div key={idx} className={"syl-row" + (st === "skip" ? " skip" : "")}>
                            <i className={"dot " + st} />
                            <span className="syl-idx mono">{item.index || idx}</span>
                            {item.topic_url ? (
                              <a
                                className="syl-name"
                                href={item.topic_url}
                                target="_blank"
                                rel="noreferrer"
                                tabIndex={open ? 0 : -1}
                              >
                                {item.label}
                              </a>
                            ) : (
                              <span className="syl-name">{item.label}</span>
                            )}
                            {item.code_url ? (
                              <a
                                className="syl-code mono"
                                data-kubai-trigger
                                href={item.code_url}
                                target="_blank"
                                rel="noreferrer"
                                tabIndex={open ? 0 : -1}
                              >
                                <Folder size={14} color="currentColor" trigger="parent" />
                                {item.code}
                              </a>
                            ) : (
                              <span className="syl-state">{t.itemState(item.state)}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>
      </section>

      {/* Quiet Full-Width Rhythm */}
      <section className="section rhythm-sec" aria-label={t.rhythmAria}>
        <div className="sec-head">
          <div className="sec-left">
            <span className="sec-title">
              {t.rhythmTitle}
              {selectedCourse ? ` · ${selectedCourse.title}` : ""}
            </span>
          </div>
          <div className="sec-right">
            {!selectedCourse ? (
              <div className="tabs" role="tablist" aria-label={t.scopeAria}>
                <button
                  role="tab"
                  aria-selected={rhythmScope === "all"}
                  className={rhythmScope === "all" ? "on" : ""}
                  onClick={() => setRhythmScope("all")}
                >
                  {t.all}
                </button>
                <button
                  role="tab"
                  aria-selected={rhythmScope === "course"}
                  className={rhythmScope === "course" ? "on" : ""}
                  onClick={() => setRhythmScope("course")}
                >
                  {t.coursesOnly}
                </button>
              </div>
            ) : (
              <button className="text-btn" onClick={() => setSelectedRepo(null)}>
                {t.showAll}
              </button>
            )}
          </div>
        </div>

        <HeatGrid
          days={rhythmDays}
          startMs={model.heatStartMs}
          maxDay={model.referenceDay}
          ariaLabel={t.heatmapAria}
          monthLabel={t.monthLabel}
          commitTip={t.commitTip}
        />

        <div className="rhythm-meta">
          <span className="mono">{rhythmSummary}</span>
          <span className="legend" aria-hidden="true">
            {t.less}
            <i className="hcell" />
            <i className="hcell l1" />
            <i className="hcell l2" />
            <i className="hcell l3" />
            <i className="hcell l4" />
            {t.more}
          </span>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="foot">
        <Tooltip content={t.syncedTip(commitsData.synced_at)} mono tapToToggle>
          <span className="foot-sync">
            {t.syncedLabel} <span className="mono">{localDay(commitsData.synced_at)}</span>
          </span>
        </Tooltip>
        <a
          className="foot-gh ext-link"
          href={`https://github.com/${commitsData.owner}`}
          target="_blank"
          rel="noreferrer"
        >
          <GitHubMark />
          GitHub
        </a>
      </footer>
    </div>
  );
}
