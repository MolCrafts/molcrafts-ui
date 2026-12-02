import { assertErrorDisclosure } from "../chart-error";
import { nativeButton } from "./native-button";
import { expect, test } from "@playwright/test";

test("C7.3 C7.4 C9.1 C9.3 native figure follows its host size and replaces invalid, empty and updated data", async ({ page }) => {
  await page.goto("/element.html");
  const chart = page.getByRole("figure", { name: "Bond lengths" });
  const script = chart.locator("script");
  const plot = chart.locator(".molcrafts-chart__surface svg");
  const alert = chart.getByRole("alert");
  await assertErrorDisclosure(alert, "Could not display Bond lengths.", "missing Vega-Lite JSON script");
  const details = alert.getByRole("button", { name: "Details" });
  await details.press("Enter");
  await chart.evaluate(el => { el.style.width = "200px"; });
  const sentence = alert.getByText("Could not display Bond lengths.", { exact: true });
  await expect.poll(() => sentence.evaluate(el => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThan(1);
  expect(await alert.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(details).toBeFocused();
  await expect(details).toHaveAttribute("aria-expanded", "true");
  await details.press("Space");
  await chart.evaluate(el => { el.style.width = "400px"; });
  await script.evaluate(el => { el.textContent = "bad json"; });
  await expect(chart.getByRole("alert")).toContainText("invalid Vega-Lite JSON");
  await script.evaluate(el => { el.textContent = JSON.stringify({ mark: "point", data: { values: [] } }); });
  await expect(chart.getByRole("heading", { level: 2 })).toHaveText("No chart data");
  await expect(chart.getByRole("heading", { level: 2 }).locator("..").locator("p")).toHaveCount(0);
  await expect(chart.locator("fluent-button")).toHaveCount(1);
  const chooser = page.waitForEvent("filechooser");
  await (await nativeButton(page, "molcrafts-chart", "Open chart file")).click();
  await (await chooser).setFiles({ name: "measurements.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ mark: "point", data: { values: [{ length: 2 }] } })) });
  await expect(chart).toHaveAttribute("data-state", "ready");
  await expect(plot).toBeVisible();
  await expect(chart).toHaveCSS("height", "300px");
  await expect(plot.locator("text").filter({ hasText: "Bond lengths" })).toBeVisible();
  await chart.evaluate(el => { el.setAttribute("aspect", "2:1"); el.setAttribute("label-hidden", ""); });
  await expect(chart).toHaveCSS("height", "200px");
  await expect(plot.locator("text").filter({ hasText: "Bond lengths" })).toHaveCount(0);
  await script.evaluate(el => { el.textContent = "{}"; });
  await expect(chart).toHaveAttribute("data-state", "error");
  await expect(plot).toHaveCount(0);
  const replacement = page.waitForEvent("filechooser");
  await page.getByLabel("Open chart file", { exact: true }).click();
  await (await replacement).setFiles({ name: "replacement.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ mark: "point", data: { values: [{ length: 3 }] } })) });
  await expect(chart).toHaveAttribute("data-state", "ready");
});
