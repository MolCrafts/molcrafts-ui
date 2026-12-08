// C10.1 and C10.2. Audit what pnpm actually packs, including lazy imports.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile, glob } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import ts from "typescript";
import { archiveName } from "./release-artifacts.mjs";
import { retiredModule } from "../packages/conformance/src/rules.mjs";

const esm = path => ({ types: `./dist/${path}.d.ts`, import: `./dist/${path}.js` });
const surface = {
  "@molcrafts/ui": { "./preview": esm("preview/mount"), "./shadow": esm("shadow/index"), "./react-error": esm("error/react"), "./native-error": esm("error/native") },
  "@molcrafts/ui-vega": { ".": esm("index"), "./preset": esm("scienceplots"), "./view": esm("render") },
  "@molcrafts/ui-vega-lite": { ".": esm("index"), "./element": esm("element"), "./browser.js": "./dist/browser/browser.js" },
  "@molcrafts/ui-conformance": { ".": "./src/index.mjs" },
};
const plan = JSON.parse(await readFile("release/plan.json", "utf8"));
function checkImport(specifier) {
  assert.ok(!retiredModule(specifier), `Retired import: ${specifier}`);
}
export async function verifyPackages(updateSizeBudget = false) {
  const archives = [];
  const packages = [];
  for await (const file of glob("packages/*/package.json")) packages.push(JSON.parse(await readFile(file, "utf8")).name);
  assert.deepEqual(packages.sort(), Object.keys(surface).sort());
  assert.deepEqual(plan.packages.map(pkg => pkg.name).sort(), packages);
  const budgets = {};
  const budgetFile = "release/size-budget.json";
  // The real path: esbuild reports inputs by it, and macOS's tmpdir is a symlink.
  const temp = await realpath(await mkdtemp(join(tmpdir(), "molcrafts-entries-")));
  const entries = new Map();
  const reachable = new Set();
  const packedFiles = [];
  const peers = ["react", "react-dom", "@fluentui/react-components", "@fluentui/react-icons"];

  const audit = {
    name: "public-boundary",
    setup(builder) {
      builder.onResolve({ filter: /^[^./]/ }, ({ path }) => {
        checkImport(path);
        if (entries.has(path)) return { path: entries.get(path) };
      });
    },
  };
  async function bundle(key, entry, node = false) {
    // Node built-ins are host APIs for the conformance command.
    const result = await build({
      entryPoints: [entry], platform: "browser", format: "esm", target: "es2022",
      bundle: true, minify: true, write: false, metafile: true, external: node ? [...peers, "node:*"] : peers, plugins: [audit],
      define: { "process.env.NODE_ENV": '"production"' },
    });
    for (const file of Object.keys(result.metafile.inputs)) {
      reachable.add(resolve(file));
      if (key === "@molcrafts/ui/react-error") {
        assert.doesNotMatch(file, /\/(?:dist\/(?:preview|shadow|error\/native)|@fluentui\/web-components\/)/,
          "The React error entry must load independently of preview, shadow and native hosts");
      }
      const installed = file.split("/node_modules/").at(-1);
      if (installed !== file) {
        const name = installed.split("/").slice(0, installed.startsWith("@") ? 2 : 1).join("/");
        checkImport(name);
      }
      if (!key.startsWith("@molcrafts/ui-vega-lite")) assert.doesNotMatch(installed, /^vega-lite\//);
      if (!key.startsWith("@molcrafts/ui-vega") || key.endsWith("/preset")) assert.doesNotMatch(installed, /^vega\//);
    }
    if (key === "@molcrafts/ui/native-error") {
      for (const output of Object.values(result.metafile.outputs)) {
        assert.deepEqual(output.imports, [], "Native error hosts require a self-contained browser bundle without React peers");
      }
    }
    assert.ok(result.outputFiles[0].contents.length > 0, `Empty entry after bundling: ${key}`);
    return gzipSync(result.outputFiles[0].contents, { level: 9 }).length;
  }

  try {
    for (const { name, directory } of plan.packages) {
      const source = JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
      assert.notEqual(source.private, true);
      assert.equal(source.version, plan.release.target);
      const dir = join(temp, name.split("/")[1]);
      await mkdir(dir);
      execFileSync("pnpm", ["pack", "--pack-destination", dir], { cwd: directory, stdio: "pipe" });
      const archive = join(dir, archiveName(name, source.version));
      const files = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split("\n");
      for (const file of files) assert.ok(file.startsWith("package/") && !file.split("/").includes(".."), file);
      execFileSync("tar", ["-xzf", archive, "-C", dir]);
      const packed = join(dir, "package");
      const manifest = JSON.parse(await readFile(join(packed, "package.json"), "utf8"));
      assert.equal(manifest.name, name);
      assert.equal(manifest.version, plan.release.target);
      assert.equal(manifest.license, plan.license);
      assert.equal(manifest.repository.directory, directory);
      assert.equal(manifest.publishConfig.access, "public");
      assert.ok(!manifest.scripts?.publish && !manifest.scripts?.postpublish);
      assert.equal(await readFile(join(packed, "LICENSE"), "utf8"), await readFile("LICENSE", "utf8"));
      const notices = ["THIRD_PARTY_NOTICES.md"];
      if (source.peerDependencies?.["@fluentui/react-components"]) notices.push("NOTICE.md");
      for (const notice of notices) assert.ok((await readFile(join(packed, notice), "utf8")).length > 100);
      archives.push({ manifest, files, file: basename(archive), bytes: await readFile(archive) });
      assert.deepEqual(manifest.exports, source.exports);
      assert.deepEqual(manifest.exports, surface[name], name);
      for (const [dependency, version] of Object.entries({ ...manifest.dependencies, ...manifest.optionalDependencies, ...manifest.peerDependencies })) {
        assert.doesNotMatch(version, /^(?:workspace:|file:|link:)/);
        if (dependency.startsWith("@molcrafts/")) {
          assert.ok(packages.includes(dependency));
          assert.equal(version, plan.release.target);
        }
        if (dependency !== "@molcrafts/ui") checkImport(dependency);
      }
      const bin = manifest.bin ?? {};
      assert.deepEqual(Object.keys(bin), name === "@molcrafts/ui-conformance" ? ["molcrafts-ui-conformance"] : []);
      const publicEntries = [...Object.entries(manifest.exports).map(([key, target]) => [name + key.slice(1), target]), ...Object.entries(bin)];
      for (const [key, target] of publicEntries) {
        if (typeof target !== "string") assert.deepEqual(Object.keys(target).sort(), ["import", "types"]);
        for (const path of typeof target === "string" ? [target] : Object.values(target)) {
          assert.ok(path.startsWith("./") && !path.split("/").includes(".."));
          await Promise.all([readFile(join(directory, path)), readFile(join(packed, path))]);
        }
        entries.set(key, join(packed, target.import ?? target));
      }
      for await (const file of glob("**/*", { cwd: packed, withFileTypes: true })) {
        if (file.isDirectory()) continue;
        assert.ok(file.isFile());
        const path = join(file.parentPath, file.name);
        const local = relative(packed, path);
        if (/^(LICENSE|README.md|NOTICE.md|THIRD_PARTY_NOTICES.md|CHANGELOG.md|package.json)$/.test(local)) continue;
        assert.match(local, name === "@molcrafts/ui-conformance" ? /^src\/.+\.mjs$/ : /^dist\/.+\.(js|d\.ts)$/);
        if (name === "@molcrafts/ui") assert.match(local, /^dist\/(error|preview|shadow)\//);
        packedFiles.push(path);
        if (local.endsWith(".d.ts")) {
          const types = ts.preProcessFile(await readFile(path, "utf8"), true);
          for (const imported of types.importedFiles) checkImport(imported.fileName);
        }
      }
      // Resolve third-party packages using the pinned install, and workspace imports
      // using the packed exports above. Keep the unpacked files themselves isolated.
      await symlink(resolve(directory, "node_modules"), join(dir, "node_modules"), "dir");
    }
    for (const [key, entry] of entries) {
      budgets[key] = await bundle(key, entry, key === "@molcrafts/ui-conformance" || key === "molcrafts-ui-conformance");
    }
    // Rslib has already linked the browser distribution. Check the graph before
    // that link too, while the third-party package names are still observable.
    await bundle("@molcrafts/ui-vega-lite/browser.js", resolve("packages/vega-lite/src/browser/browser.ts"));
    for (const file of packedFiles) {
      const js = file.replace(/\.d\.ts$/, ".js");
      assert.ok(reachable.has(js), `Unexpected module in tarball: ${file}`);
    }
    await import("./verify-storybook-coverage.mjs");
    await import("./verify-conformance.mjs");
    if (updateSizeBudget) {
      await writeFile(budgetFile, JSON.stringify(budgets, null, 2) + "\n");
    } else {
      const record = JSON.parse(await readFile(budgetFile, "utf8"));
      assert.deepEqual(Object.keys(record).sort(), Object.keys(budgets).sort());
      for (const [key, bytes] of Object.entries(budgets)) {
        assert.ok(bytes <= record[key] * 1.05, `${key}: ${bytes} gzip bytes exceeds budget ${record[key]} + 5%`);
      }
    }
    console.table(budgets);
    return archives;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

if (import.meta.main) await verifyPackages(process.argv.includes("--update-size-budget"));
