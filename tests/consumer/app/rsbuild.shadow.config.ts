import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

// React replays mount effects only in development. Serve this page alongside the production fixtures.
export default defineConfig({
  mode: "development",
  plugins: [pluginReact({ fastRefresh: false })],
  source: { entry: { index: "./src/strict-shadow.tsx" } },
  html: { template: "./index.html" },
  server: { base: "/strict-shadow/" },
  output: { distPath: { root: "dist/strict-shadow" } },
});
