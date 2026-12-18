import { readFileSync } from "node:fs";
import { defineConfig } from "@rslib/core";
import { pluginReact } from "@rsbuild/plugin-react";

// Dockview's stylesheet without the rules of its named themes: the workspace
// sets every theme variable from the host's Fluent tokens instead.
function dockviewBaseCss(): string {
  const css = readFileSync(new URL(import.meta.resolve("dockview-react/dist/styles/dockview.css")), "utf8");
  const rules: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) {
      rules.push(css.slice(start, i + 1));
      start = i + 1;
    }
  }
  return rules.filter(rule => !rule.slice(0, rule.indexOf("{")).includes(".dockview-theme-")).join("");
}

export default defineConfig({
  plugins: [pluginReact()],
  lib: [{ format: "esm", bundle: false, dts: true, outBase: "./src" }],
  source: {
    entry: { index: ["./src/**/*.ts", "./src/**/*.tsx"] },
    define: {
      ...Object.fromEntries(["diamond_dismiss_20_filled", "chevron_right_20_regular", "dismiss_20_regular"].map(name => [
        "FLUENT_" + name.toUpperCase(),
        JSON.stringify(readFileSync(new URL(import.meta.resolve(`@fluentui/svg-icons/icons/${name}.svg`)), "utf8")),
      ])),
      DOCKVIEW_CSS: JSON.stringify(dockviewBaseCss()),
    },
  },
  output: { target: "web", distPath: { root: "dist" } },
});
