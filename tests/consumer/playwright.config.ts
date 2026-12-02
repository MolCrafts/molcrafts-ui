import { defineConfig } from "@playwright/test";

// On a shared host the default port can belong to someone else (X11 forwarding uses 6010 upward).
const port = Number(process.env.MOLCRAFTS_TEST_PORT ?? 6011);
const url = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  use: {
    baseURL: url,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: {
    command: `pnpm --filter @molcrafts/consumer-fixture exec rsbuild preview --port ${port} --host 127.0.0.1`,
    cwd: new URL("../../", import.meta.url).pathname,
    url: `${url}/preview.html`, reuseExistingServer: !process.env.CI,
  },
});
