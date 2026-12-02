import { parseFragment } from "parse5";

const appearance = new Map([
  ...["Input", "SearchBox", "SpinButton", "Select", "Combobox", "Dropdown", "fluent-text-input"].map(name => [name, ["underline"]]),
  ["Textarea", ["filled-darker", "filled-lighter"]], ["fluent-textarea", ["filled-darker", "filled-lighter"]], ["fluent-dropdown", ["transparent"]],
]);
const plain = new Set(["input", "select", "textarea", "button"]);
const dynamic = Symbol("runtime value");

function check(name, value, line, report, surface) {
  let required = appearance.get(name);
  if (required?.length === 2 && surface) required = [surface === "1" ? "filled-darker" : "filled-lighter"];
  if (required && value !== dynamic && !required.includes(value)) {
    report(line, `${name} requires ${required.map(a => `appearance="${a}"`).join(" or ")}, found ${JSON.stringify(value) ?? "none"}.`);
  }
}
function reportPlain(name, line, report) {
  report(line, `Plain <${name}> on a product surface. Use the Fluent control for the task.`, "C1.1");
}

const property = node => node?.computed ? node.property?.value : node?.property?.name;
function uncast(node) {
  while (["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion"].includes(node?.type)) node = node.expression;
  return node;
}
function string(expression) {
  const node = uncast(expression);
  if (node?.type === "StringLiteral") return node.value;
  if (node?.type === "TemplateLiteral" && !node.expressions.length) return node.quasis[0].value.cooked;
  return dynamic;
}
function propValues(node, name) {
  function alternatives(expression) {
    const value = uncast(expression);
    if (value?.type === "ConditionalExpression") return [...alternatives(value.consequent), ...alternatives(value.alternate)];
    if (!value || ["NullLiteral", "BooleanLiteral"].includes(value.type) ||
        (value.type === "Identifier" && value.name === "undefined")) return [undefined];
    return [string(value)];
  }
  for (const attr of node.openingElement.attributes.slice().reverse()) {
    if (attr.type === "JSXSpreadAttribute") {
      if (attr.argument.type !== "ObjectExpression") return [dynamic];
      for (const prop of attr.argument.properties.slice().reverse()) {
        if (prop.type === "SpreadElement" || prop.computed) return [dynamic];
        if ((prop.key.name ?? prop.key.value) === name) return alternatives(prop.value);
      }
    } else if (attr.name.name === name) return alternatives(attr.value?.expression ?? attr.value);
  }
  return [undefined];
}
function jsxSurface(parents, isFluentToken) {
  for (const { openingElement } of parents) {
    // A component or class can supply its own surface. Only infer locally visible styles.
    if (!/^[a-z]/.test(openingElement.name.name ?? "")) return;
    for (const attr of openingElement.attributes.toReversed()) {
      if (attr.type === "JSXSpreadAttribute") return;
      if (attr.name.name !== "style") continue;
      const style = attr.value?.expression;
      if (style?.type !== "ObjectExpression") return;
      for (const prop of style.properties.toReversed()) {
        if (prop.type === "SpreadElement" || prop.computed) return;
        if (["backgroundColor", "background"].includes(prop.key.name)) {
          const value = prop.value;
          const token = value.type === "MemberExpression" && isFluentToken(value.object) ? property(value) : "";
          return /^colorNeutralBackground([123])$/.exec(token)?.[1];
        }
      }
    }
    if (openingElement.attributes.some(a => a.name?.name === "className")) return;
  }
}
export function checkJsxField(imported, node, parents, isFluentToken, report) {
  const tag = node.openingElement.name.name;
  if (plain.has(tag)) return reportPlain(tag, node.loc.start.line, report);
  const name = imported ?? (tag?.startsWith("fluent-") ? tag : undefined);
  if (appearance.has(name)) {
    for (const value of new Set(propValues(node, "appearance"))) check(name, value, node.loc.start.line, report, jsxSurface(parents, isFluentToken));
  }
}

const hole = "molcrafts-dynamic-binding";

