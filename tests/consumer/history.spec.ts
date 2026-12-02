import { expect, test } from "@playwright/test";
import { assertErrorDisclosure } from "../chart-error";

for (const label of ["Record measurement history", "Native measurement history"]) {
  for (const shape of ["60 lines", "one unbroken token"]) {
    test(`C7.4 ${label} keeps ${shape} scrollable in a 320px desktop card`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(shape === "60 lines" ? "/history.html" : "/history.html?single");
      const figure = page.getByRole("figure", { name: label });
      const heading = label.startsWith("Native") ? "Native history" : "History";
      const card = page.getByRole("heading", { name: heading, exact: true }).locator("..");
      expect((await card.boundingBox())!.width).toBe(320);
      const diagnostic = shape === "60 lines"
        ? /^Expression parse error: row 1: missing measurement(?:\nrow \d+: missing measurement){58}\nrow 60: missing measurement$/
        : /^Expression parse error: \)a{1800}$/;
      await assertErrorDisclosure(figure.getByRole("alert"), `Could not display ${label}.`, diagnostic, { longDiagnostic: true });
    });
  }
}
