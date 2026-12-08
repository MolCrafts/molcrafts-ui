/** Check a UI source tree against the static clauses of the MolCrafts UI constitution. */
import { checkMarkup } from "./field-appearance.mjs";
import { access, readFile } from "node:fs/promises";
import { checkBrand } from "./brand.mjs";
import { checkAliases } from "./config.mjs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { checkManifest, checkScript, checkStyle } from "./rules.mjs";
import { globToRegExp, walk, SCRIPT, STYLE } from "./scan.mjs";

const DEFAULT_IGNORE = ["**/*.test.*", "**/*.spec.*", "**/__tests__/**", "**/__fixtures__/**", "**/*.d.ts"];
const LOCKFILES = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock"];

/**
 * Names of the official Fluent tokens, read from the Fluent packages installed
 * for the checked tree, so the list always matches the version in use.
 */
function officialTokens(dir, host) {
  const require = createRequire(join(dir, "package.json"));
  const native = host === "native";
  const fromFluent = createRequire(require.resolve(native ? "@fluentui/web-components" : "@fluentui/react-components"));
  const { webLightTheme } = fromFluent(native ? "@fluentui/tokens" : "@fluentui/react-theme");
  return new Set(Object.keys(webLightTheme));
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function lockfileAbove(dir) {
  for (let at = dir; ; at = dirname(at)) {
    for (const name of LOCKFILES) if (await exists(join(at, name))) return true;
    if (dirname(at) === at) return false;
  }
}

async function loadConfig(configPath) {
  const path = resolve(configPath);
  const config = JSON.parse(await readFile(path, "utf8"));
  for (const field of ["host", "roots"]) {
    if (config[field] === undefined) throw new Error(`${configPath}: "${field}" is required`);
  }
  if (!["react", "native"].includes(config.host)) throw new Error(`${configPath}: "host" is "react" or "native"`);
  const fields = ["host", "roots", "libraries", "plainCss", "foreignProperties", "brand", "scientificColor", "ignore", "includeStories"];
  for (const field of Object.keys(config)) {
    if (!fields.includes(field)) throw new Error(`${configPath}: unknown configuration field "${field}"`);
  }
  return { dir: dirname(path), config };
}

/** All findings of one configuration, sorted by file and line. */
export async function check(configPath) {
  const { dir, config } = await loadConfig(configPath);
  const ctx = {
    config,
    official: officialTokens(dir, config.host),
    scientific: Object.keys(config.scientificColor ?? {}).filter((key) => key.includes("*")).map(globToRegExp),
  };
  const ignore = [...DEFAULT_IGNORE, ...(config.includeStories ? [] : ["**/*.stories.*"]), ...(config.ignore ?? [])].map(globToRegExp);
  const findings = [];
  for (const root of config.roots) {
    for (const name of await walk(join(dir, root), name => SCRIPT.test(name) || STYLE.test(name) || /\.html?$/i.test(name))) {
      const file = relative(dir, join(dir, root, name)).split(sep).join("/");
      if (ignore.some((pattern) => pattern.test(file))) continue;
      const text = await readFile(join(dir, file), "utf8");
      if (SCRIPT.test(file)) {
        checkScript(ctx, file, text, findings);
      } else if (STYLE.test(file)) checkStyle(ctx, file, text, findings);
      else checkMarkup(text, 1, (line, message, rule = "C5.1") => findings.push({ rule, file, line, message }));
    }
  }
  if (config.brand) {
    const path = resolve(dir, config.brand);
    if (await exists(path)) findings.push(...checkBrand(config.brand, await readFile(path, "utf8")));
    else findings.push({ rule: "C2.7", file: config.brand, line: 1, message: "Declared brand file is missing." });
  }
  checkManifest(ctx, "package.json", await readFile(join(dir, "package.json"), "utf8"), await lockfileAbove(dir), findings);
  findings.push(...await checkAliases(dir));
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.rule.localeCompare(b.rule));
  return { findings };
}
