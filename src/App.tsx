import { useEffect, useMemo, useState } from "react";
import Code from "kubai-icons-react/icons/code";
import Cpu from "kubai-icons-react/icons/cpu";
import Folder from "kubai-icons-react/icons/folder";
import Gamepad from "kubai-icons-react/icons/gamepad";
import Moon from "kubai-icons-react/icons/moon";
import Sun from "kubai-icons-react/icons/sun";
import Terminal from "kubai-icons-react/icons/terminal";
import ArrowUpRight from "kubai-icons-react/line/icons/arrow-up-right";
import Languages from "kubai-icons-react/line/icons/languages";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "./components/ui/collapsible";
import { Tabs, TabsList, TabsTab } from "./components/ui/tabs";
import {
  Tooltip,
  TooltipCreateHandle,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "./components/ui/tooltip";
import {
  currentStreak,
  day,
  dayToUtcMs,
  loadCommits,
  loadCourses,
  localDay,
  longestStreak,
  type CommitsPayload,
  type Course,
  type CourseItem,
  type CoursesPayload,
} from "./lib/data";
import { detectLocale, getMessages } from "./lib/i18n";
import { cn } from "./lib/utils";

const HEAT_WEEKS = 26;

type TipPayload = {
  text: string;
  side?: "top" | "bottom";
  mono?: boolean;
};

const tipHandle = TooltipCreateHandle<TipPayload>();

function BrandLogo() {
  return (
    <svg
      className="block shrink-0 self-center -translate-y-[0.5px]"
      width="18"
      height="18"
      viewBox="8 8 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path d="M27 11 L43 11 A18 28 0 0 1 43 39 L27 39 Z" fill="currentColor" />
      <path d="M12 39 L23 19 L23 39 Z" fill="currentColor" />
      <path d="M10 44 L54 44 L46 54 L18 54 Z" fill="currentColor" />
    </svg>
  );
}

function CourseIcon({ repo, status }: { repo: string; status: Course["status"] }) {
  const isDone = status === "done";
  const color = isDone
    ? "var(--success)"
    : status === "in-progress"
      ? "var(--warning)"
      : "var(--muted-foreground)";

  const props = { size: isDone ? 18 : 22, color, trigger: "parent" as const };
  let icon;
  switch (repo) {
    case "CS50x":
      icon = <Cpu {...props} />;
      break;
    case "CS50P":
      icon = <Code {...props} />;
      break;
    case "CS50-2D":
      icon = <Gamepad {...props} />;
      break;
    case "missing-semester":
    default:
      icon = <Terminal {...props} />;
      break;
  }

  return (
    <span
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-lg",
        isDone &&
          "bg-success/10 ring-1 ring-success/25 shadow-[0_0_12px_-3px_var(--success)]",
      )}
      aria-hidden="true"
    >
      {icon}
    </span>
  );
}

