import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { checksums, output, readArchives } from "./release-artifacts.mjs";
import plan from "../release/plan.json" with { type: "json" };

assert.ok(process.argv[2], "Supply a consumer artifact destination");
const destination = resolve(process.argv[2]);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const report = JSON.parse(await readFile(join(output, "report.json"), "utf8"));
const commit = git("rev-parse", "HEAD");
assert.equal(git("status", "--porcelain"), "", "Export requires a committed producer");
assert.equal(report.gitCommit, commit);
assert.equal(report.workingTreeDirty, false);
const archives = await readArchives();
const metadata = ({ name, version, file, sha256 }) => ({ name, version, file, sha256 });
const packages = archives.map(metadata);
assert.deepEqual(report.packages.map(metadata), packages);

await mkdir(destination, { recursive: true });
for (const { file, bytes } of archives) await writeFile(join(destination, file), bytes);
await writeFile(join(destination, "SHA256SUMS"), checksums(packages));
const provenance = { repository: plan.repository, commit, packages };
await writeFile(join(destination, "provenance.json"), JSON.stringify(provenance, null, 2) + "\n");
console.log(`Exported ${packages.length} checksummed archives from commit ${commit}.`);
