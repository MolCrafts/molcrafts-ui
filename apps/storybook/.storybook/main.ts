import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mergeRsbuildConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import type { StorybookConfig } from "storybook-react-rsbuild";

const config: StorybookConfig = {
  framework: "storybook-react-rsbuild",
  rsbuildFinal: config => mergeRsbuildConfig(config, { plugins: [pluginReact()] }),
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  env: (env) => ({
    ...env,
    STORYBOOK_CONFORMANCE_REPORT: execFileSync(process.execPath, [
      fileURLToPath(new URL("./conformance-report.mjs", import.meta.url)),
    ], { encoding: "utf8" }).trim(),
  }),
};
export default config;
