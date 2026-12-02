import { expect, test } from "@playwright/test";
import { contrast } from "../contrast";
import { capture } from "../evidence";
import { accessibilityViolations } from "./axe";

const ratio = (a: string, b: string) => contrast(a.match(/[\d.]+/g)!.map(Number), b.match(/[\d.]+/g)!.map(Number));

const text = ["colorBrandForeground1", "colorBrandForeground2", "colorBrandForeground2Hover", "colorBrandForeground2Pressed",
  "colorBrandForegroundLink", "colorBrandForegroundLinkHover", "colorBrandForegroundLinkPressed", "colorBrandForegroundLinkSelected"];
const indicators = ["colorCompoundBrandStroke", "colorStrokeFocus2"];
const surfaces = ["colorNeutralBackground1", "colorNeutralBackground2", "colorNeutralBackground3"];
const fills = ["colorBrandBackground", "colorBrandBackgroundHover", "colorBrandBackgroundPressed"];

for (const mode of ["light", "dark"] as const) {
  test(`C2.3 C2.7 C4.4 C7.3 C7.4 C8.1 C9.1 family measurements in ${mode}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(mode === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
    await page.goto("/charts");
    const bar = page.getByRole("banner");
    await bar.getByRole("button", { name: "Theme" }).click();
    await expect(page.getByRole("menuitemradio")).toHaveText(["System", "Light", "Dark"]);
    await expect(page.getByRole("menuitemradio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(bar).toHaveCSS("height", "40px");
    await expect(bar.getByText("MolCrafts", { exact: true })).toHaveCount(0);
    await bar.getByRole("img", { name: "MolCrafts" }).focus();
    await expect(page.getByRole("tooltip")).toHaveText("MolCrafts");
    const provider = page.getByTestId("page-provider");
    const colors = await provider.evaluate((el, names) => {
      const probe = document.createElement("span");
      el.append(probe);
      const values = Object.fromEntries(names.map(name => {
        probe.style.color = `var(--${name})`;
        return [name, getComputedStyle(probe).color];
      }));
      probe.remove();
      return values;
    }, [...text, ...indicators, ...surfaces, ...fills, "colorNeutralForegroundOnBrand"]);
    const rows: Record<string, number[]> = {};
    for (const token of [...text, ...indicators]) {
      rows[token] = surfaces.map(bg => ratio(colors[token], colors[bg]));
      expect(Math.min(...rows[token]), token).toBeGreaterThanOrEqual(indicators.includes(token) ? 3 : 4.5);
    }
    rows.onBrand = fills.map(bg => ratio(colors.colorNeutralForegroundOnBrand, colors[bg]));
    expect(Math.min(...rows.onBrand)).toBeGreaterThanOrEqual(4.5);
    const link = page.getByRole("link", { name: "View measurements" });
    await expect(link).toBeVisible();
    await expect(link).toHaveCSS("color", colors.colorBrandForegroundLink);
    await link.hover();
    await expect(link).toHaveCSS("color", colors.colorBrandForegroundLinkHover);
    await page.mouse.down();
    await expect(link).toHaveCSS("color", colors.colorBrandForegroundLinkPressed);
    await page.mouse.up();
    const button = page.getByRole("button", { name: "View measurements" });
    await expect(button).toHaveCSS("color", colors.colorNeutralForegroundOnBrand);
    await expect(button).toHaveCSS("background-color", colors.colorBrandBackground);
    await button.hover();
    await expect(button).toHaveCSS("background-color", colors.colorBrandBackgroundHover);
    await page.mouse.down();
    await expect(button).toHaveCSS("background-color", colors.colorBrandBackgroundPressed);
    await page.mouse.up();
    const plot = page.getByRole("figure", { name: "Native Vega measurements", exact: true });
    await expect(plot).toBeFocused();
    const mark = plot.locator(".mark-symbol path").first();
    await expect(mark).toBeVisible();
    const ink = await mark.evaluate(el => getComputedStyle(el).fill);
    rows.dataMark = [ratio(ink, colors.colorNeutralBackground1)];
    expect(rows.dataMark[0]).toBeGreaterThanOrEqual(3);
    await info.attach("contrast", { body: JSON.stringify(rows), contentType: "application/json" });
    console.log("Contrast", mode, JSON.stringify(rows));
    await expect(page.getByRole("heading", { name: "No measurements" })).toBeVisible();
    const failure = page.getByRole("alert");
    await expect(failure).toHaveCount(1);
    expect(await accessibilityViolations(page)).toEqual([]);
    await failure.scrollIntoViewIfNeeded();
    await capture(page, info, `consumer-chart-states-${mode}`);
    await page.getByRole("toolbar", { name: "Chart controls" }).getByRole("button", { name: "Load sample series" }).click();
    await expect(failure).toHaveCount(0);
    await page.getByRole("button", { name: "Load sample data" }).click();
    await expect(page.getByRole("heading", { name: "No measurements" })).toHaveCount(0);
    await expect(plot).toHaveAttribute("data-chart-state", "ready");
    await plot.scrollIntoViewIfNeeded();
    await capture(page, info, `consumer-measurements-${mode}`);
  });
}
