import { checkIconControl } from "./icon-controls.mjs";
import { checkDomBlock, checkJsxField, checkPlainCall, checkTemplate } from "./field-appearance.mjs";
import { parse } from "@babel/parser";

/** Only judge controls and help that are locally visible in the JSX composition. */
export function checkControls(file, source, hasBrand, out) {
  if (!source.includes("@fluentui/") && !/\b(?:input|select|textarea|button|fluent-dropdown)\b/i.test(source)) return;
  const jsx = !/\.[cm]?ts$/.test(file);
  const { program } = parse(source, { sourceType: "unambiguous", plugins: ["decorators-legacy", "typescript", ...(jsx ? ["jsx"] : [])] });
  const fragments = new Map();
  const reactFactories = new Set();
  const fluent = new Map();
  const icons = new Map();
  const themeImports = new Map();
  const namespaces = new Map();
  for (const stmt of program.body) {
    if (stmt.type === "FunctionDeclaration" && stmt.body.body.length === 1) {
      const ret = stmt.body.body[0];
      if (ret.type === "ReturnStatement" && ["StringLiteral", "TemplateLiteral"].includes(ret.argument?.type)) {
        fragments.set(stmt.id.name, ret.argument);
      }
    }
    if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
    for (const spec of stmt.specifiers) {
      if (spec.type === "ImportDefaultSpecifier" && stmt.source.value === "react") namespaces.set(spec.local.name, "react");
      if (spec.type === "ImportNamespaceSpecifier") {
        namespaces.set(spec.local.name, stmt.source.value);
        continue;
      }
      if (spec.type !== "ImportSpecifier" || spec.importKind === "type") continue;
      if (stmt.source.value.startsWith("@fluentui/")) themeImports.set(spec.local.name, spec.imported.name);
      if (stmt.source.value === "react" && spec.imported.name === "createElement") reactFactories.add(spec.local.name);
      if (stmt.source.value === "@fluentui/react-components") fluent.set(spec.local.name, spec.imported.name);
      if (stmt.source.value === "@fluentui/react-icons") icons.set(spec.local.name, spec.imported.name);
    }
  }

  function imported(tag, names, module) {
    if (tag.type === "JSXIdentifier") return names.get(tag.name);
    if (tag.type === "JSXMemberExpression" && namespaces.get(tag.object.name) === module) return tag.property.name;
  }
  const component = node => imported(node.openingElement.name, fluent, "@fluentui/react-components");
  const isIcon = node => node.type === "JSXElement" && imported(node.openingElement.name, icons, "@fluentui/react-icons");

  const isFluentToken = node => fluent.get(node.name) === "tokens" ||
    (node.type === "MemberExpression" && namespaces.get(node.object.name) === "@fluentui/react-components" && node.property.name === "tokens");
  function themeExport(node) {
    if (node?.type === "Identifier") return themeImports.get(node.name);
    if (node?.type === "MemberExpression" && !node.computed && namespaces.get(node.object.name)?.startsWith("@fluentui/")) {
      return node.property.name;
    }
  }
  function checkAppliedTheme(node) {
    if (node?.type === "ConditionalExpression") {
      checkAppliedTheme(node.consequent);
      checkAppliedTheme(node.alternate);
    } else if (["webLightTheme", "webDarkTheme"].includes(themeExport(node))) {
      report(node.loc.start.line, "Apply a theme constructed from the MolCrafts teal ramp.", "C2.7");
    }
  }
  const detached = new Set();
  const dom = source.includes("createElement");
  const report = (line, message, rule = "C5.1") => out.push({ rule, file, line, message });
  const reportIcon = (line, message) => out.push({ rule: "C5.8", file, line, message });
  function visit(node, parents, parent) {
    if (dom && (node.type === "Program" || node.type === "BlockStatement")) {
      const functionScope = parent?.body === node && Array.isArray(parent.params);
      checkDomBlock(node.body, source, report, detached, functionScope);
    }
    if (node.type === "CallExpression") {
      const themeApi = themeExport(node.callee);
      if (themeApi === "setTheme") checkAppliedTheme(node.arguments[0]);
      if (!hasBrand && ["createLightTheme", "createDarkTheme"].includes(themeApi)) {
        report(node.loc.start.line, "Declare the theme owner's teal ramp in the brand field.", "C2.7");
      }
      const factory = reactFactories.has(node.callee.name) ||
        (namespaces.get(node.callee.object?.name) === "react" && node.callee.property?.name === "createElement");
      checkPlainCall(node, factory, detached, report);
    }
    if (node.type === "StringLiteral" || node.type === "TemplateLiteral") checkTemplate(node, parent, report, fragments);
    let path = parents;
    if (node.type === "JSXElement") {
      const name = component(node);
      if (name === "FluentProvider") {
        const prop = node.openingElement.attributes.findLast(a => a.type === "JSXSpreadAttribute" || a.name.name === "theme");
        checkAppliedTheme(prop?.value?.expression);
      }
      checkJsxField(name, node, parents, isFluentToken, report);
      checkIconControl(node, parents, name, component, isIcon, reportIcon);
      path = [node, ...parents];
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(child => { if (child?.type) visit(child, path, node); });
      else if (value?.type) visit(value, path, node);
    }
  }
  visit(program, []);
}
