import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import { build } from "esbuild";
import { output, readArchives } from "../../scripts/release-artifacts.mjs";

const app = new URL("./app/", import.meta.url);
const ui = (await readArchives()).find(pkg => pkg.name === "@molcrafts/ui");

for (const version of ["18.0.0", "18.3.1"]) {
  test(`C2.4, C7.4, C8.2 — packed UI in a plug-in with external React ${version}`, async t => {
    const dir = await mkdtemp(join(tmpdir(), "molcrafts-react-peer-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    await writeFile(join(dir, "package.json"), JSON.stringify({
      private: true,
      dependencies: {
        "@fluentui/react-components": "9.75.3", "@fluentui/react-icons": "2.0.347",
        react: version, "react-dom": version,
      },
      devDependencies: { "@types/react": "18.3.1", "@types/react-dom": "18.3.1" },
    }));
    execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: dir, stdio: "inherit" });
    execFileSync("npm", ["install", "--strict-peer-deps", "--save-exact", "--no-audit", "--no-fund", join(output, ui.file)],
      { cwd: dir, stdio: "inherit" });
    execFileSync("npm", ["ls", "react", "react-dom"], { cwd: dir, stdio: "pipe" });
    const lock = JSON.parse(await readFile(join(dir, "package-lock.json"), "utf8"));
    for (const name of ["react", "react-dom"]) {
      const copies = Object.entries(lock.packages).filter(([path]) => path.endsWith("node_modules/" + name));
      assert.deepEqual(copies.map(([path, pkg]) => [path, pkg.version]), [["node_modules/" + name, version]]);
    }
    await mkdir(join(dir, "src"));
    for (const file of ["brand.ts", "document-theme.ts", "document.css", "css.d.ts"]) {
      await copyFile(new URL("src/" + file, app), join(dir, "src", file));
    }
    await copyFile(new URL("src/molplot-mark.svg", app), join(dir, "molplot-mark.svg"));
    await copyFile(new URL("react18-panel.tsx", app), join(dir, "panel.tsx"));
    await copyFile(new URL("../../tsconfig.base.json", import.meta.url), join(dir, "tsconfig.json"));
    // TypeScript 7 exports no bin subpath: find tsc beside its package.json.
    const typescript = new URL(".", import.meta.resolve("typescript/package.json"));
    const tsc = fileURLToPath(new URL(JSON.parse(await readFile(new URL("package.json", typescript), "utf8")).bin.tsc, typescript));
    execFileSync(process.execPath, [tsc, "--noEmit", "--skipLibCheck", "false"], { cwd: dir, stdio: "inherit" });

    // DSH bundles the JSX runtime and React DOM. Its loader supplies the bare React import.
    const result = await build({
      absWorkingDir: dir, entryPoints: ["panel.tsx"], outfile: "panel.js", bundle: true,
      platform: "browser", format: "cjs", jsx: "automatic", metafile: true,
      banner: { js: "loadPanel(function (require) { const module = { exports: {} };" },
      footer: { js: "return module.exports; });" },
      define: { "process.env.NODE_ENV": '"production"' },
      plugins: [{ name: "host-react", setup(builder) {
        builder.onResolve({ filter: /^react$/ }, () => ({ path: "react", external: true }));
      } }],
    });
    const imports = Object.values(result.metafile.outputs).flatMap(out => out.imports.map(dep => dep.path));
    assert.deepEqual([...new Set(imports)], ["react"]);
    await writeFile(join(dir, "index.html"), `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Measurement panel</title>
<link rel="stylesheet" href="./panel.css"><header id="header"></header>
<main><div id="panel"></div><div id="controls"></div>
<div id="notice" style="position:relative;min-height:96px"></div></main>
<script src="./node_modules/react/umd/react.production.min.js"></script>
<script>
function loadPanel(factory) {
  factory(name => {
    if (name === "react") return window.React;
    throw Error("Unknown host module: " + name);
  });
}
</script>
<script src="./panel.js"></script></html>`);
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(join(dir, "index.html")).href);
    const hostReact = createRequire(join(dir, "package.json"))("react");
    assert.equal(await page.evaluate(() => window.React.version), hostReact.version);
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("Could not load measurements.csv.");
    const details = alert.getByRole("button", { name: "Details" });
    await expect(details).toHaveAttribute("aria-expanded", "false");
    await details.press("Enter");
    await expect(details).toBeFocused();
    await expect(details).toHaveAttribute("aria-expanded", "true");
    await expect(alert.getByText("Missing column: absorbance")).toBeVisible();
    await alert.getByRole("button", { name: "Dismiss" }).press("Space");
    await expect(alert).toHaveCount(0);
    await expect(page.getByText("Measurement view restored.")).toBeVisible();

    const header = page.locator("#header");
    await header.getByRole("button", { name: "Units" }).press("Enter");
    await header.getByRole("menuitem", { name: "Nanometers" }).click();
    await expect(header.getByRole("group", { name: "MolPlot: Measurements" }).getByText("Nanometers", { exact: true })).toBeVisible();
    await expect(page.locator("#notice").getByRole("status")).toBeVisible();
    await page.locator("#controls").getByRole("button", { name: "Close preview" }).click();
    for (const id of ["header", "notice"]) {
      assert.deepEqual(await page.locator("#" + id).evaluate(el =>
        [el.shadowRoot.childElementCount, el.shadowRoot.adoptedStyleSheets.length]), [0, 0]);
    }
    assert.deepEqual(errors, []);
  });
}
