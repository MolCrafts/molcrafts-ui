import assert from "node:assert/strict";
import { build } from "esbuild";
import { readArchives } from "./release-artifacts.mjs";
import { createHash } from "node:crypto";
import { execFile, execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import plan from "../release/plan.json" with { type: "json" };
import workspace from "../package.json" with { type: "json" };

const fixture = new URL("../tests/consumer/app/", import.meta.url);
const packages = await readArchives();

// pnpm resolves Vega-Lite's exact Vega dependency by name. Serve the audited
// scope on loopback so direct and transitive dependencies use ordinary resolution.
const routes = new Map();
const server = createServer((request, response) => {
  const body = routes.get(decodeURIComponent(request.url));
  if (!body) return response.writeHead(404).end();
  response.setHeader("Content-Type", Buffer.isBuffer(body) ? "application/octet-stream" : "application/json");
  response.end(body);
});
const temp = await mkdtemp(join(tmpdir(), "molcrafts-consumer-"));
try {
  await new Promise((done, reject) => server.once("error", reject).listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}`;
  for (const { name, manifest, file, bytes } of packages) {
    routes.set("/" + file, bytes);
    routes.set("/" + name, JSON.stringify({
      name, "dist-tags": { [plan.release.channel]: manifest.version },
      versions: { [manifest.version]: { ...manifest, dist: {
        tarball: `${url}/${file}`, integrity: "sha512-" + createHash("sha512").update(bytes).digest("base64"),
      } } },
    }));
  }
  const workspaceConfig = `packages: []\nregistries:\n  '@molcrafts': ${url}/\nallowBuilds:\n  esbuild: true\n`;
  const native = join(temp, "native");
  await mkdir(native);
  await writeFile(join(native, "pnpm-workspace.yaml"), workspaceConfig);
  await writeFile(join(native, "package.json"), JSON.stringify({
    private: true, packageManager: workspace.packageManager,
    dependencies: { "@molcrafts/ui": plan.release.target },
  }));
  await promisify(execFile)("pnpm", ["install", "--no-frozen-lockfile"], { cwd: native });
  const { stdout } = await promisify(execFile)("pnpm", ["list", "--depth", "Infinity", "--json"], { cwd: native });
  assert.doesNotMatch(stdout, /"(?:react|react-dom|@fluentui\/react-[^"]+|vega|vega-lite)":/);
  await build({
    stdin: { contents: 'import { createNativeErrorBar } from "@molcrafts/ui/native-error"; document.body.append(createNativeErrorBar({ sentence: "Could not open the file.", detail: "Missing header" }));', resolveDir: native },
    bundle: true, platform: "browser", write: false,
  });
  console.log("The packed native error entry installs and bundles with no React or chart engine.");

  const manifest = JSON.parse(await readFile(new URL("package.json", fixture), "utf8"));
  for (const { name, version } of packages) manifest.dependencies[name] = version;
  manifest.packageManager = workspace.packageManager;
  await writeFile(join(temp, "package.json"), JSON.stringify(manifest, null, 2));
  await writeFile(join(temp, "pnpm-workspace.yaml"), workspaceConfig);
  await cp(new URL("src/", fixture), join(temp, "src"), { recursive: true });
  for (const file of ["rsbuild.config.ts", "rsbuild.shadow.config.ts", "index.html", "ui-conformance.json"]) {
    await cp(new URL(file, fixture), join(temp, file));
  }
  await cp(new URL("../tsconfig.base.json", import.meta.url), join(temp, "tsconfig.json"));
  await promisify(execFile)("pnpm", ["install", "--no-frozen-lockfile"], { cwd: temp });
  execFileSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { createElement } from "react";
    import { renderToStaticMarkup } from "react-dom/server";
    import { ErrorBar } from "@molcrafts/ui/react-error";
    const sentence = "Could not open measurements.csv.";
    assert.ok(renderToStaticMarkup(createElement(ErrorBar, { sentence, explanation: "Missing column." })).includes(sentence));
  `], { cwd: temp, stdio: "inherit" });
  for (const args of [["exec", "tsc", "--noEmit"], ["build"]]) {
    execFileSync("pnpm", args, { cwd: temp, stdio: "inherit" });
  }
  // The checker is a development tool run from this repository, as downstream projects run it.
  const checker = new URL("../packages/conformance/src/cli.mjs", import.meta.url);
  execFileSync(process.execPath, [checker.pathname, join(temp, "ui-conformance.json")], { stdio: "inherit" });
  console.log(`Independent consumer passed types, Rsbuild and conformance using the ${packages.length} checksummed archives.`);
} finally {
  server.close();
  await rm(temp, { recursive: true, force: true });
}
