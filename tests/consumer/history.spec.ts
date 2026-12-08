import { expect, test } from "@playwright/test";
import { assertErrorDisclosure, assertErrorParity, assertExplanationLayout } from "../chart-error";

const sentence = "Could not display Record measurement history.";

for (const name of ["History", "Native history"]) {
  for (const shape of ["60 lines", "one unbroken token"]) {
    test(`C7.4 ${name} keeps ${shape} scrollable in a 320px desktop card`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(shape === "60 lines" ? "/history.html" : "/history.html?single");
      const card = page.getByRole("group", { name, exact: true });
      expect((await card.boundingBox())!.width).toBe(320);
      const diagnostic = shape === "60 lines"
        ? /^Expression parse error: row 1: missing measurement(?:\nrow \d+: missing measurement){58}\nrow 60: missing measurement$/
        : /^Expression parse error: \)a{1800}$/;
      await assertErrorDisclosure(card.getByRole("alert"), sentence, diagnostic, { longDiagnostic: true });
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  for (const host of ["chart", "document", "shadow"]) {
    test(`C4.2 C7.4 C9.2 native and React History errors match closed and open in ${theme} (${host})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize(theme === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
      const dismissible = host !== "chart";
      await page.goto(dismissible ? `/history.html?host=${host}` : "/history.html");
      const cards = ["History", "Native history"].map(name => page.getByRole("group", { name, exact: true }));
      const bars = cards.map(card => card.getByRole("alert"));
      for (const expanded of [false, true]) {
        for (const [i, bar] of bars.entries()) {
          const trigger = bar.getByRole("button", { name: "Details" });
          if (expanded) {
            await trigger.press("Enter");
            await expect(bar.locator("code")).toBeVisible();
            await expect(trigger).toBeFocused();
            // Measure the settled orientation and row geometry after Fluent's transitions.
            await bar.evaluate(async el => { await Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)); });
          }
          await expect(trigger).toHaveAttribute("aria-expanded", String(expanded));
          if (dismissible) {
            const explanation = bar.getByText("The record contains an invalid measurement.", { exact: true });
            if (expanded) {
              await expect(explanation).toBeVisible();
              await assertExplanationLayout(bar, sentence, "The record contains an invalid measurement.");
            } else await expect(explanation).toBeHidden();
            await expect(bar.getByLabel("Dismiss", { exact: true })).toBeVisible();
          }
          const container = (await (dismissible ? cards[i] : cards[i].getByRole("figure")).boundingBox())!;
          const box = (await bar.boundingBox())!;
          expect(box.y + box.height).toBeLessThanOrEqual(container.y + container.height + 1);
        }
        await assertErrorParity(bars, sentence, {
          expanded, dismissible, foreground: await page.locator("main").evaluate(el => getComputedStyle(el).color),
        });
      }
      if (dismissible) {
        for (const bar of bars) {
          await bar.getByLabel("Dismiss", { exact: true }).press("Enter");
          await expect(bar).toHaveCount(0);
        }
      }
    });
  }
}
