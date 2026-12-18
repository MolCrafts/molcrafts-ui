import { parse } from "@babel/parser";

/**
 * The module specifiers a TypeScript source or declaration file imports:
 * import and re-export declarations, dynamic `import()`, `import("…")`
 * types and `import x = require("…")`. With `values` set, imports that only
 * bring in types are left out.
 */
export function moduleImports(code, { declaration = false, jsx = false, values = false } = {}) {
  const ast = parse(code, {
    sourceType: "module",
    plugins: [["typescript", { dts: declaration }], ...(jsx ? ["jsx"] : [])],
  });
  const found = new Set();
  const visit = node => {
    if (!node || typeof node.type !== "string") return;
    switch (node.type) {
      case "ImportDeclaration":
        if (!(values && node.importKind === "type")) found.add(node.source.value);
        break;
      case "ExportAllDeclaration":
      case "ExportNamedDeclaration":
        if (node.source && !(values && node.exportKind === "type")) found.add(node.source.value);
        break;
      case "ImportExpression":
        if (node.source.type === "StringLiteral") found.add(node.source.value);
        break;
      case "CallExpression":
        if (node.callee.type === "Import" && node.arguments[0]?.type === "StringLiteral") found.add(node.arguments[0].value);
        break;
      case "TSImportType":
        if (!values && node.source.type === "StringLiteral") found.add(node.source.value);
        break;
      case "TSExternalModuleReference":
        found.add(node.expression.value);
        break;
    }
    for (const key of Object.keys(node)) {
      if (key === "loc" || key === "start" || key === "end") continue;
      const child = node[key];
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child === "object") visit(child);
    }
  };
  visit(ast.program);
  return found;
}
