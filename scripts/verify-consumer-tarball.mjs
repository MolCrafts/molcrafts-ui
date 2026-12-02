import { readArchives } from "./release-artifacts.mjs";
import { createHash } from "node:crypto";
import { execFile, execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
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
  const manifest = JSON.parse(await readFile(new URL("package.json", fixture), "utf8"));
  for (const { name, version } of packages) manifest.dependencies[name] = version;
  manifest.packageManager = workspace.packageManager;
  await writeFile(join(temp, "package.json"), JSON.stringify(manifest, null, 2));
  await writeFile(join(temp, "pnpm-workspace.yaml"), `packages: []\nregistries:\n  '@molcrafts': ${url}/\nallowBuilds:\n  esbuild: true\n`);
  await cp(new URL("src/", fixture), join(temp, "src"), { recursive: true });
  for (const file of ["rsbuild.config.ts", "rsbuild.shadow.config.ts", "index.html", "ui-conformance.json"]) {
    await cp(new URL(file, fixture), join(temp, file));
  }
  await cp(new URL("../tsconfig.base.json", import.meta.url), join(temp, "tsconfig.json"));
  await promisify(execFile)("pnpm", ["install", "--no-frozen-lockfile"], { cwd: temp });
  for (const args of [["exec", "tsc", "--noEmit"], ["build"], ["exec", "molcrafts-ui-conformance"]]) {
    execFileSync("pnpm", args, { cwd: temp, stdio: "inherit" });
  }
  console.log("Independent consumer passed types, Rsbuild and conformance using the four checksummed archives.");
} finally {
  server.close();
  await rm(temp, { recursive: true, force: true });
}
