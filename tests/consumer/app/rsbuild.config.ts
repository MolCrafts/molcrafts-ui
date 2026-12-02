import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

// Built packages only: no source aliases, no library scan, no stylesheet from the packages.
export default defineConfig({
  plugins: [pluginReact()],
  source: { entry: { history: "./src/history.tsx", fields: "./src/fields.tsx", charts: "./src/charts.tsx", preview: "./src/preview.ts", element: "./src/chart-element.ts", status: "./src/status.tsx" } },
  // A taken port is an error, not a silent move to the next one.
  server: { strictPort: true },
  html: { template: "./index.html", title: "MolCrafts built-package consumer" },
});
