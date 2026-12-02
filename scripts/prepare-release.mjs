import { checksums, output, sha256 } from "./release-artifacts.mjs";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { verifyPackages } from "./verify-packages.mjs";
import plan from "../release/plan.json" with { type: "json" };

const archives = await verifyPackages();
await mkdir(output, { recursive: true });
const stage = await mkdtemp(join(output, ".prepare-"));
try {
  const packages = [];
  for (const { manifest, file, files, bytes } of archives) {
    await writeFile(join(stage, file), bytes);
    packages.push({
      name: manifest.name, version: manifest.version, file, files, bytes: bytes.length,
      sha256: sha256(bytes),
      exports: manifest.exports, dependencies: manifest.dependencies ?? {},
    });
  }
  await writeFile(join(stage, "SHA256SUMS"), checksums(packages));
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
  const report = {
    schemaVersion: 1, gitCommit: git("rev-parse", "HEAD"), workingTreeDirty: Boolean(git("status", "--porcelain")),
    release: plan.release, remaining: plan.remaining, packages,
  };
  await writeFile(join(stage, "report.json"), JSON.stringify(report, null, 2) + "\n");
  for (const { file } of packages) await rename(join(stage, file), join(output, file));
  for (const file of await readdir(output)) {
    if (file.endsWith(".tgz") && !packages.some(pkg => pkg.file === file)) await rm(join(output, file));
  }
  await rename(join(stage, "SHA256SUMS"), join(output, "SHA256SUMS"));
  await rename(join(stage, "report.json"), join(output, "report.json"));
  console.log(`Wrote four audited archives and SHA256SUMS to ${output}.`);
} finally {
  await rm(stage, { recursive: true, force: true });
}
