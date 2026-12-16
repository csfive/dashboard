/// <reference types="vite/client" />

declare module "virtual:dashboard-data" {
  export const commitsData: import("./lib/data").CommitsPayload;
  export const coursesData: import("./lib/data").CoursesPayload;
}
