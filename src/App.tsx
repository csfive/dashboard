import { useEffect, useMemo, useState } from "react";
import Languages from "kubai-icons-react/line/icons/languages";
import Moon from "kubai-icons-react/line/icons/moon";
import Sun from "kubai-icons-react/line/icons/sun";
import { dashboardData } from "virtual:dashboard-data";
import { CourseRow } from "./components/CourseRow";
import { HEAT_CELL_BG, HeatGrid } from "./components/HeatGrid";
import { BrandLogo, GitHubMark } from "./components/Icons";
import { Tabs, TabsList, TabsTab } from "./components/ui/tabs";
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger } from "./components/ui/tooltip";
import { formatDate, localDay } from "./lib/data";
import { detectLocale, getMessages, type Locale } from "./lib/i18n";
import { tipHandle } from "./lib/tip";
import { cn } from "./lib/utils";
import { Voyage } from "./Voyage";

const headerAction =
  "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-foreground/80 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current motion-reduce:transition-none pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5";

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

    if (document.documentElement.dataset.theme === "light") setTheme("light");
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

  const selectedCourse = selectedRepo
    ? dashboardData.courses.find((c) => c.repo === selectedRepo) ?? null
    : null;

  const rhythmDays = selectedRepo
    ? dashboardData.repoDays[selectedRepo] ?? {}
    : rhythmScope === "course"
      ? dashboardData.courseDays
      : dashboardData.days;

  const rhythmSummary = selectedCourse
    ? [{ label: selectedCourse.title, count: dashboardData.repoWindowCounts[selectedCourse.repo] ?? 0 }]
    : [
        { label: t.courseCommits, count: dashboardData.windowCourse },
        ...(rhythmScope === "all"
          ? [{ label: t.projectCommits, count: dashboardData.windowProject }]
          : []),
      ];

  const localeLabel = locale === "zh" ? "Switch to English" : "切换到中文";

  return (
    <div className="mx-auto max-w-[780px] px-6 pt-10 pb-12 max-[720px]:px-[18px] max-[720px]:pt-6 max-[720px]:pb-10">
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
            {dashboardData.completionPct}
            <span className="ml-[0.1em] text-[0.52em] font-medium tracking-normal text-foreground/70">%</span>
          </p>
          <p className="mt-2.5 text-sm font-medium max-[640px]:mt-2">
            {t.chapters(dashboardData.totalDone, dashboardData.totalLessons)}
          </p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13px] text-balance text-muted-foreground max-[640px]:text-xs">
            <span>{t.streak(dashboardData.streak)}</span>
            <span>{t.best(dashboardData.bestStreak)}</span>
          </p>
        </div>
        <div className="min-w-0 w-full max-w-[460px] justify-self-end">
          <Voyage progress={dashboardData.completionPct} />
        </div>
      </section>

      <section aria-label={t.coursesAria}>
        <h2 className="mb-2.5 font-display text-sm font-semibold text-foreground/90">{t.coursesAria}</h2>
        <div>
          {dashboardData.courses.map((course, idx) => {
            const open = selectedRepo === course.repo;
            const nextOpen =
              selectedRepo !== null && dashboardData.courses[idx + 1]?.repo === selectedRepo;
            return (
              <CourseRow
                key={course.repo}
                course={course}
                locale={locale}
                t={t}
                latestDay={dashboardData.latestRepoDay[course.repo]}
                open={open}
                nextOpen={nextOpen}
                dimmed={Boolean(selectedRepo && !open)}
                onOpenChange={(next) => setSelectedRepo(next ? course.repo : null)}
              />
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
          startMs={dashboardData.heatStartMs}
          maxDay={dashboardData.referenceDay}
          ariaLabel={t.heatmapAria}
          monthLabel={t.monthLabel}
          commitTip={t.commitTip}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
            {rhythmSummary.map(({ label, count }) => (
              <span key={label} className="[overflow-wrap:anywhere]">
                {label} <b className="font-medium text-foreground/85">{count}</b>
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

      <footer className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-4 text-xs leading-none text-muted-foreground">
        <TooltipTrigger
          type="button"
          handle={tipHandle}
          payload={{ text: t.syncedTip(dashboardData.syncedAt), mono: true }}
          closeOnClick={false}
          className="inline-flex cursor-default items-baseline gap-1 rounded-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t.syncedLabel}
          <time suppressHydrationWarning className="font-mono" dateTime={dashboardData.syncedAt}>
            {formatDate(localDay(dashboardData.syncedAt))}
          </time>
        </TooltipTrigger>
        <a
          href={`https://github.com/${dashboardData.owner}`}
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
