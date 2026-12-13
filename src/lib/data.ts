export type RepoGroup = "course" | "project";

export type Commit = {
  repo: string;
  group: RepoGroup;
  sha: string;
  date: string;
  author: string;
  msg: string;
  is_milestone: boolean;
};

export type CommitsPayload = {
  owner: string;
  author: string;
  synced_at: string;
  commits: Commit[];
};

export type CourseItemState = "✅" | "🚧" | "⏸️" | "⬜" | "⏭️";

export type CourseItem = {
  index: string;
  label: string;
  state: CourseItemState;
  topic_url: string;
  code: string;
  code_url: string;
};

export type CourseStatus = "done" | "in-progress" | "paused" | "not-started" | "project" | "unknown";

export type Course = {
  repo: string;
  title: string;
  subtitle: string;
  subtitle_en?: string;
  group: RepoGroup;
  repo_url: string;
  notes_url: string;
  stars?: number | null;
  items: CourseItem[] | null;
  done: number;
  total: number;
  skipped: number;
  current: CourseItem | null;
  status: CourseStatus;
};

export type CoursesPayload = {
  owner: string;
  synced_at: string;
  courses: Course[];
};

export async function loadCommits(): Promise<CommitsPayload> {
  const res = await fetch("/data/commits.json");
  if (!res.ok) throw new Error("无法加载 commits.json");
  return res.json();
}

export async function loadCourses(): Promise<CoursesPayload> {
  const res = await fetch("/data/courses.json");
  if (!res.ok) throw new Error("无法加载 courses.json");
  return res.json();
}

export const day = (iso: string) => iso.slice(0, 10);

export function localDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return day(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function dayToUtcMs(dayStr: string): number {
  return new Date(dayStr + "T00:00:00Z").getTime();
}

export function diffDays(fromDay: string, toDay: string): number {
  return Math.floor((dayToUtcMs(toDay) - dayToUtcMs(fromDay)) / 86400000);
}

export function shiftDay(dayStr: string, deltaDays: number): string {
  return new Date(dayToUtcMs(dayStr) + deltaDays * 86400000).toISOString().slice(0, 10);
}

export function longestStreak(sortedDays: string[]): number {
  if (sortedDays.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if (diffDays(sortedDays[i - 1], sortedDays[i]) === 1) {
      run++;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }
  return best;
}

/**
 * Current streak relative to referenceDay (snapshot synced_at date).
 * Stays active if there is a commit on referenceDay or referenceDay - 1;
 * drops to 0 once a full day has been missed.
 */
export function currentStreak(dayMap: Record<string, number>, referenceDay: string): number {
  let cursor = referenceDay;
  if (!dayMap[cursor]) {
    const yesterday = shiftDay(referenceDay, -1);
    if (!dayMap[yesterday]) return 0;
    cursor = yesterday;
  }
  let n = 0;
  while (dayMap[cursor]) {
    n++;
    cursor = shiftDay(cursor, -1);
  }
  return n;
}

export function formatDaysAgo(daysAgo: number | null): string {
  if (daysAgo === null || daysAgo < 0) return "暂无记录";
  if (daysAgo === 0) return "同步日活跃";
  if (daysAgo === 1) return "1 天前";
  return `${daysAgo} 天前`;
}

export function statusLabel(status: CourseStatus): string {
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
}

export function itemStateLabel(state: CourseItemState): string {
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
}
