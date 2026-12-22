import { expect, test } from "@playwright/test";

test("C5.6 C5.8 a chart shows its loading state and mark values with Fluent's spinner and tooltip", async ({ page }) => {
  await page.goto("/charts");
  const loading = page.getByRole("figure", { name: "Loading measurements", exact: true });
  await expect(loading.getByRole("progressbar")).toHaveAccessibleName("Loading chart…");
  const chart = page.getByRole("figure", { name: "Vega-Lite measurements", exact: true });
  await expect(chart).toHaveAttribute("data-chart-state", "ready");
  const point = chart.locator(".mark-symbol path").first();
  await point.hover();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toHaveText(/x: .*y: /);
  const mark = (await point.boundingBox())!;
  const tip = (await tooltip.boundingBox())!;
  expect(tip.x).toBeLessThanOrEqual(mark.x + mark.width);
  expect(tip.x + tip.width).toBeGreaterThanOrEqual(mark.x);
  expect(tip.y + tip.height).toBeLessThanOrEqual(mark.y + mark.height);
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveCount(0);
});
