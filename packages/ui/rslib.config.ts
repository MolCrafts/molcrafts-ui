import { readFileSync } from "node:fs";
import { defineConfig } from "@rslib/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  plugins: [pluginReact()],
  lib: [{ format: "esm", bundle: false, dts: true, outBase: "./src" }],
  source: {
    entry: { index: ["./src/**/*.ts", "./src/**/*.tsx"] },
    define: Object.fromEntries(["diamond_dismiss_20_filled", "chevron_right_20_regular", "dismiss_20_regular"].map(name => [
      "FLUENT_" + name.toUpperCase(),
      JSON.stringify(readFileSync(new URL(import.meta.resolve(`@fluentui/svg-icons/icons/${name}.svg`)), "utf8")),
    ])),
  },
  output: { target: "web", distPath: { root: "dist" } },
});
