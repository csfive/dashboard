import { readFileSync } from "node:fs";
import path from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createServer, defineConfig, type Plugin } from "vite";

const VIRTUAL_DATA_ID = "virtual:dashboard-data";
const RESOLVED_VIRTUAL_DATA_ID = `\0${VIRTUAL_DATA_ID}`;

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

      const rawCommits = JSON.parse(readFileSync(commitsPath, "utf-8"));
      const commitsData = {
        owner: rawCommits.owner,
        synced_at: rawCommits.synced_at,
        commits: rawCommits.commits.map(
          ({ repo, group, date }: { repo: string; group: string; date: string }) => ({
            repo,
            group,
            date: date.slice(0, 10),
          }),
        ),
      };
      const coursesData = JSON.parse(readFileSync(coursesPath, "utf-8"));

      return [
        `export const commitsData = ${JSON.stringify(commitsData)};`,
        `export const coursesData = ${JSON.stringify(coursesData)};`,
      ].join("\n");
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
