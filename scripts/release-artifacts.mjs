import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import plan from "../release/plan.json" with { type: "json" };

export const output = fileURLToPath(new URL("../release-artifacts/packages/", import.meta.url));
export const archiveName = (name, version) => `${name.slice(1).replace("/", "-")}-${version}.tgz`;
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
export const checksums = packages => packages.map(pkg => `${pkg.sha256}  ${pkg.file}\n`).join("");

export async function readArchives() {
  const archives = [];
  for (const { name } of plan.packages) {
    const version = plan.release.target;
    const file = archiveName(name, version);
    const bytes = await readFile(join(output, file));
    const manifest = JSON.parse(execFileSync("tar", ["-xzO", "package/package.json"], { input: bytes, encoding: "utf8" }));
    assert.equal(manifest.name, name);
    assert.equal(manifest.version, version);
    archives.push({ name, version, manifest, file, bytes, sha256: sha256(bytes) });
  }
  assert.equal(await readFile(join(output, "SHA256SUMS"), "utf8"), checksums(archives));
  return archives;
}
