import { useEffect, useMemo, useState, type CSSProperties } from "react";
import ArrowUpRight from "kubai-icons-react/line/icons/arrow-up-right";
import ChevronDownIcon from "kubai-icons-react/line/icons/chevron-down";
import Folder from "kubai-icons-react/line/icons/folder";
import Languages from "kubai-icons-react/line/icons/languages";
import Moon from "kubai-icons-react/line/icons/moon";
import Sparkle from "kubai-icons-react/line/icons/sparkle";
import Sun from "kubai-icons-react/line/icons/sun";
import Terminal from "kubai-icons-react/line/icons/terminal";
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
  localDay,
  longestStreak,
  type Course,
  type CourseItem,
} from "./lib/data";
import { commitsData, coursesData } from "virtual:dashboard-data";
import { Voyage } from "./Voyage";
import { detectLocale, getMessages, type Locale } from "./lib/i18n";
import { cn } from "./lib/utils";

const HEAT_WEEKS = 26;

type TipPayload = {
  text: string;
  side?: "top" | "bottom";
  mono?: boolean;
};

const tipHandle = TooltipCreateHandle<TipPayload>();

const headerAction =
  "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-foreground/80 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current motion-reduce:transition-none pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5";

function BrandLogo() {
  return (
    <span
      aria-hidden="true"
      className="-mx-[3px] size-6 shrink-0 bg-success-foreground"
      style={{ mask: "url('/logo.svg') center / contain no-repeat" }}
    />
  );
}

function CourseIcon({ repo }: { repo: string }) {
  const renderPixelIcon = () => {
    switch (repo) {
      case "CS50-2D":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              fill="currentColor"
              d="M3 4h10v1h1v1h1v4h-1v2h-1v1h-2v-1h-1v-1H6v1H5v1H3v-1H2v-2H1V6h1V5h1z"
            />
            <path fill="var(--background)" d="M4 6h1v3H4zM3 7h3v1H3z" />
            <path fill="var(--success)" d="M12 6h1v1h-1z" />
            <path fill="var(--warning)" d="M10 8h1v1h-1z" />
          </svg>
        );
      case "missing-semester":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-teal-500 dark:fill-teal-400"
              d="M6 2h3v1h1v1H9v1h3v3h1V7h1v1h1v3h-1v1h-1v-1h-1v3H3v-3h2V8H3V5h3V4H5V3h1z"
            />
            <path fill="#fff" opacity=".25" d="M4 6h5v1H4zM6 3h2v1H6z" />
          </svg>
        );
      case "CS50P":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-emerald-600 dark:fill-emerald-400"
              d="M9 3h4v3H9zM5 4h4v2H5zM4 5h2v4H4zM5 8h6v2H5zM10 9h2v4h-2zM3 12h8v2H3zM2 13h1v1H2z"
            />
            <path fill="var(--background)" d="M11 4h1v1h-1z" />
            <path fill="var(--warning)" d="M13 4h2v1h-2z" />
          </svg>
        );
      case "CS50x":
        return (
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-full">
            <path
              className="fill-amber-400 dark:fill-amber-300"
              d="M7 2h4v1h1v4h-1v1h1v4h-1v1H4v-1H3V9H2V7h2v1h1V7h1V3h1z"
            />
            <path className="fill-amber-600/35 dark:fill-amber-500/35" d="M5 9h4v2H5z" />
            <path fill="var(--background)" d="M10 4h1v1h-1z" />
            <path className="fill-amber-600 dark:fill-amber-500" d="M12 5h3v1h-1v1h-2z" />
          </svg>
        );
      default:
        return <Terminal size={24} strokeWidth={1.75} variant="outline" color="currentColor" trigger="none" />;
    }
  };

  return (
    <span
      className="inline-flex size-7 shrink-0 items-center justify-center text-foreground/75 max-[720px]:size-6"
      aria-hidden="true"
    >
      {renderPixelIcon()}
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
    <span
      className={cn(
        "ml-2 inline-flex shrink-0 text-muted-foreground transition-[transform,color] duration-200 ease-out motion-reduce:transition-none",
        "[@media(hover:hover)_and_(pointer:fine)]:group-hover/row:text-foreground",
        open && "rotate-180 text-foreground",
      )}
      aria-hidden="true"
    >
      <ChevronDownIcon size={14} strokeWidth={1.75} variant="outline" color="currentColor" trigger="none" />
    </span>
  );
}

