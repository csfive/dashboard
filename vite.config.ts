import { readFileSync } from "node:fs";
import path from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createServer, defineConfig, type Plugin } from "vite";

const VIRTUAL_DATA_ID = "virtual:dashboard-data";
const RESOLVED_VIRTUAL_DATA_ID = `\0${VIRTUAL_DATA_ID}`;
const HEAT_WEEKS = 26;
const DAY_MS = 86_400_000;

type RawCommit = { repo: string; group: "course" | "project"; date: string };
type RawCourseItem = {
  index: string;
  label: string;
  state: "✅" | "🚧" | "⏸️" | "⬜" | "⏭️";
  topic_url: string;
  code: string;
  code_url: string;
};
type RawCourse = {
  repo: string;
  title: string;
  subtitle: string;
  subtitle_en?: string;
  group: "course" | "project";
  repo_url: string;
  notes_url: string;
  items: RawCourseItem[] | null;
  done: number;
  total: number;
  skipped: number;
  current: RawCourseItem | null;
  status: "done" | "in-progress" | "paused" | "not-started" | "unknown";
};

function dayToUtcMs(dayStr: string): number {
  return new Date(`${dayStr}T00:00:00Z`).getTime();
}

function shiftDay(dayStr: string, deltaDays: number): string {
  return new Date(dayToUtcMs(dayStr) + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

function computeStreaks(dayCounts: Record<string, number>, referenceDay: string) {
  const sortedDays = Object.keys(dayCounts).sort();
  let best = sortedDays.length > 0 ? 1 : 0;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const diff = Math.floor((dayToUtcMs(sortedDays[i]) - dayToUtcMs(sortedDays[i - 1])) / DAY_MS);
    if (diff === 1) {
      run++;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  let cursor = referenceDay;
  if (!dayCounts[cursor]) {
    const yesterday = shiftDay(referenceDay, -1);
    if (!dayCounts[yesterday]) return { streak: 0, bestStreak: best };
    cursor = yesterday;
  }
  let streak = 0;
  while (dayCounts[cursor]) {
    streak++;
    cursor = shiftDay(cursor, -1);
  }
  return { streak, bestStreak: best };
}

function resolveChapterState(item: RawCourseItem, course: RawCourse): RawCourseItem["state"] {
  if (
    item.state !== "⬜" ||
    course.current?.index !== item.index ||
    course.current.label !== item.label
  ) {
    return item.state;
  }
  if (course.status === "in-progress") return "🚧";
  if (course.status === "paused") return "⏸️";
  return item.state;
}

function buildDashboardData(commitsPath: string, coursesPath: string) {
  const rawCommits = JSON.parse(readFileSync(commitsPath, "utf-8")) as {
    owner: string;
    synced_at: string;
    commits: RawCommit[];
  };
  const rawCourses = JSON.parse(readFileSync(coursesPath, "utf-8")) as {
    owner: string;
    synced_at: string;
    courses: RawCourse[];
  };

  const syncedAt = rawCommits.synced_at || rawCourses.synced_at;
  const syncedDay = syncedAt.slice(0, 10);

  const allDayCounts: Record<string, number> = {};
  const latestRepoDay: Record<string, string> = {};
  let latestCommitDay: string | null = null;

  for (const c of rawCommits.commits) {
    const d = c.date.slice(0, 10);
    allDayCounts[d] = (allDayCounts[d] || 0) + 1;
    if (!latestCommitDay || d > latestCommitDay) latestCommitDay = d;
    if (!latestRepoDay[c.repo] || d > latestRepoDay[c.repo]) latestRepoDay[c.repo] = d;
  }

  const referenceDay =
    latestCommitDay && latestCommitDay > syncedDay ? latestCommitDay : syncedDay;
  const refMs = dayToUtcMs(referenceDay);
  const dowMon = (new Date(refMs).getUTCDay() + 6) % 7;
  const heatStartMs = refMs - dowMon * DAY_MS - (HEAT_WEEKS - 1) * 7 * DAY_MS;
  const heatStartDay = new Date(heatStartMs).toISOString().slice(0, 10);

  const days: Record<string, number> = {};
  const courseDays: Record<string, number> = {};
  const repoDays: Record<string, Record<string, number>> = {};
  const repoWindowCounts: Record<string, number> = {};
  let windowCourse = 0;
  let windowProject = 0;

  for (const c of rawCommits.commits) {
    const d = c.date.slice(0, 10);
    if (d < heatStartDay || d > referenceDay) continue;
    days[d] = (days[d] || 0) + 1;
    if (c.group === "course") {
      windowCourse++;
      courseDays[d] = (courseDays[d] || 0) + 1;
      const byRepo = (repoDays[c.repo] ??= {});
      byRepo[d] = (byRepo[d] || 0) + 1;
      repoWindowCounts[c.repo] = (repoWindowCounts[c.repo] || 0) + 1;
    } else {
      windowProject++;
    }
  }

  const statusOrder: Record<RawCourse["status"], number> = {
    "in-progress": 0,
    paused: 1,
    "not-started": 2,
    done: 3,
    unknown: 4,
  };

  const courses = rawCourses.courses
    .filter((c) => c.group === "course")
    .sort((a, b) => statusOrder[a.status] - statusOrder[b.status])
    .map((course) => ({
      ...course,
      items: (course.items ?? []).map((item) => ({
        ...item,
        state: resolveChapterState(item, course),
      })),
    }));

  const totalDone = courses.reduce((sum, c) => sum + c.done, 0);
  const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);
  const completionPct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;
  const { streak, bestStreak } = computeStreaks(allDayCounts, referenceDay);

  return {
    owner: rawCommits.owner,
    syncedAt,
    referenceDay,
    heatStartMs,
    courses,
    latestRepoDay,
    totalDone,
    totalLessons,
    completionPct,
    streak,
    bestStreak,
    windowCourse,
    windowProject,
    days,
    courseDays,
    repoDays,
    repoWindowCounts,
  };
}

function dashboardDataPlugin(): Plugin {
  const dataDir = path.resolve(import.meta.dirname, "public/data");
  const commitsPath = path.join(dataDir, "commits.json");
  const coursesPath = path.join(dataDir, "courses.json");

  return {
    name: "dashboard-data",
    resolveId(id) {
      if (id === VIRTUAL_DATA_ID) return RESOLVED_VIRTUAL_DATA_ID;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_DATA_ID) return;
      this.addWatchFile(commitsPath);
      this.addWatchFile(coursesPath);
      const dashboardData = buildDashboardData(commitsPath, coursesPath);
      return `export const dashboardData = ${JSON.stringify(dashboardData)};`;
    },
    handleHotUpdate({ file, server }) {
      if (file === commitsPath || file === coursesPath) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_DATA_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      }
    },
  };
}

function prerenderPlugin(): Plugin {
  return {
    name: "prerender-dashboard",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      async handler(html) {
        const ssrServer = await createServer({
          configFile: false,
          plugins: [react(), dashboardDataPlugin()],
          server: { middlewareMode: true },
          appType: "custom",
          logLevel: "silent",
        });
        try {
          const { render } = (await ssrServer.ssrLoadModule("/src/entry-server.tsx")) as {
            render: () => string;
          };
          const appHtml = render();
          return html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
        } finally {
          await ssrServer.close();
        }
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), dashboardDataPlugin(), prerenderPlugin(), cloudflare()],
});
