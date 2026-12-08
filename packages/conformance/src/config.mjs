// Read configuration syntax without loading plugins or executing project code.
import { parse, parseExpression } from "@babel/parser";
import { createRequire } from "node:module";
import { readFile, realpath, stat } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { retiredModule } from "./rules.mjs";
import { walk } from "./scan.mjs";

const projectName = /^tsconfig(?:[.-].*)?\.jsonc?$/;
const toolName = /^(?:vite|vitest|webpack|rspack|rsbuild|rslib|rollup|esbuild|jest|playwright|next|astro|svelte|nuxt|babel)(?:[.-][\w.-]+)?\.(?:[cm]?[jt]s|json)$/;
const aliasFields = new Set(["alias", "moduleNameMapper"]);

function children(node) {
  return Object.values(node).flat().filter(child => child && typeof child.type === "string");
}

function visit(node, apply) {
  apply(node);
  for (const child of children(node)) visit(child, apply);
}

function literal(node) {
  if (!node) return;
  if (node.type === "StringLiteral") return node.value;
  if (node.type === "RegExpLiteral") return node.pattern;
  if (node.type === "TemplateLiteral" && !node.expressions.length) return node.quasis[0].value.cooked;
}

function name(node) {
  return node?.name ?? literal(node);
}

function field(object, key) {
  return object?.properties?.find(property => name(property.key) === key)?.value;
}

