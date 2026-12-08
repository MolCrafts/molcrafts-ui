/** Source reading: file walking, comment blanking and literal extraction. */
import { readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const SKIP_DIRS = new Set(["node_modules", "dist", "build", "target", "vendor", "coverage", "storybook-static", ".git"]);
export const SCRIPT = /\.(?:[cm]?[jt]sx?)$/;
export const STYLE = /\.css$/;

export async function walk(dir, accept, base = dir, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) await walk(path, accept, base, out);
    } else if (entry.isFile() && accept(entry.name, path)) {
      out.push(relative(base, path).split(sep).join("/"));
    }
  }
  return out;
}

/** `*` matches within a path segment, `**` across segments. */
export function globToRegExp(glob) {
  const body = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "\u0000")
    .replace(/\*\*/g, "\u0001")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0000/g, "(?:.*/)?")
    .replace(/\u0001/g, ".*");
  return new RegExp(`^${body}$`);
}

/**
 * Blank comments, keep everything else and every newline, so offsets and line
 * numbers in the result match the file. `css` has no line comments or
 * template literals.
 */
export function blankComments(text, css = false) {
  const out = text.split("");
  const blank = (from, to) => {
    for (let k = from; k < to; k++) if (out[k] !== "\n") out[k] = " ";
  };
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    const d = text[i + 1];
    if (c === "/" && d === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end === -1 ? n : end + 2;
      blank(i, stop);
      i = stop;
    } else if (!css && c === "/" && d === "/") {
      let end = text.indexOf("\n", i);
      if (end === -1) end = n;
      blank(i, end);
      i = end;
    } else if (c === '"' || c === "'" || (!css && c === "`")) {
      i = skipString(text, i);
    } else {
      i++;
    }
  }
  return out.join("");
}

function skipString(text, start) {
  const quote = text[start];
  let i = start + 1;
  while (i < text.length) {
    const c = text[i];
    if (c === "\\") i += 2;
    else if (c === quote) return i + 1;
    else if (quote !== "`" && c === "\n") return i;
    else i++;
  }
  return i;
}

/** String and template literals of a script: `{ value, index }`, index of the opening quote. */
export function literals(code) {
  const found = [];
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c === '"' || c === "'" || c === "`") {
      const end = skipString(code, i);
      found.push({ value: code.slice(i + 1, Math.max(i + 1, end - 1)), index: i });
      i = end;
    } else {
      i++;
    }
  }
  return found;
}

export function lineOf(text, index) {
  let line = 1;
  for (let k = 0; k < index && k < text.length; k++) if (text.charCodeAt(k) === 10) line++;
  return line;
}
