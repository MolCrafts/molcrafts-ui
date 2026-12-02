import { defineConfig } from "@playwright/test";
const url = `http://127.0.0.1:${process.env.MOLCRAFTS_STORYBOOK_PORT ?? 6012}`;
export default defineConfig({
  testDir: ".", testMatch: "*.spec.ts",
  use: {
    baseURL: url,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: {
    command: "node scripts/serve-storybook.mjs", cwd: new URL("../../", import.meta.url).pathname,
    url, reuseExistingServer: false,
  },
});