// Alias keys may use Webpack's exact suffix, Jest anchors or a Vite regexp.
// Only a literal module prefix is evidence. A local directory named "clsx" is not.
function modulePrefix(value) {
  const path = value.replaceAll("\\/", "/").replaceAll("\\.", ".").replace(/^(?:.*\/)?node_modules\//, "");
  return path.replace(/^\^/, "").replace(/\$$/, "").split(/[(\[|?]/, 1)[0].replace(/\/\*$/, "");
}

function checkMap(map, report, resolveExpression) {
  const seen = new Set();
  function inspect(node) {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const binding = resolveExpression?.(node);
    if (binding) {
      inspect(binding);
    } else {
      const value = literal(node);
      if (value !== undefined) report(value, node);
      else if (node.type === "ObjectProperty") {
        if (!node.computed && node.key.type === "Identifier") report(node.key.name, node.key);
        else inspect(node.key);
        inspect(node.value);
      } else {
        for (const child of children(node)) inspect(child);
      }
    }
  }
  inspect(map);
}

function toolSyntax(ast) {
  const bindings = new Map();
  const maps = [];
  const imports = [];
  const exports = new Map();
  visit(ast, node => {
    if (node.type === "VariableDeclarator" && node.id.type === "Identifier") bindings.set(node.id.name, node.init);
    if (node.type === "ImportDeclaration" && node.importKind !== "type") {
      imports.push({ source: node.source.value, specifiers: node.specifiers });
    }
    if (node.type === "CallExpression" && name(node.callee) === "require" && literal(node.arguments[0])) {
      imports.push({ source: literal(node.arguments[0]), call: node });
    }
    if (node.type === "ExportDefaultDeclaration") exports.set("default", node.declaration);
    if (node.type === "ExportNamedDeclaration") {
      for (const decl of node.declaration?.declarations ?? []) exports.set(decl.id.name, decl.init);
      for (const item of node.specifiers) exports.set(name(item.exported), item.local);
    }
    if (node.type === "ObjectProperty" && aliasFields.has(name(node.key))) maps.push(node.value);
    if (node.type === "AssignmentExpression" && node.left.type === "MemberExpression") {
      const property = name(node.left.property);
      if (name(node.left.object) === "module" && property === "exports") exports.set("default", node.right);
      if (name(node.left.object) === "exports") exports.set(property, node.right);
      if (aliasFields.has(property)) maps.push(node.right);
      if (aliasFields.has(name(node.left.object.property))) maps.push(node.left.property, node.right);
    }
    // Rollup's alias plugin takes {entries: ...}.
    if (node.type === "CallExpression" && name(node.callee) === "alias") maps.push(field(node.arguments[0], "entries"));
  });
  return { bindings, maps, imports, exports };
}

function inside(root, path) {
  const name = relative(root, path);
  return name !== ".." && !name.startsWith(".." + sep) && !isAbsolute(name);
}

async function localFile(root, from, specifier, extensions) {
  const path = resolve(dirname(from), specifier);
  if (!inside(root, path)) return;
  for (const suffix of extensions) {
    const file = path + suffix;
    try {
      if (!(await stat(file)).isFile()) continue;
      return realpath(file);
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
  }
}

export async function checkAliases(projectRoot) {
  // Followed files are compared by real path (see localFile), so the root is too:
  // a project under a symlinked directory (macOS's tmpdir) stays inside itself.
  const root = await realpath(projectRoot);
  const findings = [];
  const inspected = new Set();
  const tools = new Map();
  const required = new WeakMap();
  const locations = new Set();
  function report(value, node) {
    const file = relative(root, node.loc.filename);
    const location = file + ":" + node.start;
    if (retiredModule(modulePrefix(value)) && !locations.has(location)) {
      locations.add(location);
      findings.push({ rule: "C1.3", file, line: node.loc.start.line, message: `alias names a retired module (${value})` });
    }
  }
  async function tool(path) {
    if (tools.has(path)) return tools.get(path);
    const text = await readFile(path, "utf8");
    const json = extname(path) === ".json";
    const ast = json ? parseExpression(text, { sourceFilename: path }) : parse(text, {
      sourceType: "unambiguous", sourceFilename: path, plugins: ["typescript", "jsx"],
    });
    const syntax = toolSyntax(ast);
    if (json) syntax.exports.set("default", ast);
    tools.set(path, syntax);
    for (const dependency of syntax.imports) {
      if (!dependency.source.startsWith(".")) continue;
      const target = await localFile(root, path, dependency.source, ["", ".ts", ".mts", ".cts", ".js", ".mjs", ".cjs", ".json", "/index.ts", "/index.js"]);
      if (!target || !inside(root, target) || !/\.(?:[cm]?[jt]s|json)$/.test(target)) continue;
      const imported = await tool(target);
      if (dependency.call) required.set(dependency.call, imported.exports.get("default"));
      for (const specifier of dependency.specifiers ?? []) {
        const key = specifier.type === "ImportDefaultSpecifier" ? "default" : name(specifier.imported);
        syntax.bindings.set(specifier.local.name, imported.exports.get(key));
      }
    }
    return syntax;
  }
  async function inspect(path, project) {
    if (!inside(root, path) || inspected.has(path)) return;
    inspected.add(path);
    if (project) {
      const ast = parseExpression(await readFile(path, "utf8"), { sourceFilename: path });
      checkMap(field(field(ast, "compilerOptions"), "paths"), report);
      const inherited = field(ast, "extends");
      const bases = inherited?.elements ?? [inherited];
      const references = field(ast, "references")?.elements ?? [];
      const local = [];
      for (const specifier of bases.map(literal).filter(Boolean)) {
        if (specifier.startsWith(".") || specifier.startsWith("/")) local.push(specifier);
        else {
          const require = createRequire(path);
          for (const modules of require.resolve.paths(specifier) ?? []) {
            const target = await localFile(root, path, join(modules, specifier), ["", ".json", "/tsconfig.json"]);
            if (target) { local.push(target); break; }
          }
        }
      }
      local.push(...references.map(item => literal(field(item, "path"))));
      for (const specifier of local) {
        const target = await localFile(root, path, specifier, ["", ".json", "/tsconfig.json"]);
        if (!target && inside(root, resolve(dirname(path), specifier))) {
          throw new Error(`${path}: cannot resolve in-root project ${specifier}`);
        }
        if (target) await inspect(target, true);
      }
    } else if (extname(path) === ".json" || basename(path) === ".babelrc") {
      const ast = parseExpression(await readFile(path, "utf8"), { sourceFilename: path });
      if (basename(path) === "package.json") {
        checkMap(field(ast, "alias"), report);
        const jest = field(ast, "jest");
        if (jest) for (const map of toolSyntax(jest).maps) checkMap(map, report);
        for (const property of field(ast, "scripts")?.properties ?? []) {
          const command = literal(property.value) ?? "";
          for (const match of command.matchAll(/--config(?:=|\s+)["']?([^"'\s;&|]+)/g)) {
            const target = await localFile(root, path, match[1], [""]);
            if (target && /\.(?:[cm]?[jt]s|json)$/.test(target)) await inspect(target, projectName.test(basename(target)));
          }
        }
      } else {
        for (const map of toolSyntax(ast).maps) checkMap(map, report);
      }
    } else {
      await tool(path);
    }
  }
  const files = await walk(root, (name, path) => projectName.test(name) || toolName.test(name) ||
    name === "package.json" || name === ".babelrc" || /\/\.storybook\/main\.[cm]?[jt]s$/.test(path));
  for (const file of files) await inspect(join(root, file), projectName.test(basename(file)));
  const resolveExpression = node => required.get(node) ??
    (node.type === "Identifier" ? tools.get(node.loc.filename)?.bindings.get(node.name) : undefined);
  for (const { maps } of tools.values()) {
    for (const map of maps) checkMap(map, report, resolveExpression);
  }
  return findings;
}
