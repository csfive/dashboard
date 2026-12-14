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

export function getMessages(locale: Locale) {
  if (locale === "en") {
    return {
      htmlLang: "en",
      pageTitle: "CS Five · Dashboard",
      brandMain: "CS Five",
      loading: "Loading…",
      themeAria: "Toggle light or dark theme",
      themeTitle: "Toggle theme",
      overviewAria: "Study overview",
      coursesAria: "Course progress",
      rhythmAria: "Commit activity",
      heatmapAria: "6-month commit heatmap",
      chapters: (done: number, total: number) => `${done}/${total} chapters`,
      streak: (n: number) => `${n}-day commit streak`,
      best: (n: number) => `Best: ${n} ${n === 1 ? "day" : "days"}`,
      latestCommit: (d: string) => `Latest commit: ${d}`,
      completedOn: (d: string) => `Completed ${d}`,
      code: "Code",
      notes: "Notes",
      repo: "Repo",
      rhythmTitle: "Commits in the last 6 months",
      scopeAria: "Rhythm scope",
      all: "All",
      coursesOnly: "Courses",
      showAll: "Show all",
      courseCommits: "Courses",
      projectCommits: "Projects",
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
            return "Not Started";
        }
      },
    };
  }

  return {
    htmlLang: "zh-CN",
    pageTitle: "CS Five · 看板",
    brandMain: "CS Five",
    loading: "加载中…",
    themeAria: "切换浅色或深色主题",
    themeTitle: "切换主题",
    overviewAria: "学习总览",
    coursesAria: "课程进度",
    rhythmAria: "提交记录",
    heatmapAria: "近半年提交热力图",
    chapters: (done: number, total: number) => `已完成 ${done}/${total} 章`,
    streak: (n: number) => `连续提交 ${n} 天`,
    best: (n: number) => `最长 ${n} 天`,
    latestCommit: (d: string) => `最近提交 ${d}`,
    completedOn: (d: string) => `${d} 结课`,
    code: "代码",
    notes: "笔记",
    repo: "仓库",
    rhythmTitle: "近半年提交记录",
    scopeAria: "节奏范围",
    all: "全部",
    coursesOnly: "仅课程",
    showAll: "查看全部",
    courseCommits: "课程",
    projectCommits: "项目",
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
