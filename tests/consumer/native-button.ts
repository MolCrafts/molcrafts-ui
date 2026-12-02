import { expect, type Page } from "@playwright/test";

/** Playwright's DOM role locator misses Fluent's ElementInternals.role.
 * Verify the button name and role in Chromium's platform accessibility tree. */
export async function nativeButton(page: Page, scope: string, name: string) {
  const button = page.locator(scope).locator("fluent-button").filter({ hasText: name });
  await expect(button).toHaveText(name);
  await page.evaluate(() => customElements.whenDefined("fluent-button").then(() => undefined));
  const client = await page.context().newCDPSession(page);
  try {
    const { root } = await client.send("DOM.getDocument");
    const { nodeId } = await client.send("DOM.querySelector", { nodeId: root.nodeId, selector: scope });
    const { nodes } = await client.send("Accessibility.queryAXTree", { nodeId, role: "button", accessibleName: name });
    expect(nodes.filter(node => !node.ignored)).toHaveLength(1);
  } finally {
    await client.detach();
  }
  return button;
}