/** Use the HTML parser for actual markup, including comments, raw-text elements and template contents. */
export function checkMarkup(markup, startLine, report) {
  function visit(node, surface) {
    const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.value]));
    if (attrs.class || Object.keys(attrs).some(key => key.includes(hole))) surface = undefined;
    for (const declaration of (attrs.style ?? "").split(";")) {
      if (/^\s*background(?:-color)?\s*:/i.test(declaration)) {
        surface = /:\s*var\(--colorNeutralBackground([123])\)\s*$/.exec(declaration)?.[1];
      }
    }
    if (plain.has(node.tagName)) reportPlain(node.tagName, startLine + node.sourceCodeLocation.startLine - 1, report);
    if (appearance.has(node.tagName)) {
      const binding = Object.keys(attrs).some(key => key.includes(hole) || /^[.:?]appearance$/.test(key));
      const value = attrs.appearance;
      if (!binding && !value?.includes(hole) && !/[{$][{]/.test(value ?? "")) {
        check(node.tagName, value, startLine + node.sourceCodeLocation.startLine - 1, report, surface);
      }
    }
    for (const child of node.content?.childNodes ?? node.childNodes ?? []) visit(child, surface);
  }
  visit(parseFragment(markup, { sourceCodeLocationInfo: true }));
}

export function checkTemplate(node, parent, report, fragments) {
  const htmlSink = parent?.type === "AssignmentExpression" && parent.right === node &&
    ["innerHTML", "outerHTML"].includes(property(parent.left));
  const insert = parent?.type === "CallExpression" && property(parent.callee) === "insertAdjacentHTML" && parent.arguments[1] === node;
  const tagged = parent?.type === "TaggedTemplateExpression" && parent.tag.name === "html";
  if (!htmlSink && !insert && !tagged) return;
  if (node.type === "TemplateLiteral") {
    for (const expr of node.expressions) {
      const fragment = expr.type === "CallExpression" && fragments.get(expr.callee.name);
      if (fragment) readMarkup(fragment, report);
    }
  }
  readMarkup(node, report);
}
function readMarkup(node, report) {
  if (node.type === "StringLiteral") checkMarkup(node.value, node.loc.start.line, report);
  if (node.type === "TemplateLiteral") {
    const markup = node.quasis.map((q, i) => {
      const next = node.quasis[i + 1];
      if (!next) return q.value.raw;
      const literal = string(node.expressions[i]);
      return q.value.raw + (literal === dynamic ? hole : literal) + "\n".repeat(next.loc.start.line - q.loc.end.line);
    }).join("");
    checkMarkup(markup, node.loc.start.line, report);
  }
}

function assignedAppearance(expr) {
  const props = expr.arguments.slice(1).reverse();
  for (const object of props) {
    if (object.type !== "ObjectExpression") return dynamic;
    for (const prop of object.properties.slice().reverse()) {
      if (prop.type === "SpreadElement" || prop.computed) return dynamic;
      if ((prop.key.name ?? prop.key.value) === "appearance") return string(prop.value);
    }
  }
}

function isAssign(expr) {
  return expr?.type === "CallExpression" && expr.callee.object?.name === "Object" && property(expr.callee) === "assign";
}

function isDomCreation(call) {
  if (call?.type !== "CallExpression" || property(call.callee) !== "createElement") return false;
  const owner = call.callee.object;
  return owner?.name === "document" || property(owner) === "ownerDocument";
}

function created(node) {
  const expr = uncast(node);
  if (isAssign(expr)) return created(expr.arguments[0]);
  if (!isDomCreation(expr)) return;
  const name = string(expr.arguments[0]);
  if (appearance.has(name) || plain.has(name)) return name;
}

// Recognize the local lifecycle of a browser picker. Only a direct write in
// this block establishes its type. Inspect callbacks too: they may consume the
// FileList, but passing the element itself to another owner loses the proof.
function isDetachedFilePicker(declaration, statements) {
  const { id, init } = declaration;
  let hasFileType = false;
  let clicked = false;
  const assignedProperties = new Set();

  function configure(name, value, direct) {
    if (typeof name !== "string") return false;
    if (name !== "type") return true;
    const type = string(value);
    if (!direct || typeof type !== "string" || type.toLowerCase() !== "file") return false;
    hasFileType = true;
    return true;
  }

  function writeProperty(name, value, direct) {
    assignedProperties.add(name);
    return configure(name, value, direct);
  }

  const creation = uncast(init);
  if (isAssign(creation)) {
    for (const options of creation.arguments.slice(1)) {
      if (options.type !== "ObjectExpression" || !options.properties.every(prop =>
        prop.type === "ObjectProperty" && !prop.computed && writeProperty(prop.key.name ?? prop.key.value, prop.value, true))) return false;
    }
  }

  function receiver(member) {
    return member?.type === "MemberExpression" && member.object.type === "Identifier" && member.object.name === id.name;
  }

  function visit(node, direct) {
    if (node.type === "AssignmentExpression" && receiver(node.left)) {
      return node.operator === "=" && writeProperty(property(node.left), node.right, direct) && visit(node.right, false);
    }
    if (node.type === "CallExpression" && receiver(node.callee)) {
      const method = property(node.callee);
      if (assignedProperties.has(method)) return false;
      if (method === "click") {
        if (!hasFileType) return false;
        clicked = true;
      } else if (method === "setAttribute") {
        const name = string(node.arguments[0]);
        if (typeof name !== "string" || !configure(name.toLowerCase(), node.arguments[1], direct)) return false;
      } else if (method !== "addEventListener") return false;
      return node.arguments.every(arg => visit(arg, false));
    }
    if (receiver(node)) return property(node) === "files";
    if (node.type === "Identifier") return node === id || node.name !== id.name;
    return Object.entries(node).every(([key, child]) => {
      // Static member and object keys are names, not references to the input.
      if ((key === "property" || key === "key") && !node.computed) return true;
      if (Array.isArray(child)) return child.every(item => !item?.type || visit(item, false));
      return !child?.type || visit(child, false);
    });
  }

  return statements.every(stmt => stmt.type === "ExpressionStatement" ? visit(stmt.expression, true) : visit(stmt, false)) && clicked;
}

