import { readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
async function locate(name, require) {
  for (const search of require.resolve.paths(name) ?? []) {
    try {
      const dir = await realpath(join(search, name));
      const manifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
      if (manifest.name === name) return { dir, manifest };
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  throw new Error(`Cannot locate installed license for ${name}`);
}
const microsoftNotice = await readFile(join(root, "packages/ui/NOTICE.md"), "utf8");
async function notices(names, require) {
  const found = new Map();
  async function visit(name, require) {
    const { dir, manifest } = await locate(name, require);
    const key = `${manifest.name}@${manifest.version}`;
    if (found.has(key)) return;
    found.set(key, { dir, manifest });
    for (const dependency of Object.keys(manifest.dependencies ?? {})) {
      await visit(dependency, createRequire(join(dir, "package.json")));
    }
  }
  for (const name of names) await visit(name, require);
  const sections = ["# Third-party notices", "", "Generated from installed, lockfile-pinned dependencies by `pnpm build:notices`.", "Dependency closure is conservative: a listed package may be tree-shaken from the browser bundle.", ""];
  for (const [key, { dir, manifest }] of [...found].sort(([a], [b]) => a.localeCompare(b))) {
    if (manifest.name.startsWith("@molcrafts/")) continue;
    sections.push(`## ${key}`, "", `Declared license: ${manifest.license ?? "UNKNOWN"}.`, "");
    if (!manifest.license) throw new Error(`Missing upstream license: ${key}`);
    const files = (await readdir(dir)).filter(file => /^(?:licen[sc]e|notice|copyrightnotice)(?:[.-]|$)/i.test(file));
    if (!files.length) {
      if (!/^@(?:fluentui|microsoft)\//.test(manifest.name) || manifest.license !== "MIT") throw new Error(`Missing upstream license text: ${key}`);
      sections.push("Microsoft MIT terms retained in this package's NOTICE.md.", "", microsoftNotice.slice(microsoftNotice.indexOf("MIT License")), "");
    } else for (const file of files.sort()) sections.push(`### ${file}`, "", await readFile(join(dir, file), "utf8"), "");
  }
  return sections.join("\n");
}
// Packages whose files a build copies into the distribution (packages/ui's
// rslib.config.ts inlines Dockview's stylesheet): their notices ship with it.
const embedded = { "packages/ui": ["dockview-react"] };
const plan = JSON.parse(await readFile(join(root, "release/plan.json"), "utf8"));
for (const { directory } of plan.packages) {
  const manifest = JSON.parse(await readFile(join(root, `${directory}/package.json`), "utf8"));
  const names = [...Object.keys(manifest.dependencies), ...(embedded[directory] ?? [])];
  const text = await notices(names, createRequire(join(root, `${directory}/package.json`)));
  await writeFile(join(root, `${directory}/THIRD_PARTY_NOTICES.md`), text.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").trimEnd() + "\n");
}
