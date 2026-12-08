import { expect, test } from "@playwright/test";
import { assertDialogTheme, assertDocumentBase } from "../document-base";

for (const mode of ["light", "dark"] as const) {
  test(`C3.7 the preview document, shadow host and its dialog carry the ${mode} theme`, async ({ page }) => {
    await page.goto(`/iframe.html?id=hosts-shadow-root--overlays&viewMode=story&globals=theme:${mode}`);
    const provider = page.locator(`#storybook-root [data-color-mode="${mode}"]`);
    const host = page.getByTestId("shadow-host");
    await assertDocumentBase(page.locator("body"), provider, mode);
    await assertDocumentBase(host, provider, mode);
    const dialog = host.getByRole("dialog");
    await assertDialogTheme(host.getByRole("button", { name: "Figure details" }), dialog);
    expect(await dialog.evaluate(el => el.getRootNode() instanceof ShadowRoot)).toBe(true);
  });
}

test("C2.3 Storybook System follows a live mode change in the document and shadow host", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/iframe.html?id=hosts-shadow-root--overlays&viewMode=story&globals=theme:system");
  const host = page.getByTestId("shadow-host");
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await expect(page.locator(`#storybook-root [data-color-mode="${mode}"]`)).toBeVisible();
    await expect(host).toHaveCSS("background-color", mode === "dark" ? "rgb(41, 41, 41)" : "rgb(255, 255, 255)");
  }
});
