import { selectDark } from "./theme";
import { expect, test } from "@playwright/test";
import { assertDialogTheme, assertDocumentBase } from "../document-base";

test("C3.7 the body follows the root theme and a portaled dialog follows its nested opener", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/charts.html");
  const provider = page.getByTestId("page-provider");
  const nested = page.getByTestId("nested");
  const dialog = page.getByRole("dialog");
  for (const mode of ["light", "dark"] as const) {
    await assertDocumentBase(page.locator("body"), provider, mode);
    await assertDialogTheme(nested.getByRole("button", { name: "Measurement details" }), dialog);
    expect(await dialog.evaluate(el => !document.querySelector('[data-testid="nested"]')!.contains(el))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    if (mode === "light") {
      // Focus return shows the nested opener’s tooltip while the user reaches for Theme.
      await expect(page.getByRole("tooltip", { name: "Measurement details" })).toBeVisible();
      await selectDark(page);
    }
  }
});
