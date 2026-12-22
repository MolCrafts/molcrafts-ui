import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Validate the planned prerelease independently of when Changesets consumes the pending changes.
const root = fileURLToPath(new URL("../", import.meta.url));
const read = async path => JSON.parse(await readFile(join(root, path), "utf8"));
const plan = await read("release/plan.json");
const { target, channel } = plan.release;
const pre = await read(".changeset/pre.json");
assert.equal(pre.mode, "pre", "Changesets must be in pre mode for a prerelease");
assert.equal(pre.tag, channel, `Changesets pre tag must be ${channel}`);
assert.ok(target.includes(`-${channel}.`), `${target} is not a ${channel} prerelease`);
const changesets = await read(".changeset/config.json");
assert.deepEqual(changesets.fixed, [plan.packages.map(pkg => pkg.name)]);
for (const pkg of plan.packages) {
  const manifest = await read(join(pkg.directory, "package.json"));
  assert.equal(manifest.name, pkg.name);
  assert.equal(manifest.version, target, `${pkg.name} is ${manifest.version}, not ${target}`);
  assert.notEqual(manifest.private, true, `${pkg.name} must be publishable`);
}
for (const dir of ["", "apps/storybook", "tests/consumer/app"]) {
  const manifest = await read(join(dir, "package.json"));
  assert.equal(manifest.private, true, `${manifest.name} must stay private`);
  if (dir) assert.equal(manifest.version, "0.0.1", "Applications must not get release versions");
}
console.log(`Verified the three package versions and Changesets fixed group on the ${channel} channel.`);
