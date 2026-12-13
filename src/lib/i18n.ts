export type Locale = "zh" | "en";

export function detectLocale(
  languages?: readonly string[],
  search: string = typeof window !== "undefined" ? window.location.search : "",
): Locale {
  if (search) {
    const param = new URLSearchParams(search).get("lang")?.toLowerCase();
    if (param === "zh" || param?.startsWith("zh-")) return "zh";
    if (param === "en" || param?.startsWith("en-")) return "en";
  }

  const list =
    languages ??
    (typeof navigator !== "undefined"
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  const primary = (list[0] || "zh").toLowerCase();
  return primary.startsWith("zh") ? "zh" : "en";
}

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const REPO_EN: Record<string, { title?: string; subtitle?: string }> = {
  CS50x: { subtitle: "Introduction to Computer Science" },
  CS50P: { subtitle: "Introduction to Programming with Python" },
  "CS50-2D": { subtitle: "Introduction to Game Development" },
  "missing-semester": { subtitle: "The Missing Semester of Your CS Education" },
  "composing-programs-zh": { subtitle: "SICP in Python (Chinese Edition)" },
  home: { title: "CS Five Notes", subtitle: "Self-study guides & course notes" },
};

export function localizeRepo(
  locale: Locale,
  repo: string,
  title: string,
  subtitle: string,
): { title: string; subtitle: string } {
  if (locale === "zh") return { title, subtitle };
  const mapped = REPO_EN[repo];
  return {
    title: mapped?.title ?? title,
    subtitle: mapped?.subtitle ?? subtitle,
  };
}

export function getMessages(locale: Locale) {
  if (locale === "en") {
    return {
      htmlLang: "en",
      pageTitle: "Dashboard · CS Five",
      brandMain: "Dashboard",
      brandSub: "CS Five",
      loading: "Loading…",
      themeAria: "Toggle light or dark theme",
      themeTitle: "Toggle theme",
      overviewAria: "Study overview",
      coursesAria: "Courses",
      rhythmAria: "Commit activity",
      heatmapAria: "6-month commit heatmap",
      lessons: "lessons",
      streakDays: "day streak",
      bestDays: "day best",
      allDone: "All lessons completed",
      pausedAt: "Paused",
      workingOn: "In progress",
      nextUp: "Next",
      notes: "Notes",
      repo: "Repo",
      rhythmTitle: "6-Month Commits",
      scopeAria: "Rhythm scope",
      all: "All",
      coursesOnly: "Courses",
      showAll: "Show all",
      last30d: (c: number, p: number) => `Last 30d · Courses ${c} · Projects ${p}`,
      less: "Less",
      more: "More",
      syncedLabel: "Synced",
      syncedTip: (iso: string) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime())
          ? `Synced ${iso}`
          : `Synced ${d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`;
      },
      monthLabel: (monthIdx: number) => EN_MONTHS[monthIdx] || "",
      commitTip: (d: string, n: number) => `${d} · ${n} ${n === 1 ? "commit" : "commits"}`,
      progressAria: (title: string, done: number, total: number) =>
        `${title} progress ${done}/${total}`,
      daysAgo: (days: number | null) => {
        if (days === null || days < 0) return "No activity";
        if (days === 0) return "Active on sync day";
        if (days === 1) return "1 day ago";
        return `${days} days ago`;
      },
      courseStatus: (status: string) => {
        switch (status) {
          case "in-progress":
            return "In Progress";
          case "paused":
            return "Paused";
          case "done":
            return "Completed";
          case "not-started":
            return "Not Started";
          case "project":
            return "Project";
          default:
            return "Unknown";
        }
      },
      itemState: (state: string) => {
        switch (state) {
          case "✅":
            return "Done";
          case "🚧":
            return "In Progress";
          case "⏸️":
            return "Paused";
          case "⏭️":
            return "Skipped";
          default:
            return "Todo";
        }
      },
    };
  }

  return {
    htmlLang: "zh-CN",
    pageTitle: "看板 · CS Five",
    brandMain: "看板",
    brandSub: "CS Five",
    loading: "加载中…",
    themeAria: "切换浅色或深色主题",
    themeTitle: "切换主题",
    overviewAria: "学习总览",
    coursesAria: "在学课程",
    rhythmAria: "提交记录",
    heatmapAria: "近半年提交热力图",
    lessons: "章节",
    streakDays: "天连续",
    bestDays: "天最长",
    allDone: "全部章节已完成",
    pausedAt: "暂停于",
    workingOn: "进行中",
    nextUp: "下一节",
    notes: "笔记",
    repo: "仓库",
    rhythmTitle: "近半年提交",
    scopeAria: "节奏范围",
    all: "全部",
    coursesOnly: "仅课程",
    showAll: "查看全部",
    last30d: (c: number, p: number) => `近 30 天 · 课程 ${c} · 项目 ${p}`,
    less: "少",
    more: "多",
    syncedLabel: "同步于",
    syncedTip: (iso: string) => {
      const d = new Date(iso);
      return Number.isNaN(d.getTime())
        ? `同步于 ${iso}`
        : `同步于 ${d.toLocaleString("zh-CN", { dateStyle: "medium", timeStyle: "short" })}`;
    },
    monthLabel: (monthIdx: number) => `${monthIdx + 1}月`,
    commitTip: (d: string, n: number) => `${d} · ${n} 次提交`,
    progressAria: (title: string, done: number, total: number) =>
      `${title} 进度 ${done}/${total}`,
    daysAgo: (days: number | null) => {
      if (days === null || days < 0) return "暂无记录";
      if (days === 0) return "同步日活跃";
      if (days === 1) return "1 天前";
      return `${days} 天前`;
    },
    courseStatus: (status: string) => {
      switch (status) {
        case "in-progress":
          return "进行中";
        case "paused":
          return "暂停";
        case "done":
          return "已完成";
        case "not-started":
          return "未开始";
        case "project":
          return "长期项目";
        default:
          return "未知";
      }
    },
    itemState: (state: string) => {
      switch (state) {
        case "✅":
          return "已完成";
        case "🚧":
          return "进行中";
        case "⏸️":
          return "暂停";
        case "⏭️":
          return "已跳过";
        default:
          return "待开始";
      }
    },
  };
}