/** Plain controls constructed outside JSX and markup, including nested expressions. */
export function checkPlainCall(call, reactFactory, detached, report) {
  if (detached.has(call)) return;
  const name = string(call.arguments[0]);
  if (plain.has(name) && (reactFactory || isDomCreation(call))) {
    reportPlain(name, call.loc.start.line, report);
  }
}

/** Follow construction and configuration up to insertion in one lexical block. */
export function checkDomBlock(statements, source, report, detached, functionScope) {
  const fields = new Map();
  const mentions = (node, id) => source.slice(node.start, node.end).match(/[\w$]+/g)?.includes(id);
  for (const stmt of statements) {
    if (stmt.type === "VariableDeclaration") {
      for (const decl of stmt.declarations) {
        const name = created(decl.init);
        if (name && decl.id.type === "Identifier") {
          if (plain.has(name)) {
            if (name === "input" && (stmt.kind !== "var" || functionScope) && isDetachedFilePicker(decl, statements)) {
              const init = uncast(decl.init);
              detached.add(isAssign(init) ? uncast(init.arguments[0]) : init);
            }
            continue;
          }
          const expr = uncast(decl.init);
          fields.set(decl.id.name, { name, line: decl.loc.start.line, value: isAssign(expr) ? assignedAppearance(expr) : undefined });
        } else if (decl.init) {
          for (const [id, field] of fields) {
            if (mentions(decl.init, id)) field.value = dynamic;
          }
        }
      }
      continue;
    }
    const expr = stmt.expression;
    if (isAssign(expr) && fields.has(expr.arguments[0]?.name)) {
      const field = fields.get(expr.arguments[0].name);
      const value = assignedAppearance(expr);
      if (value !== undefined) field.value = value;
      continue;
    }
    const target = expr?.type === "AssignmentExpression" ? expr.left : expr?.callee;
    const field = fields.get(target?.object?.name);
    const method = property(target);
    if (field && ((expr.type === "AssignmentExpression" && method === "appearance") ||
        (method === "setAttribute" && string(expr.arguments[0]) === "appearance"))) {
      field.value = string(expr.right ?? expr.arguments[1]);
      // Explicit forbidden writes are decidable even if a helper later takes ownership.
      check(field.name, field.value, stmt.loc.start.line,
        (line, message) => { report(line, message); field.value = dynamic; });
      continue;
    }
    if (field && ["setAttribute", "removeAttribute", "toggleAttribute"].includes(method)) {
      const key = string(expr.arguments[0]);
      if (key === dynamic || key === "appearance") field.value = method === "removeAttribute" && key === "appearance" ? undefined : dynamic;
      continue;
    }
    if (expr?.type === "CallExpression" && ["append", "prepend", "appendChild", "replaceChildren"].includes(method)) {
      for (const arg of expr.arguments) {
        const name = created(arg);
        const item = fields.get(arg.name);
        if (name) {
          const init = uncast(arg);
          check(name, isAssign(init) ? assignedAppearance(init) : undefined, arg.loc.start.line, report);
        }
        if (item) {
          check(item.name, item.value, item.line, report);
          fields.delete(arg.name);
        }
      }
      continue;
    }
    if (field && expr?.type === "AssignmentExpression" && method && method !== "outerHTML") continue;
    // A branch or a call receiving the element may configure it elsewhere.
    for (const [id, item] of fields) {
      if (mentions(stmt, id)) item.value = dynamic;
    }
  }
}
