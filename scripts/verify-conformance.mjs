import { execFileSync } from "node:child_process";

const roots = ["packages/ui", "packages/vega", "packages/vega-lite", "apps/storybook", "tests/consumer/app"];
execFileSync(process.execPath, ["packages/conformance/src/cli.mjs", ...roots.map(root => `${root}/ui-conformance.json`)], { stdio: "inherit" });
execFileSync("pnpm", ["--filter", "@molcrafts/ui-conformance", "test"], { stdio: "inherit" });