function GitHubMark() {
  return (
    <svg
      className="block shrink-0 -translate-y-[0.5px]"
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      className={cn(
        "ml-2 shrink-0 text-muted-foreground/55 transition-[transform,color] duration-200 ease-out motion-reduce:transition-none",
        "[@media(hover:hover)_and_(pointer:fine)]:group-hover/row:text-muted-foreground",
        open && "rotate-180 text-foreground",
      )}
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

function segmentState(
  item: CourseItem,
  current: CourseItem | null,
  courseStatus: Course["status"],
): "done" | "active" | "paused" | "todo" {
  if (item.state === "✅") return "done";
  if (item.state === "🚧") return "active";
  if (item.state === "⏸️") return "paused";
  if (current && item.label === current.label && item.index === current.index) {
    if (courseStatus === "in-progress") return "active";
    if (courseStatus === "paused") return "paused";
  }
  return "todo";
}

function dotTone(state: string) {
  switch (state) {
    case "done":
      return "bg-success";
    case "in-progress":
    case "active":
      return "bg-warning";
    case "paused":
      return "bg-muted-foreground/55";
    case "todo":
      return "bg-transparent shadow-[inset_0_0_0_1.2px_var(--input)]";
    case "skip":
      return "bg-transparent shadow-[inset_0_0_0_1px_var(--border)]";
    default:
      return "bg-muted";
  }
}

function segmentTone(state: "done" | "active" | "paused" | "todo") {
  switch (state) {
    case "done":
      return "bg-success";
    case "active":
      return "bg-warning";
    case "paused":
      return "bg-muted-foreground/35";
    default:
      return "bg-black/[0.07] dark:bg-white/[0.07]";
  }
}

const HEAT_CELL_BG = [
  "bg-(--heat-0)",
  "bg-(--heat-1)",
  "bg-(--heat-2)",
  "bg-(--heat-3)",
  "bg-(--heat-4)",
] as const;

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
    <div className="w-full" role="img" aria-label={ariaLabel}>
      <div className="mb-1.5 grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5 font-mono text-[10.5px] text-muted-foreground/65 max-[720px]:gap-0.5 max-[720px]:text-[9px]">
        {cols.map((c, i) => (
          <span
            key={i}
            className={cn("whitespace-nowrap", i === HEAT_WEEKS - 1 && "justify-self-end")}
          >
            {c.month}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5 max-[720px]:gap-0.5">
        {cols.map((c, ci) => (
          <div key={ci} className="grid grid-rows-7 gap-1.5 max-[720px]:gap-0.5">
            {c.cells.map((cell, ri) => {
              if (!cell) {
                return (
                  <span
                    key={ri}
                    aria-hidden="true"
                    className="block aspect-square w-full rounded-[3.5px] bg-transparent max-[720px]:rounded-[2px]"
                  />
                );
              }
              const lv =
                cell.n === 0 ? 0 : cell.n === 1 ? 1 : cell.n <= 3 ? 2 : cell.n <= 6 ? 3 : 4;
              const text = commitTip(cell.key, cell.n);
              return (
                <TooltipTrigger
                  key={ri}
                  type="button"
                  handle={tipHandle}
                  payload={{ text, mono: true }}
                  closeOnClick={false}
                  aria-label={text}
                  className={cn(
                    "block aspect-square w-full cursor-default rounded-[3.5px] transition-colors duration-200 ease-out motion-reduce:duration-150 max-[720px]:rounded-[2px]",
                    "focus-visible:outline-[1.5px] focus-visible:outline-offset-[1px] focus-visible:outline-foreground",
                    "data-popup-open:outline-[1.5px] data-popup-open:outline-offset-[1px] data-popup-open:outline-foreground",
                    "[@media(hover:hover)_and_(pointer:fine)]:hover:outline-[1.5px] [@media(hover:hover)_and_(pointer:fine)]:hover:outline-offset-[1px] [@media(hover:hover)_and_(pointer:fine)]:hover:outline-foreground",
                    HEAT_CELL_BG[lv],
                  )}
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
    <TooltipProvider delay={80} closeDelay={0}>
      <Dashboard />
      <Tooltip handle={tipHandle} disableHoverablePopup>
        {({ payload }) =>
          payload ? (
            <TooltipPopup
              side={payload.side ?? "top"}
              sideOffset={6}
              className={payload.mono ? "font-mono text-[11px] tabular-nums" : "text-[11.5px]"}
            >
              {payload.text}
            </TooltipPopup>
          ) : null
        }
      </Tooltip>
    </TooltipProvider>
  );
}

function Dashboard() {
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
    const latestRepoDay: Record<string, string> = {};
    let latestCommitDay: string | null = null;

    for (const c of commits) {
      const d = day(c.date);
      dayCounts[d] = (dayCounts[d] || 0) + 1;
      if (!latestCommitDay || d > latestCommitDay) latestCommitDay = d;
      if (!latestRepoDay[c.repo] || d > latestRepoDay[c.repo]) latestRepoDay[c.repo] = d;
    }

    const referenceDay =
      latestCommitDay && latestCommitDay > syncedDay ? latestCommitDay : syncedDay;
    const refMs = dayToUtcMs(referenceDay);
    const dowMon = (new Date(refMs).getUTCDay() + 6) % 7;
    const heatStartMs = refMs - dowMon * 86400000 - (HEAT_WEEKS - 1) * 7 * 86400000;
    const heatStartDay = new Date(heatStartMs).toISOString().slice(0, 10);

    let windowCourse = 0;
    let windowProject = 0;
    for (const c of commits) {
      const d = day(c.date);
      if (d >= heatStartDay && d <= referenceDay) {
        if (c.group === "course") windowCourse++;
        else windowProject++;
      }
    }

    const statusOrder: Record<Course["status"], number> = {
      "in-progress": 0,
      paused: 1,
      "not-started": 2,
      done: 3,
      unknown: 4,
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
      latestRepoDay,
      heatStartMs,
      heatStartDay,
      totalDone,
      totalLessons,
      completionPct,
      windowCourse,
      windowProject,
      streak: currentStreak(dayCounts, referenceDay),
      bestStreak: longestStreak(Object.keys(dayCounts).sort()),
    };
  }, [commitsData, coursesData]);

  if (error) {
    return (
      <div className="mx-auto max-w-[740px] px-6 py-24 text-center text-[13px] text-muted-foreground">
        {error}
      </div>
    );
  }
  if (!model || !commitsData) {
    return (
      <div className="mx-auto max-w-[740px] px-6 py-24 text-center text-[13px] text-muted-foreground">
        {t.loading}
      </div>
    );
  }

  const selectedCourse = selectedRepo
    ? model.courses.find((c) => c.repo === selectedRepo) ?? null
    : null;

  const rhythmCommits = selectedRepo
    ? model.commits.filter((c) => c.repo === selectedRepo)
    : rhythmScope === "course"
      ? model.commits.filter((c) => c.group === "course")
      : model.commits;

  const rhythmDays: Record<string, number> = {};
  let rhythmWindowCount = 0;
  for (const c of rhythmCommits) {
    const d = day(c.date);
    rhythmDays[d] = (rhythmDays[d] || 0) + 1;
    if (d >= model.heatStartDay && d <= model.referenceDay) rhythmWindowCount++;
  }

  const rhythmSummary = selectedCourse
    ? t.windowCourse(selectedCourse.title, rhythmWindowCount)
    : rhythmScope === "course"
      ? t.windowCourses(model.windowCourse)
      : t.windowAll(model.windowCourse, model.windowProject);

  const localeLabel = locale === "zh" ? "Switch to English" : "切换到中文";

  return (
    <div className="mx-auto max-w-[740px] px-6 pt-6 pb-8 max-[720px]:px-[18px] max-[720px]:pt-6 max-[720px]:pb-10">
      {/* Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <BrandLogo />
          <strong className="font-display text-lg font-semibold leading-none tracking-[-0.02em] text-foreground">
            {t.brandMain}
          </strong>
          <span className="text-xs leading-none text-muted-foreground/70">{t.brandSub}</span>
        </div>
        <div className="flex items-center gap-1">
          <TooltipTrigger
            type="button"
            handle={tipHandle}
            payload={{ text: localeLabel, side: "bottom" }}
            data-kubai-trigger=""
            onClick={toggleLocale}
            aria-label={localeLabel}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 ease-out active:scale-96 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <Languages size={16} strokeWidth={1.8} color="currentColor" trigger="parent" />
          </TooltipTrigger>
          <TooltipTrigger
            type="button"
            handle={tipHandle}
            payload={{ text: t.themeTitle, side: "bottom" }}
            data-kubai-trigger=""
            onClick={toggleTheme}
            aria-label={t.themeAria}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 ease-out active:scale-96 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            {theme === "dark" ? (
              <Sun size={16} color="var(--foreground)" trigger="parent" />
            ) : (
              <Moon size={16} color="var(--foreground)" trigger="parent" />
            )}
          </TooltipTrigger>
        </div>
      </header>

      {/* Hero Focal Point */}
      <section className="pt-6 pb-4.5 max-[720px]:pt-7" aria-label={t.overviewAria}>
        <div className="mb-3.5 flex items-end justify-between gap-6 max-[720px]:flex-col max-[720px]:items-start max-[720px]:gap-3.5">
          <div className="flex items-baseline gap-0.5 leading-[0.88]">
            <span className="font-display text-[clamp(44px,6vw,56px)] font-bold tracking-[-0.045em] text-foreground tabular-nums">
              {model.completionPct}
            </span>
            <em className="font-display text-xl font-medium not-italic text-muted-foreground/60">
              %
            </em>
          </div>
          <div className="flex flex-wrap items-center gap-4 pb-1">
            <div className="flex items-baseline gap-[5px]">
              <b className="font-mono text-[15px] font-medium text-foreground tabular-nums">
                {model.totalDone}/{model.totalLessons}
              </b>
              <span className="text-xs text-muted-foreground">{t.lessons}</span>
            </div>
            <i className="h-3.5 w-px bg-border" />
            <div className="flex items-baseline gap-[5px]">
              <b className="font-mono text-[15px] font-medium text-foreground tabular-nums">
                {model.streak}
              </b>
              <span className="text-xs text-muted-foreground">{t.streakDays}</span>
            </div>
            <i className="h-3.5 w-px bg-border" />
            <div className="flex items-baseline gap-[5px]">
              <b className="font-mono text-[15px] font-medium text-foreground tabular-nums">
                {model.bestStreak}
              </b>
              <span className="text-xs text-muted-foreground">{t.bestDays}</span>
            </div>
          </div>
        </div>
        <div className="relative h-0.5 w-full overflow-hidden bg-border" aria-hidden="true">
          <span className="block h-full bg-success" style={{ width: `${model.completionPct}%` }} />
        </div>
      </section>

      {/* Single-Column Course Rows */}
      <section className="pt-1" aria-label={t.coursesAria}>
        <div>
          {model.courses.map((course) => {
            const subtitle =
              locale === "en" && course.subtitle_en ? course.subtitle_en : course.subtitle;
            const open = selectedRepo === course.repo;
            const dimmed = Boolean(selectedRepo && !open);
            const isDone = course.status === "done";
            const visibleItems = (course.items || []).filter((i) => i.state !== "⏭️");
            const cur = course.current;
            const completedDay = model.latestRepoDay[course.repo];
            const nextText = isDone
              ? completedDay
                ? t.completedOn(completedDay)
                : subtitle
              : cur
                ? cur.label
                : subtitle;

            return (
              <Collapsible
                key={course.repo}
                open={open}
                onOpenChange={(nextOpen) => setSelectedRepo(nextOpen ? course.repo : null)}
                className={cn(
                  "-mx-3 rounded-[10px] border-b border-border transition-[background-color,box-shadow,border-color,opacity] duration-200 ease-out motion-reduce:transition-none max-[720px]:-mx-2",
                  open && "border-b-transparent bg-card ring-1 ring-border",
                  dimmed && "opacity-55",
                )}
              >
                <CollapsibleTrigger
                  type="button"
                  data-kubai-trigger=""
                  className={cn(
                    "group/row grid w-full cursor-pointer grid-cols-[196px_1fr_78px] items-center gap-5 rounded-[10px] px-3 py-[13px] text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "max-[720px]:grid-cols-[1fr_auto] max-[720px]:gap-3 max-[720px]:px-2 max-[720px]:py-4",
                    !open && "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent",
                    open && "rounded-b-none",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CourseIcon repo={course.repo} status={course.status} />
                    <div className="grid min-w-0 grid-rows-[22px_18px] items-center gap-[3px]">
                      <span className="truncate font-display text-[15px] font-semibold leading-[22px] tracking-[-0.015em] text-foreground">
                        {course.title}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs leading-[18px] text-muted-foreground">
                        <i className={cn("size-1.5 shrink-0 rounded-full", dotTone(course.status))} />
                        {t.courseStatus(course.status)}
                      </span>
                    </div>
                  </div>

                  <div className="grid min-w-0 grid-rows-[22px_18px] items-center gap-[3px] max-[720px]:col-span-full max-[720px]:order-3 max-[720px]:grid-rows-[auto_auto] max-[720px]:gap-1.5">
                    <div
                      className={cn("flex h-[5px] w-full gap-1", isDone && "seg-bar-done")}
                      aria-label={t.progressAria(course.title, course.done, course.total)}
                    >
                      {visibleItems.map((it, idx) => {
                        const segTip = `${it.index ? it.index + " · " : ""}${it.label} · ${t.itemState(it.state)}`;
                        return (
                          <TooltipTrigger
                            key={idx}
                            render={<span />}
                            handle={tipHandle}
                            payload={{ text: segTip }}
                            className={cn(
                              "flex-1 rounded-full",
                              segmentTone(segmentState(it, cur, course.status)),
                            )}
                          />
                        );
                      })}
                    </div>
                    <span
                      className={cn(
                        "truncate text-xs leading-[18px] text-muted-foreground",
                        isDone && "tabular-nums",
                      )}
                    >
                      {nextText}
                    </span>
                  </div>

                  <div className="inline-flex items-center justify-end whitespace-nowrap font-mono text-sm tabular-nums">
                    <b className={cn("font-medium", isDone ? "text-success" : "text-foreground")}>
                      {course.done}
                    </b>
                    <span className="text-[12.5px] text-muted-foreground/60">/{course.total}</span>
                    <ChevronDown open={open} />
                  </div>
                </CollapsibleTrigger>

                <CollapsiblePanel className="px-4 max-[720px]:px-3">
                  <div className="flex items-center justify-between gap-3 border-t border-border py-2.5">
                    <span className="text-xs text-muted-foreground">{subtitle}</span>
                    <div className="flex items-center gap-3.5 text-xs text-muted-foreground">
                      {course.notes_url && (
                        <a
                          data-kubai-trigger=""
                          href={course.notes_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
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
                        href={course.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                      >
                        <GitHubMark />
                        {t.repo}
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-7 gap-y-1 pb-3.5 max-[720px]:grid-cols-1">
                    {(course.items || []).map((item, idx) => {
                      const st =
                        item.state === "⏭️"
                          ? "skip"
                          : segmentState(item, course.current, course.status);
                      return (
                        <div
                          key={idx}
                          className={cn(
                            "flex min-w-0 items-center gap-2 py-[3px] text-[12.5px]",
                            st === "skip" && "opacity-45",
                          )}
                        >
                          <i className={cn("size-1.5 shrink-0 rounded-full", dotTone(st))} />
                          <span className="w-[18px] shrink-0 text-right font-mono text-[11px] text-muted-foreground/65 tabular-nums">
                            {item.index || idx}
                          </span>
                          {item.topic_url ? (
                            <a
                              href={item.topic_url}
                              target="_blank"
                              rel="noreferrer"
                              className="min-w-0 flex-1 truncate text-foreground transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-75"
                            >
                              {item.label}
                            </a>
                          ) : (
                            <span className="min-w-0 flex-1 truncate text-foreground">
                              {item.label}
                            </span>
                          )}
                          {item.code_url ? (
                            <a
                              data-kubai-trigger=""
                              href={item.code_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-[5px] font-mono text-[11px] text-muted-foreground transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                            >
                              <Folder size={14} color="currentColor" trigger="parent" />
                              {item.code}
                            </a>
                          ) : (
                            <span className="shrink-0 text-[11px] text-muted-foreground/65">
                              {t.itemState(item.state)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CollapsiblePanel>
              </Collapsible>
            );
          })}
        </div>
      </section>

      {/* Quiet Full-Width Rhythm */}
      <section className="pt-[22px]" aria-label={t.rhythmAria}>
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <span className="text-[11.5px] font-medium tracking-[0.06em] text-muted-foreground/70">
            {t.rhythmTitle}
            {selectedCourse ? ` · ${selectedCourse.title}` : ""}
          </span>
          {!selectedCourse ? (
            <Tabs
              value={rhythmScope}
              onValueChange={(value) => setRhythmScope(value as "all" | "course")}
            >
              <TabsList aria-label={t.scopeAria}>
                <TabsTab value="all">{t.all}</TabsTab>
                <TabsTab value="course">{t.coursesOnly}</TabsTab>
              </TabsList>
            </Tabs>
          ) : (
            <button
              type="button"
              onClick={() => setSelectedRepo(null)}
              className="cursor-pointer rounded-md px-1.5 py-0.5 text-[11.5px] text-muted-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              {t.showAll}
            </button>
          )}
        </div>

        <HeatGrid
          days={rhythmDays}
          startMs={model.heatStartMs}
          maxDay={model.referenceDay}
          ariaLabel={t.heatmapAria}
          monthLabel={t.monthLabel}
          commitTip={t.commitTip}
        />

        <div className="mt-2.5 flex items-center justify-between gap-3 text-[11.5px] text-muted-foreground/70 max-[720px]:flex-col max-[720px]:items-start max-[720px]:gap-2">
          <span className="font-mono tabular-nums">{rhythmSummary}</span>
          <span className="inline-flex items-center gap-1 text-[10.5px]" aria-hidden="true">
            {t.less}
            {HEAT_CELL_BG.map((bg, i) => (
              <i key={i} className={cn("block size-[9px] rounded-[2px]", bg)} />
            ))}
            {t.more}
          </span>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-[22px] flex items-center justify-between gap-4 border-t border-border pt-3.5 text-xs leading-none text-muted-foreground/70">
        <TooltipTrigger
          type="button"
          handle={tipHandle}
          payload={{ text: t.syncedTip(commitsData.synced_at), mono: true }}
          closeOnClick={false}
          className="inline-flex cursor-default items-baseline rounded-sm font-mono tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {localDay(commitsData.synced_at)}
        </TooltipTrigger>
        <a
          href={`https://github.com/${commitsData.owner}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-[5px] leading-none transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
        >
          <GitHubMark />
          GitHub
        </a>
      </footer>
    </div>
  );
}
