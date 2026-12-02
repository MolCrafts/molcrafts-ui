import { parse } from "@babel/parser";

// The test reads the owner-approved ramp in the Fluent choices document and checks all sixteen steps.
const colors = "#021213 #042124 #053235 #074548 #095457 #0a5f62 #0b696d #0d7377 #16858a #22979a #3aa9aa #5cbab9 #79cecb #8ce0db #b1eeea #e0f5f4".split(" ");

export function checkBrand(file, source) {
  const tree = parse(source, { sourceType: "module", plugins: ["typescript", "jsx"] });
  const ramps = [];
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "ObjectExpression" && node.properties.some(p => /^\d+$/.test(p.key?.value) && p.value?.type === "StringLiteral" && /^#[0-9a-f]{6}$/i.test(p.value.value))) ramps.push(node);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value?.type) visit(value);
    }
  }
  visit(tree.program);
  const props = ramps[0]?.properties ?? [];
  if (ramps.length === 1 && props.length === colors.length && colors.every((color, i) =>
    props.some(p => p.type === "ObjectProperty" && !p.computed && Number(p.key.value) === (i + 1) * 10 &&
      p.value.type === "StringLiteral" && p.value.value.toLowerCase() === color))) return [];
  return [{ rule: "C2.7", file, line: ramps[0]?.loc.start.line ?? 1, message: "Declare exactly the sixteen literal MolCrafts teal steps in the brand file." }];
}