function chapterState(item: CourseItem, course: Course): CourseItem["state"] {
  const { current, status } = course;
  if (item.state !== "⬜" || current?.index !== item.index || current.label !== item.label) {
    return item.state;
  }
  if (status === "in-progress") return "🚧";
  if (status === "paused") return "⏸️";
  return item.state;
}

function statusDotTone(status: Course["status"]) {
  switch (status) {
    case "in-progress":
      return "bg-warning";
    case "paused":
      return "bg-muted-foreground/55";
    case "done":
      return "bg-success";
    default:
      return "bg-muted-foreground/30";
  }
}

function itemDotTone(state: CourseItem["state"]) {
  switch (state) {
    case "✅":
      return "h-1.5 bg-success";
    case "🚧":
      return "h-1.5 bg-warning";
    case "⏸️":
      return "h-1.5 bg-muted-foreground/55";
    case "⏭️":
      return "h-[1.5px] bg-muted-foreground/55";
    default:
      return "h-1.5 bg-transparent ring-[1.5px] ring-inset ring-muted-foreground/50";
  }
}

function formatDate(d: string): string {
  return d.replace(/-/g, ".");
}

function formatItemIndex(raw: string | undefined, fallbackIdx: number): string {
  const value = (raw || String(fallbackIdx)).trim();
  return /^\d$/.test(value) ? `0${value}` : value;
}

