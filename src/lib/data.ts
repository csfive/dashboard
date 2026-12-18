export type RepoGroup = "course" | "project";

export type CourseItemState = "✅" | "🚧" | "⏸️" | "⬜" | "⏭️";

export type CourseItem = {
  index: string;
  label: string;
  state: CourseItemState;
  topic_url: string;
  code: string;
  code_url: string;
};

export type CourseStatus = "done" | "in-progress" | "paused" | "not-started" | "unknown";

export type Course = {
  repo: string;
  title: string;
  subtitle: string;
  subtitle_en?: string;
  group: RepoGroup;
  repo_url: string;
  notes_url: string;
  items: CourseItem[];
  done: number;
  total: number;
  skipped: number;
  current: CourseItem | null;
  status: CourseStatus;
};

export type DashboardData = {
  owner: string;
  syncedAt: string;
  referenceDay: string;
  heatStartMs: number;
  courses: Course[];
  latestRepoDay: Record<string, string>;
  totalDone: number;
  totalLessons: number;
  completionPct: number;
  streak: number;
  bestStreak: number;
  windowCourse: number;
  windowProject: number;
  days: Record<string, number>;
  courseDays: Record<string, number>;
  repoDays: Record<string, Record<string, number>>;
  repoWindowCounts: Record<string, number>;
};

export const HEAT_WEEKS = 26;

export const day = (iso: string) => iso.slice(0, 10);

export function formatDate(d: string): string {
  return d.replace(/-/g, ".");
}

export function localDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return day(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
