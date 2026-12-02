import type { Page } from "@playwright/test";

export async function selectDark(page: Page) {
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
}
