import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    shadowFixture: { move(): void; unmount(): void };
  }
}

test("C2.4 Strict Mode preserves shadow button and menu styles across replay, root change and unmount", async ({ page }) => {
  await page.goto("/strict-shadow/index.html");
  await expect(page.locator("#first [data-effect-setups]")).toHaveAttribute("data-effect-setups", "2");
  for (const id of ["first", "second"]) {
    const host = page.locator(`#${id}`);
    const trigger = host.getByRole("button", { name: "Choose units" });
    await expect(trigger).toHaveCSS("background-color", "rgb(11, 105, 109)");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(host.getByRole("menuitem", { name: "Nanometers" })).toBeFocused();
    await expect(host.getByRole("menu")).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(host.getByRole("presentation").filter({ has: page.getByRole("menu") })).toHaveCSS("background-color", "rgb(41, 41, 41)");
    await expect.poll(() => host.evaluate(el => {
      const sheets = el.shadowRoot!.adoptedStyleSheets;
      return sheets.length > 1 && sheets.length === new Set(sheets).size;
    })).toBe(true);

    if (id === "first") {
      await page.keyboard.press("Escape");
      await page.evaluate(() => window.shadowFixture.move());
    } else {
      // Unmount while the menu is open, leaving the caller's container in place.
      await page.evaluate(() => window.shadowFixture.unmount());
    }
    await expect.poll(() => host.evaluate(el => el.shadowRoot!.adoptedStyleSheets.length)).toBe(0);
    await expect(host.locator("*")).toHaveCount(id === "first" ? 0 : 1);
  }
});

test("C8.3 upstream Fluent Menu loses focus on Escape in an unassisted shadow root", async ({ page }) => {
  await page.goto("/strict-shadow/index.html");
  const host = page.locator("#fluent-menu");
  const trigger = host.getByRole("button", { name: "Choose units" });
  await trigger.focus();
  await trigger.press("Enter");
  const item = host.getByRole("menuitem", { name: "Nanometers" });
  await expect(item).toBeFocused();
  expect(await host.evaluate(el => document.activeElement === el)).toBe(true);
  await item.press("Escape");
  await expect(host.getByRole("menu")).toHaveCount(0);
  expect(await host.evaluate(el => el.shadowRoot!.activeElement === null),
    "When Fluent restores the trigger, remove the shadow host's focus-return effect and this upstream regression test.").toBe(true);
});