function segmentTone(state: CourseItem["state"]) {
  switch (state) {
    case "✅":
      return "bg-success";
    case "🚧":
      return "bg-warning";
    case "⏸️":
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
    <div className="w-full" role="group" aria-label={ariaLabel}>
      <div className="mb-1.5 grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1.5 text-xs text-muted-foreground tabular-nums max-[720px]:gap-0.5 max-[720px]:text-[11px]">
        {cols.map((c, i) => (
          <span
            key={i}
            className={cn(
              "whitespace-nowrap",
              i >= HEAT_WEEKS - 2 && "justify-self-end",
              i === 0 && cols[1]?.month && "invisible",
              i === 0 && cols[2]?.month && "max-[440px]:invisible",
              i === HEAT_WEEKS - 1 && cols[i - 4]?.month && "max-[440px]:invisible",
            )}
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
                    className="block aspect-square w-full rounded-[3px] bg-transparent max-[720px]:rounded-[2px]"
                  />
                );
              }
              const lv =
                cell.n === 0 ? 0 : cell.n === 1 ? 1 : cell.n <= 3 ? 2 : cell.n <= 6 ? 3 : 4;
              const text = commitTip(formatDate(cell.key), cell.n);
              return (
                <TooltipTrigger
                  key={ri}
                  type="button"
                  handle={tipHandle}
                  payload={{ text, mono: true }}
                  closeOnClick={false}
                  aria-label={text}
                  className={cn(
                    "block aspect-square w-full cursor-default rounded-[3px] transition-colors duration-150 ease-out max-[720px]:rounded-[2px] motion-reduce:duration-0",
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
              className={payload.mono ? "font-mono text-xs tabular-nums" : "text-xs"}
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
  const [locale, setLocale] = useState<Locale>("zh");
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

  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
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
    let resolvedLocale: Locale | null = null;
    try {
      const saved = window.localStorage.getItem("csfive-locale");
      if (saved === "zh" || saved === "en") resolvedLocale = saved;
    } catch {
      // ignore storage errors
    }
    const nextLocale = resolvedLocale ?? detectLocale();
    if (nextLocale !== "zh") setLocale(nextLocale);

    const domTheme = document.documentElement.dataset.theme;
    if (domTheme === "light") setTheme("light");
  }, []);

  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
  }, [t]);

  useEffect(() => {
    if (!selectedRepo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRepo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedRepo]);

  const model = useMemo(() => {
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
      .sort((a, b) => statusOrder[a.status] - statusOrder[b.status])
      .map((course) => ({
        ...course,
        items: (course.items ?? []).map((item) => ({
          ...item,
          state: chapterState(item, course),
        })),
      }));

    const totalDone = courses.reduce((sum, c) => sum + c.done, 0);
    const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);
    const completionPct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;

    return {
      commits,
      courses,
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
  }, []);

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
    ? [{ label: selectedCourse.title, count: rhythmWindowCount }]
    : [
        { label: t.courseCommits, count: model.windowCourse },
        ...(rhythmScope === "all" ? [{ label: t.projectCommits, count: model.windowProject }] : []),
      ];

  const localeLabel = locale === "zh" ? "Switch to English" : "切换到中文";

  return (
    <div className="mx-auto max-w-[780px] px-6 pt-10 pb-12 max-[720px]:px-[18px] max-[720px]:pt-6 max-[720px]:pb-10">
      {/* Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <BrandLogo />
          <strong className="font-display text-xl font-bold leading-none tracking-[-0.02em] text-foreground">
            {t.brandMain}
          </strong>
        </div>
        <div className="flex items-center gap-1 pointer-coarse:gap-3">
          <TooltipTrigger
            type="button"
            data-kubai-trigger=""
            handle={tipHandle}
            payload={{ text: localeLabel, side: "bottom" }}
            onClick={toggleLocale}
            aria-label={localeLabel}
            className={headerAction}
          >
            <Languages size={18} strokeWidth={1.75} variant="outline" color="currentColor" trigger="parent" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipTrigger
            type="button"
            data-kubai-trigger=""
            handle={tipHandle}
            payload={{ text: t.themeTitle, side: "bottom" }}
            onClick={toggleTheme}
            aria-label={t.themeAria}
            className={headerAction}
          >
            {theme === "dark" ? (
              <Sun size={18} strokeWidth={1.75} variant="outline" color="currentColor" trigger="parent" aria-hidden="true" />
            ) : (
              <Moon size={18} strokeWidth={1.75} variant="outline" color="currentColor" trigger="parent" aria-hidden="true" />
            )}
          </TooltipTrigger>
        </div>
      </header>

      <section
        aria-label={t.overviewAria}
        className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-12 py-12 max-[640px]:gap-5 max-[640px]:py-8"
      >
        <div className="min-w-0 tabular-nums">
          <p className="font-display text-[clamp(38px,11vw,60px)] leading-none font-bold tracking-[-0.035em]">
            {model.completionPct}<span className="ml-[0.1em] text-[0.52em] font-medium tracking-normal text-foreground/70">%</span>
          </p>
          <p className="mt-2.5 text-sm font-medium max-[640px]:mt-2">
            {t.chapters(model.totalDone, model.totalLessons)}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13px] text-balance text-muted-foreground max-[640px]:text-xs">
            <span>{t.streak(model.streak)}</span>
            <span>{t.best(model.bestStreak)}</span>
          </p>
        </div>
        <div className="min-w-0 w-full max-w-[460px] justify-self-end">
          <Voyage progress={model.completionPct} />
        </div>
      </section>

      <section aria-label={t.coursesAria}>
        <h2 className="mb-2.5 font-display text-sm font-semibold text-foreground/90">{t.coursesAria}</h2>
        <div>
          {model.courses.map((course) => {
            const subtitle =
              locale === "en" && course.subtitle_en ? course.subtitle_en : course.subtitle;
            const open = selectedRepo === course.repo;
            const dimmed = Boolean(selectedRepo && !open);
            const isDone = course.status === "done";
            const visibleItems = course.items.filter((item) => item.state !== "⏭️");
            const current = visibleItems.find((item) => item.state === "🚧" || item.state === "⏸️");
            const latestDay = model.latestRepoDay[course.repo];
            const nextText = isDone
              ? latestDay
                ? t.completedOn(formatDate(latestDay))
                : subtitle
              : current?.label ?? subtitle;

            return (
              <Collapsible
                key={course.repo}
                open={open}
                onOpenChange={(nextOpen) => setSelectedRepo(nextOpen ? course.repo : null)}
                className={cn(
                  "-mx-3 rounded-lg transition-colors duration-150 max-[720px]:-mx-2 not-last:after:mx-3 not-last:after:block not-last:after:h-px not-last:after:bg-border/50 max-[720px]:not-last:after:mx-2",
                  open && "bg-card",
                  dimmed && "opacity-75",
                )}
              >
                <CollapsibleTrigger
                  type="button"
                  className={cn(
                    "group/row grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_36%_auto] items-center gap-x-6 rounded-lg px-3 py-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "max-[720px]:gap-x-4 max-[720px]:px-2 max-[600px]:grid-cols-[minmax(0,1fr)_auto] max-[600px]:gap-x-2",
                    !open && "hover:bg-accent",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3 max-[720px]:gap-2">
                    <CourseIcon repo={course.repo} />
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-display text-base leading-snug font-semibold tracking-[-0.015em]">
                          {course.title}
                        </span>
                        {isDone ? (
                          <span
                            className="inline-flex items-center"
                            title={t.courseStatus(course.status)}
                            aria-label={t.courseStatus(course.status)}
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
                              <path fill="#D8890A" d="M0 2h4v1H1v2h1v1h2v1H1V6H0zM10 2h4v4h-1v1h-3V6h2V5h1V3h-3zM6 8h2v3H6zM3 12h8v1H3z" />
                              <path fill="#FBBE24" d="M3 1h8v6h-1v1H9v1H5V8H4V7H3zM5 11h4v1H5z" />
                              <path fill="#FFF3AF" d="M4 2h5v1H5v3H4z" />
                            </svg>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
                            <i
                              aria-hidden="true"
                              className={cn("size-1.5 rounded-full", statusDotTone(course.status))}
                            />
                            {t.courseStatus(course.status)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground tabular-nums">
                        {nextText}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 max-[600px]:order-last max-[600px]:col-span-full max-[600px]:mt-1.5 max-[600px]:pl-8">
                    <div
                      className="flex h-4 w-full items-center gap-[3px]"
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
                              "h-2.5 flex-1 rounded-[1px] max-[720px]:h-2",
                              isDone && "completed-segment",
                              segmentTone(it.state),
                            )}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 whitespace-nowrap font-sans tabular-nums max-[720px]:gap-0">
                    <span className="grid grid-cols-[auto_12px_18px] items-baseline text-xs leading-none text-muted-foreground">
                      <b
                        className={cn(
                          "min-w-[2ch] text-right text-base leading-none font-semibold",
                          isDone ? "text-success-foreground" : "text-foreground",
                        )}
                      >
                        {course.done}
                      </b>
                      <span className="text-center text-muted-foreground/85">/</span>
                      <span>{course.total}</span>
                    </span>
                    <ChevronDown open={open} />
                  </div>
                </CollapsibleTrigger>

                <CollapsiblePanel className="px-3 max-[720px]:px-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border py-2.5">
                    <span className="text-xs text-muted-foreground">
                      {nextText !== subtitle
                        ? subtitle
                        : latestDay && t.latestCommit(formatDate(latestDay))}
                    </span>
                    <div className="flex shrink-0 items-center gap-3.5 whitespace-nowrap text-xs text-muted-foreground">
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
                            size={13}
                            strokeWidth={1.8}
                            variant="outline"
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

                  <ol
                    role="list"
                    style={
                      {
                        "--chapter-rows": Math.ceil(course.items.length / 2),
                      } as CSSProperties
                    }
                    className="grid grid-flow-col grid-cols-2 grid-rows-[repeat(var(--chapter-rows),auto)] gap-x-10 gap-y-0.5 pt-0.5 pb-3.5 font-sans text-[13px] leading-5 tabular-nums max-[720px]:grid-flow-row max-[720px]:grid-cols-1 max-[720px]:grid-rows-none"
                  >
                    {course.items.map((item, idx) => {
                      const codeLabel = [t.code, item.label, item.code].filter(Boolean).join(" · ");
                      const isSkip = item.state === "⏭️";
                      const idxText = formatItemIndex(item.index, idx);
                      const isNumericIdx = /^\d+$/.test(idxText);
                      return (
                        <li
                          key={item.index || idx}
                          className="grid min-h-8 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5 pointer-coarse:min-h-10"
                        >
                          <span className="inline-flex shrink-0 items-center gap-1.5">
                            <i
                              aria-hidden="true"
                              className={cn("w-1.5 shrink-0 rounded-full", itemDotTone(item.state))}
                            />
                            <span
                              className={cn(
                                "inline-flex w-4 items-center justify-center font-mono text-[11px] text-muted-foreground",
                                isSkip && "opacity-60",
                              )}
                            >
                              {isNumericIdx ? (
                                idxText
                              ) : (
                                <Sparkle
                                  size={12}
                                  strokeWidth={1.8}
                                  variant="outline"
                                  color="currentColor"
                                  trigger="none"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                          </span>
                          {item.topic_url ? (
                            <a
                              data-kubai-trigger=""
                              href={item.topic_url}
                              title={item.label}
                              target="_blank"
                              rel="noreferrer"
                              className={cn(
                                "group/topic inline-flex min-w-0 max-w-full justify-self-start items-center gap-1 py-1 transition-colors duration-150",
                                isSkip
                                  ? "text-muted-foreground/80 [@media(hover:hover)_and_(pointer:fine)]:hover:text-muted-foreground"
                                  : "text-foreground",
                              )}
                            >
                              <span
                                className={cn(
                                  "min-w-0 truncate",
                                  isSkip && "line-through decoration-muted-foreground/45",
                                )}
                              >
                                {item.label}
                              </span>
                              <span
                                aria-hidden="true"
                                className="inline-flex shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover/topic:opacity-100 group-focus-visible/topic:opacity-100 motion-reduce:transition-none"
                              >
                                <ArrowUpRight
                                  size={12}
                                  strokeWidth={1.8}
                                  variant="outline"
                                  color="currentColor"
                                  trigger="parent"
                                />
                              </span>
                            </a>
                          ) : (
                            <span
                              title={item.label}
                              className={cn(
                                "min-w-0 truncate",
                                isSkip
                                  ? "text-muted-foreground/80 line-through decoration-muted-foreground/45"
                                  : "text-foreground",
                              )}
                            >
                              {item.label}
                            </span>
                          )}
                          {item.code_url ? (
                            <a
                              data-kubai-trigger=""
                              href={item.code_url}
                              aria-label={codeLabel}
                              title={codeLabel}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                            >
                              <Folder
                                size={14}
                                strokeWidth={1.75}
                                variant="outline"
                                color="currentColor"
                                trigger="parent"
                                aria-hidden="true"
                                className="shrink-0"
                              />
                              <span>{item.code || t.code}</span>
                            </a>
                          ) : (
                            <span className="shrink-0 text-xs text-muted-foreground/75">
                              {t.itemState(item.state)}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </CollapsiblePanel>
              </Collapsible>
            );
          })}
        </div>
      </section>

      <section className="pt-12 max-[720px]:pt-9" aria-label={t.rhythmAria}>
        <div className="mb-3.5 flex min-h-7 items-center justify-between gap-3">
          <h2 className="min-w-0 font-display text-sm font-semibold text-foreground/90">
            {t.rhythmTitle}
          </h2>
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
              className="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
            {rhythmSummary.map(({ label, count }) => (
              <span key={label} className="[overflow-wrap:anywhere]">
                {label}{" "}<b className="font-medium text-foreground/85">{count}</b>
              </span>
            ))}
          </div>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-xs" aria-hidden="true">
            {t.less}
            {HEAT_CELL_BG.map((bg, i) => (
              <i key={i} className={cn("block size-2.5 rounded-[2px]", bg)} />
            ))}
            {t.more}
          </span>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-4 text-xs leading-none text-muted-foreground">
        <TooltipTrigger
          type="button"
          handle={tipHandle}
          payload={{ text: t.syncedTip(commitsData.synced_at), mono: true }}
          closeOnClick={false}
          className="inline-flex cursor-default items-baseline gap-1 rounded-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t.syncedLabel}
          <time suppressHydrationWarning className="font-mono" dateTime={commitsData.synced_at}>{formatDate(localDay(commitsData.synced_at))}</time>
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
