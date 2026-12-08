import { expect, test } from "@playwright/test";
import { capture } from "../evidence";
import { accessibilityViolations } from "./axe";

for (const mode of ["light", "dark"] as const) {
  test(`C7.1 run and test badges preserve their domain words in ${mode}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(mode === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
    await page.goto("/status.html");
    const runs = page.getByRole("region", { name: "MolAb runs" });
    const records = page.getByRole("region", { name: "CI test records" });
    await expect(runs.getByRole("listitem")).toHaveText(["Pending", "Queued", "Running", "Finalizing", "Succeeded", "Failed", "Cancelled", "Interrupted"]);
    await expect(records.getByRole("listitem")).toHaveText(["Passed", "Failed", "No verdict", "Body unavailable"]);

    expect(await accessibilityViolations(page)).toEqual([]);
    await capture(page, info, `domain-status-${mode}`);
  });
}
