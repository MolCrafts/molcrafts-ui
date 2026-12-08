const commands = new Set(["Button", "ToggleButton", "ToolbarButton", "ToolbarToggleButton", "MenuButton", "CompoundButton", "SplitButton", "Tab"]);
const triggers = new Set(["MenuTrigger", "DialogTrigger", "PopoverTrigger"]);
const literal = attr => attr?.value?.value ?? attr?.value?.expression?.value;
const attr = (node, name) => node?.openingElement.attributes.find(a => a.name?.name === name);
const spread = node => node.openingElement.attributes.some(a => a.type === "JSXSpreadAttribute");
function populated(attribute) {
  if (!attribute?.value) return false;
  const expression = attribute.value.expression;
  if (expression && ["NullLiteral", "BooleanLiteral"].includes(expression.type)) return false;
  const value = literal(attribute);
  return typeof value !== "string" || Boolean(value.trim());
}

export function checkIconControl(node, parents, name, component, isIcon, report) {
  if (!commands.has(name) || spread(node)) return;
  const ancestors = parents.map(component);
  const wrapper = triggers.has(ancestors[0]) ? 1 : 0;
  const tooltip = ancestors[wrapper] === "Tooltip" ? parents[wrapper] : undefined;
  const children = node.children.filter(c => (c.type !== "JSXText" || c.value.trim()) && c.expression?.type !== "JSXEmptyExpression");
  const iconChildren = children.length && children.every(isIcon);
  if (iconChildren || (!children.length && populated(attr(node, "icon")) && !attr(node, "children"))) {
    const parentTag = parents[wrapper]?.openingElement.name;
    // A custom trigger can supply its own tooltip or accessible name.
    const unknownWrapper = parentTag && (!parentTag.name || /^[A-Z]/.test(parentTag.name)) && !ancestors[wrapper];
    if (!unknownWrapper && !(tooltip && spread(tooltip))) {
      const help = tooltip && populated(attr(tooltip, "content"));
      const ownName = populated(attr(node, "aria-label")) || populated(attr(node, "aria-labelledby"));
      const relationship = attr(tooltip, "relationship");
      const tooltipNamesControl = literal(relationship) === "label" ||
        (relationship?.value?.type === "JSXExpressionContainer" && literal(relationship) === undefined);
      if (!help || !(ownName || tooltipNamesControl)) {
        report(node.loc.start.line, `Icon-only ${name} needs a tooltip and an accessible name. Use Tooltip with relationship="label" for both.`);
      }
    }
  }
}
