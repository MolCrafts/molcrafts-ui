/**
 * Static checks for Fluent choices and the engineering contracts of the refactor specification.
 */
import { checkControls } from "./controls.mjs";
import { blankComments, lineOf, literals } from "./scan.mjs";

/** C1.3: modules retired by the Fluent refactor. Tested against an import specifier or a dependency name. */
const RETIRED = [
  [/^@molcrafts\/ui$/, "the @molcrafts/ui root barrel"],
  [/^@molcrafts\/ui\/(?:styles\.css|utils|workflow)$/, "a retired @molcrafts/ui entry"],
  [/^@molcrafts\/ui-tokens(?:\/|$)/, "@molcrafts/ui-tokens"],
  [/^@molcrafts\/ui-web-components(?:\/|$)/, "@molcrafts/ui-web-components"],
  [/^@molcrafts\/ui-markdown(?:\/|$)/, "@molcrafts/ui-markdown"],
  [/^@radix-ui\//, "Radix"],
  [/^cmdk(?:\/|$)/, "cmdk"],
  [/^class-variance-authority(?:\/|$)/, "class-variance-authority"],
  [/^tailwind-merge(?:\/|$)/, "tailwind-merge"],
  [/^clsx(?:\/|$)/, "clsx"],
  [/^tailwindcss(?:\/|$)/, "Tailwind"],
  [/^@tailwindcss\//, "Tailwind"],
];

/** C1.1: control kits that stand where Fluent stands. */
const OTHER_KITS = [
  /^@mui\//, /^antd$/, /^@ant-design\/(?!icons)/, /^@chakra-ui\//, /^@mantine\//, /^@headlessui\//,
  /^@base-ui-components\//, /^@ariakit\//, /^react-aria(?:-components)?$/, /^@react-aria\//,
  /^@blueprintjs\//, /^primereact$/, /^@nextui-org\//, /^@heroui\//, /^react-bootstrap$/, /^@shadcn\//,
];

/** C6.1: icon sets other than the official Fluent ones. */
const OTHER_ICONS = [
  /^lucide(?:-react)?$/, /^@heroicons\//, /^react-icons(?:\/|$)/, /^@tabler\/icons/, /^@phosphor-icons\//,
  /^@radix-ui\/react-icons$/, /^@mui\/icons-material/, /^@ant-design\/icons/, /^feather-icons$/, /^react-feather$/,
  /^@iconify\//, /^@fortawesome\//, /^@primer\/octicons/, /^@carbon\/icons/, /^bootstrap-icons$/,
];

/** C3.1: styling systems other than Griffel through Fluent. */
const OTHER_STYLING = [
  /^styled-components$/, /^@emotion\//, /^@stitches\//, /^@vanilla-extract\//, /^styled-jsx/, /^@linaria\//,
  /^@pandacss\//, /^unocss$/, /^@unocss\//, /^twin\.macro$/, /^@griffel\/(?:react|core)$/, /^classnames$/,
];

/** C1.5: specialist interface libraries that must be declared with a reason. */
const SPECIALIST = [
  /^react-resizable-panels$/, /^dockview(?:-react|-core)?$/, /^@flowgram\.ai\//, /^vega(?:-lite|-embed)?$/,
  /^monaco-editor$/, /^@monaco-editor\//, /^codemirror$/, /^@codemirror\//, /^@uiw\//, /^react-markdown$/, /^katex$/,
  /^@xyflow\//, /^reactflow$/, /^@tanstack\/react-(?:table|virtual)$/, /^react-virtuoso$/, /^react-window$/,
  /^sonner$/, /^react-hot-toast$/, /^vaul$/, /^framer-motion$/, /^motion$/, /^@dnd-kit\//, /^react-dnd/,
  /^@floating-ui\//, /^react-day-picker$/, /^recharts$/, /^d3(?:-|$)/, /^plotly/, /^react-plotly/, /^three$/,
  /^@react-three\//, /^@babylonjs\//, /^xterm$/, /^@xterm\//, /^@fluentui-contrib\//, /^@griffel\/shadow-dom$/,
  /^@jupyterlab\//, /^@lumino\//,
];

/** C1.2: Fluent paths that are not public entry points. */
const FLUENT_DEEP = /^@fluentui\/[^/]+\/(?:lib|lib-commonjs|lib-amd|dist|src|unstable)(?:\/|$)/;
const FLUENT_WC_PUBLIC = /^@fluentui\/web-components\/(?:[a-z-]+\.js|theme\/[a-z-]+\.js|utilities\.js|[a-z-]+\/(?:define|define-async|index)\.js|web-components(?:-all)?(?:\.min)?\.js|custom-elements\.json)$/;

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(["'])([^"'\n]+)\1/g;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?(["'])([^"'\n]+)\1/g;

/** A token that reads as a utility class: optional variants, a utility root, a value. */
const UTILITY_ROOT =
  "p|m|px|py|pt|pb|pl|pr|ps|pe|mx|my|mt|mb|ml|mr|ms|me|w|h|min-w|min-h|max-w|max-h|size|gap|gap-x|gap-y|space-x|space-y|" +
  "inset|inset-x|inset-y|top|bottom|left|right|start|end|z|flex|grid|col|row|cols|rows|basis|grow|shrink|order|text|font|" +
  "leading|tracking|bg|border|border-t|border-b|border-l|border-r|border-x|border-y|rounded|rounded-t|rounded-b|rounded-l|" +
  "rounded-r|shadow|ring|outline|opacity|overflow|overflow-x|overflow-y|items|justify|self|place|content|cursor|select|" +
  "pointer-events|transition|duration|ease|delay|animate|fill|stroke|object|aspect|whitespace|break|line-clamp|list|divide|" +
  "divide-x|divide-y|from|via|to|scale|rotate|translate|translate-x|translate-y|origin|decoration|underline-offset|align|" +
  "float|clear|box|resize|scroll|snap|touch|will-change|accent|caret|backdrop|blur|brightness|contrast|grayscale|invert|" +
  "saturate|sepia|drop-shadow|mix-blend|bg-blend|auto-cols|auto-rows|indent|columns|table";
const UTILITY_WORD =
  "flex|grid|block|inline|inline-block|inline-flex|inline-grid|hidden|contents|absolute|relative|fixed|sticky|static|" +
  "isolate|truncate|italic|not-italic|underline|line-through|no-underline|uppercase|lowercase|capitalize|normal-case|" +
  "sr-only|not-sr-only|antialiased|tabular-nums|invisible|visible|collapse|grow|shrink|border|rounded|shadow|ring|" +
  "outline|transition|container|prose";
const UTILITY = new RegExp(
  `^(?:[a-z0-9@\\[\\]=&>*_./-]+:)*!?-?(?:(?:${UTILITY_ROOT})-[\\w\\[\\]/.%#(),:!-]+|${UTILITY_WORD})!?$`,
);
const CLASS_CONTEXT = /(?:class(?:Name)?\s*[=:]\s*\{?\s*|\b(?:cn|clsx|cva|twMerge|mergeClasses|classNames|classList\.(?:add|toggle|remove))\s*\([^()]*)$/;

const HEX = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-zA-Z_-])/g;
const HEX_ONLY = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const CSS_CHARS = /^[#\w\s().,%\/+*-]*$/;
const CSS_SIGNAL = /\d(?:px|rem|em|%)|\b(?:solid|dashed|dotted|double|inset)\b|\(/;
const isCssValue = (value) => CSS_CHARS.test(value) && CSS_SIGNAL.test(value);
const COLOR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[\d.+-]/g;
const NAMED = "white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|silver|maroon|navy|teal|aqua|lime|olive|fuchsia|cyan|magenta|brown";
const NAMED_CSS = new RegExp(`(?:^|[;{\\s])(?:color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke|box-shadow|caret-color|accent-color)\\s*:[^;{}]*?\\b(${NAMED})\\b`, "g");
/** A literal holding CSS declarations: a style sheet, a `<style>` block or `cssText`. */
const EMBEDDED_CSS = /(?:^|[;{\s])(?:--)?[a-z][a-z-]*\s*:[^;{}]+;/;
const NAMED_JS = new RegExp(`\\b(?:color|background|backgroundColor|borderColor|border(?:Top|Bottom|Left|Right)?Color|outlineColor|fill|stroke|caretColor|accentColor)\\s*:\\s*(["'\`])(${NAMED})\\1`, "g");

const PROP_DEF_CSS = /(?:^|[;{\s])(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+)/g;
const PROP_DEF_JS = /(["'])(--[A-Za-z0-9_-]+)\1\s*:\s*(["'`])([^"'`\n]*)\3/g;
const SINGLE_VAR = /^var\(\s*(--[A-Za-z0-9_-]+)\s*(?:,[^()]*)?\)$/;


function finding(rule, file, text, index, message) {
  return { rule, file, line: lineOf(text, index), message };
}

function matchAny(list, value) {
  return list.some((pattern) => pattern.test(value));
}

function packageName(specifier) {
  if (specifier.startsWith("@")) return specifier.split("/").slice(0, 2).join("/");
  return specifier.split("/")[0];
}

function declared(table, value) {
  return Object.keys(table ?? {}).some((name) => value === name || value.startsWith(`${name}/`) || packageName(value) === name);
}

/** Rules that read one import specifier. */
export function retiredModule(specifier) {
  return RETIRED.find(([pattern]) => pattern.test(specifier))?.[1];
}

function checkSpecifier(ctx, file, text, index, specifier, out) {
  if (specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("node:")) return;
  const retired = retiredModule(specifier);
  if (retired) out.push(finding("C1.3", file, text, index, `imports ${retired} (${specifier})`));
  if (matchAny(OTHER_KITS, specifier)) out.push(finding("C1.1", file, text, index, `imports a control library other than Fluent (${specifier})`));
  if (FLUENT_DEEP.test(specifier) && !FLUENT_WC_PUBLIC.test(specifier)) {
    out.push(finding("C1.2", file, text, index, `imports a Fluent path that is not a public entry point (${specifier})`));
  }
  if (matchAny(OTHER_ICONS, specifier)) out.push(finding("C6.1", file, text, index, `imports an icon set other than the official Fluent icons (${specifier})`));
  if (matchAny(OTHER_STYLING, specifier)) out.push(finding("C3.1", file, text, index, `imports a styling system other than Griffel through Fluent (${specifier})`));
  if (matchAny(SPECIALIST, specifier) && !declared(ctx.config.libraries, specifier)) {
    out.push(finding("C1.5", file, text, index, `uses ${packageName(specifier)} without declaring it under "libraries"`));
  }
}

function propertyDefinition(ctx, file, text, index, name, value, out) {
  const bare = name.slice(2);
  if (ctx.official.has(bare)) {
    out.push(finding("C2.2", file, text, index, `assigns the official token ${name}; customize the theme object instead`));
    return;
  }
  // A specialist library's theme variables are set from official tokens; that is their purpose.
  if (Object.keys(ctx.config.foreignProperties ?? {}).some((prefix) => name.startsWith(prefix))) return;
  const single = SINGLE_VAR.exec(value.trim());
  if (single && ctx.official.has(single[1].slice(2))) {
    out.push(finding("C3.3", file, text, index, `${name} is an alias of ${single[1]}`));
    return;
  }
}

function rawColors(ctx, file, text, code, out, css) {
  // The brand ramp is theme data handed to createLightTheme/createDarkTheme (C2.2).
  if (file === ctx.config.brand) return;
  if (declared(ctx.config.scientificColor, file) || ctx.scientific.some((pattern) => pattern.test(file))) return;
  const report = (index, value) => out.push(finding("C3.4", file, text, index, `raw color ${value}`));
  const scan = (source, offset) => {
    for (const match of source.matchAll(HEX)) {
      const before = source[match.index - 1];
      if (before === "&" || (before && /[\w/]/.test(before))) continue;
      report(offset + match.index, match[0]);
    }
    for (const match of source.matchAll(COLOR_FN)) report(offset + match.index, `${match[0].split("(")[0]}()`);
  };
  const scanSheet = (source, offset) => {
    // Selectors carry `#id`; only declaration values are colors.
    for (const match of source.matchAll(/:([^;{}]+)(?=[;}]|$)/g)) scan(match[1], offset + match.index + 1);
    for (const match of source.matchAll(NAMED_CSS)) report(offset + match.index, match[1]);
  };
  if (css) scanSheet(code, 0);
  else {
    for (const literal of literals(code)) {
      const value = literal.value.trim();
      if (HEX_ONLY.test(value)) report(literal.index, value);
      // A longer literal is a CSS value only where it reads as one; "issue #123" is not.
      else if (isCssValue(value)) scan(literal.value, literal.index + 1);
      else if (EMBEDDED_CSS.test(literal.value)) scanSheet(literal.value, literal.index + 1);
      else for (const match of literal.value.matchAll(COLOR_FN)) report(literal.index + 1 + match.index, `${match[0].split("(")[0]}()`);
    }
    for (const match of code.matchAll(NAMED_JS)) report(match.index, match[2]);
  }
}

function utilityClasses(file, text, code, out) {
  for (const literal of literals(code)) {
    const tokens = literal.value.split(/\s+/).filter(Boolean);
    if (tokens.length === 0 || /[{}$;]/.test(literal.value)) continue;
    const hits = tokens.filter((token) => UTILITY.test(token));
    if (hits.length === 0) continue;
    const inClass = CLASS_CONTEXT.test(code.slice(Math.max(0, literal.index - 160), literal.index));
    if (inClass || (hits.length >= 2 && hits.length * 2 >= tokens.length)) {
      const shown = hits.slice(0, 3).join(" ");
      out.push(finding("C3.1", file, text, literal.index, `utility classes (${shown}${hits.length > 3 ? " …" : ""}); style with makeStyles and tokens`));
    }
  }
}

export function checkScript(ctx, file, text, out) {
  const code = blankComments(text);
  for (const match of code.matchAll(IMPORT)) checkSpecifier(ctx, file, text, match.index, match[2], out);
  utilityClasses(file, text, code, out);
  rawColors(ctx, file, text, code, out, false);
  for (const match of code.matchAll(PROP_DEF_JS)) propertyDefinition(ctx, file, text, match.index, match[2], match[4], out);
  checkControls(file, text, Boolean(ctx.config.brand), out);
}

export function checkStyle(ctx, file, text, out) {
  const code = blankComments(text, true);
  if (ctx.config.host === "react" && !declared(ctx.config.plainCss, file)) {
    out.push(finding("C3.2", file, text, 0, 'plain CSS file is not declared under "plainCss" with its reason'));
  }
  for (const match of code.matchAll(CSS_IMPORT)) checkSpecifier(ctx, file, text, match.index, match[2], out);
  for (const match of code.matchAll(/@(?:tailwind|apply|theme|utility|variant|custom-variant|source|plugin|config)\b/g)) {
    out.push(finding("C1.3", file, text, match.index, `Tailwind directive ${match[0]}`));
  }
  rawColors(ctx, file, text, code, out, true);
  for (const match of code.matchAll(PROP_DEF_CSS)) {
    propertyDefinition(ctx, file, text, match.index + match[0].indexOf("--"), match[1], match[2], out);
  }
}

const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies"];
const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export function checkManifest(ctx, file, text, hasLockfile, out) {
  const manifest = JSON.parse(text);
  const at = (name) => Math.max(0, text.indexOf(`"${name}"`));
  const all = {};
  for (const field of [...DEP_FIELDS, "peerDependencies"]) Object.assign(all, manifest[field] ?? {});
  for (const name of Object.keys(all)) {
    // A dependency on the package provides its surviving preview and shadow subpaths.
    const retired = name !== "@molcrafts/ui" && retiredModule(name);
    if (retired) out.push(finding("C1.3", file, text, at(name), `depends on ${retired} (${name})`));
    if (matchAny(OTHER_KITS, name)) out.push(finding("C1.1", file, text, at(name), `depends on a control library other than Fluent (${name})`));
    if (matchAny(OTHER_ICONS, name)) out.push(finding("C6.1", file, text, at(name), `depends on an icon set other than the official Fluent icons (${name})`));
    if (matchAny(OTHER_STYLING, name)) out.push(finding("C3.1", file, text, at(name), `depends on a styling system other than Griffel through Fluent (${name})`));
    if (matchAny(SPECIALIST, name) && !declared(ctx.config.libraries, name)) {
      out.push(finding("C1.5", file, text, at(name), `depends on ${name} without declaring it under "libraries"`));
    }
  }
  for (const field of DEP_FIELDS) {
    for (const [name, range] of Object.entries(manifest[field] ?? {})) {
      if (!/^@(?:fluentui|griffel)\//.test(name)) continue;
      if (!EXACT.test(range)) out.push(finding("C1.4", file, text, at(name), `${name} is "${range}"; pin an exact version`));
    }
  }
  const required = ctx.config.host === "native" ? "@fluentui/web-components" : "@fluentui/react-components";
  if (!(required in all)) out.push(finding("C1.1", file, text, 0, `a ${ctx.config.host} host declares ${required}`));
  if (!hasLockfile) out.push(finding("C1.4", file, text, 0, "no committed lockfile beside or above this manifest"));
}

