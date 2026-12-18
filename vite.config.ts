import { readFileSync } from "node:fs";
import path from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createServer, defineConfig, type Plugin } from "vite";

const VIRTUAL_DATA_ID = "virtual:dashboard-data";
const RESOLVED_VIRTUAL_DATA_ID = `\0${VIRTUAL_DATA_ID}`;

function dashboardDataPlugin(): Plugin {
  const dataPath = path.resolve(import.meta.dirname, "public/data/dashboard.json");

  return {
    name: "dashboard-data",
    resolveId(id) {
      if (id === VIRTUAL_DATA_ID) return RESOLVED_VIRTUAL_DATA_ID;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_DATA_ID) return;
      this.addWatchFile(dataPath);
      const raw = readFileSync(dataPath, "utf-8");
      return `export const dashboardData = ${raw};`;
    },
    handleHotUpdate({ file, server }) {
      if (file === dataPath) {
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
