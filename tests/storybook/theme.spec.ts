import { expect, test } from "@playwright/test";

test("C2.3 C5.2 C5.8 the Storybook Theme command is icon-only and changes the preview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?path=/story/hosts-shadow-root--overlays");
  const theme = page.getByRole("button", { name: "Theme System" });
  await expect(theme).toHaveText("");
  await theme.click();
  const menu = page.getByRole("listbox", { name: "Theme" });
  await expect(menu.getByRole("option")).toHaveText(["System", "Light", "Dark"]);
  await menu.getByRole("option", { name: "Dark" }).click();
  await expect(page.getByRole("button", { name: "Theme Dark" })).toHaveText("");
  await expect(page.frameLocator("#storybook-preview-iframe").locator('[data-color-mode="dark"]')).toBeVisible();
});
