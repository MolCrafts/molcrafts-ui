import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { moduleImports } from "./module-imports.mjs";

const imports = new Set();
async function indexImports(file) {
  const found = moduleImports(await readFile(file, "utf8"), { jsx: file.endsWith(".tsx"), values: true });
  for (const specifier of found) imports.add(specifier);
}
for await (const story of glob("apps/storybook/src/**/*.stories.tsx")) await indexImports(story);
// The Node API is executed during Storybook setup. Its actual result appears in this story.
const reportStory = await readFile("apps/storybook/src/hosts/conformance.stories.tsx", "utf8");
assert.match(reportStory, /process\.env\.STORYBOOK_CONFORMANCE_REPORT/);
await indexImports("apps/storybook/.storybook/conformance-report.mjs");
for await (const file of glob("packages/*/package.json")) {
  const pkg = JSON.parse(await readFile(file, "utf8"));
  for (const key of Object.keys(pkg.exports)) {
    const specifier = pkg.name + key.slice(1);
    assert.ok(imports.has(specifier), `Missing integration story using ${specifier}`);
    console.log(`Story covers ${specifier}`);
  }
}
