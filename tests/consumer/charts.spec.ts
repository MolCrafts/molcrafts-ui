import { assertErrorDisclosure } from "../chart-error";
import { selectDark } from "./theme";
import { expect, type Page, test } from "@playwright/test";
import { accessibilityViolations } from "./axe";

/** Constitution clauses verified here: C2.1, C2.4, C8.1, C8.2, C8.3, C9.1, C9.2, C9.3. */

const LIGHT = { foreground: "rgb(36, 36, 36)", brand: "#0d7377" };
const DARK = { foreground: "rgb(255, 255, 255)", brand: "#0b696d" };

async function open(page: Page) {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("/charts");
  await expect(figure(page, "Native Vega measurements")).toHaveAttribute("data-chart-state", "ready");
  await expect(figure(page, "Vega-Lite measurements")).toHaveAttribute("data-chart-state", "ready");
  return failures;
}
const figure = (page: Page, name: string) => page.getByRole("figure", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name });

test("C7.4 both React chart viewers disclose the original error with a Fluent accordion", async ({ page }) => {
  await open(page);
  await button(page, "Invalid spec").click();
  for (const name of ["Native Vega measurements", "Invalid Lite measurements"]) {
    await assertErrorDisclosure(figure(page, name).getByRole("alert"), `Could not display ${name}.`, "Unrecognized function: missingFunction");
  }
});

test("the viewers render, update, resize, export and recover", async ({ page }) => {
  const failures = await open(page);
  const native = figure(page, "Native Vega measurements");
  const lite = figure(page, "Vega-Lite measurements");
  await expect(figure(page, "Canvas measurements").locator("canvas")).toBeVisible();
  await expect(figure(page, "Empty measurements")).toHaveAttribute("data-chart-state", "empty");
  await expect(figure(page, "Loading measurements")).toHaveAttribute("data-chart-state", "loading");
  await expect(figure(page, "Invalid Lite measurements").getByRole("alert")).toBeVisible();

  await button(page, "Update signal").click();
  await expect(page.getByRole("status", { name: "Signal value" })).toHaveText("2");
  const ready = await page.getByRole("status", { name: "Ready count" }).textContent();
  await button(page, "Update chart data").click();
  await expect(native.locator(".mark-symbol path")).toHaveCount(1);
  await expect(page.getByRole("status", { name: "Ready count" })).toHaveText(ready!);

  const before = await lite.locator("svg").getAttribute("width");
  await button(page, "Resize chart").click();
  await expect.poll(() => lite.locator("svg").getAttribute("width")).not.toBe(before);

  await button(page, "Invalid spec").click();
  await expect(native.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("status", { name: "Ready count" })).toHaveCount(0);
  await page.getByRole("toolbar", { name: "Chart controls" }).getByRole("button", { name: "Restore measurements" }).click();
  await expect(native).toHaveAttribute("data-chart-state", "ready");
  await expect(native.locator("svg")).toHaveCount(1);
  await button(page, "Mount chart").click();
  await expect(native).toHaveCount(0);
  await button(page, "Mount chart").click();
  await expect(native).toHaveAttribute("data-chart-state", "ready");
  await expect(native.locator("svg")).toHaveCount(1);
  expect(failures).toEqual([]);
});

test("a chart with an aspect ratio keeps it, and its View, when the container resizes", async ({ page }) => {
  await page.goto("/charts");
  const figure = page.getByRole("figure", { name: "Proportional measurements" });
  await expect(figure).toHaveAttribute("data-chart-state", "ready");
  const plot = figure.locator("svg.marks");
  const measure = () => plot.evaluate(svg => {
    const { width, height } = svg.getBoundingClientRect();
    return { width, ratio: width / height, gap: svg.closest("[aria-hidden]")!.parentElement!.getBoundingClientRect().height - height };
  });
  const wide = await measure();
  expect(wide.ratio).toBeCloseTo(4 / 3, 1);
  expect(Math.abs(wide.gap)).toBeLessThan(1);
  const mount = await figure.locator("[aria-hidden] > div").first().elementHandle();
  await page.getByRole("button", { name: "Resize chart" }).click();
  await expect.poll(async () => (await measure()).width).toBeLessThan(wide.width - 100);
  const narrow = await measure();
  expect(narrow.ratio).toBeCloseTo(4 / 3, 1);
  expect(Math.abs(narrow.gap)).toBeLessThan(1);
  expect(await mount!.evaluate(node => node.isConnected)).toBe(true);
});

test("C9.2 chart chrome follows the Fluent theme; C9.1 data colors and the export do not", async ({ page }) => {
  await open(page);
  const native = figure(page, "Native Vega measurements");
  const lite = figure(page, "Vega-Lite measurements");
  const axisTitle = () => native.locator(".role-axis-title text").first().getAttribute("fill");
  const dataFill = () => native.locator(".mark-symbol path").first().getAttribute("fill");
  const seriesLine = () => lite.locator(".mark-line path").first().getAttribute("stroke");
  const exported = async () => {
    await button(page, "Export SVG").click();
    await expect(page.locator('output[aria-label="Exported SVG"]')).toContainText("<svg");
    const svg = (await page.locator('output[aria-label="Exported SVG"]').textContent())!;
    return svg.match(/<path[^>]*fill="steelblue"/g)?.length ?? 0;
  };

  expect(await axisTitle()).toBe(LIGHT.foreground);
  expect(await seriesLine()).toBe("steelblue");
  expect(await dataFill()).toBe("steelblue");
  const marksBefore = await exported();
  expect(marksBefore).toBe(2);

  await selectDark(page);
  await expect.poll(axisTitle).toBe(DARK.foreground);
  await expect.poll(seriesLine).toBe("steelblue");
  expect(await dataFill()).toBe("steelblue");
  expect(await exported()).toBe(marksBefore);
  await expect(lite).toHaveAttribute("data-chart-state", "ready");
});

test("C2.1 a chart follows the nearest provider", async ({ page }) => {
  await open(page);
  const zone = page.getByTestId("nested");
  const nested = zone.getByRole("figure");
  await expect(nested).toHaveAttribute("data-chart-state", "ready");
  const axis = nested.locator(".role-axis-title text").first();
  await expect(axis).toHaveCSS("fill", DARK.foreground);
  await expect.poll(() => zone.evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim())).toBe(DARK.brand);
  await selectDark(page);
  await expect.poll(() => zone.evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim())).toBe(LIGHT.brand);
  await expect(axis).toHaveCSS("fill", LIGHT.foreground);
});

test("C8.1 C9.3 the charts pass an accessibility scan in both themes and are named figures", async ({ page }) => {
  await open(page);
  for (const theme of ["light", "dark"]) {
    expect(await accessibilityViolations(page), theme).toEqual([]);
    await selectDark(page);
    await expect(figure(page, "Vega-Lite measurements")).toHaveAttribute("data-chart-state", "ready");
  }
  await expect(figure(page, "Native Vega measurements")).toHaveAccessibleDescription("Two measurements, updated by controls.");
});

test("C8.2 a figure shows keyboard focus", async ({ page }) => {
  await open(page);
  await button(page, "Mount chart").focus();
  await page.keyboard.press("Tab");
  const native = figure(page, "Native Vega measurements");
  await expect(native).toBeFocused();
  // The Fluent focus indicator is a border on the ::after of the focused element.
  await expect.poll(() => native.evaluate((node) => `${node.hasAttribute("data-fui-focus-visible")} ${getComputedStyle(node, "::after").borderTopStyle}`)).toBe("true solid");
});

test("C2.4 C8.3 an embedded preview works inside a host that already runs Fluent", async ({ page }) => {
  await open(page);
  const embed = page.getByRole("region", { name: "Embedded preview" });
  // The host is light; the embed asked for dark and keeps it.
  expect(await embed.getByRole("group").evaluate((node) => getComputedStyle(node).backgroundColor)).toBe("rgb(41, 41, 41)");
  await embed.getByRole("button", { name: "Reset view" }).focus();
  await page.keyboard.press("ArrowRight");
  const trigger = embed.getByRole("button", { name: "Export" });
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "PNG image" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status", { name: "Embed action" })).toHaveText("png");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "View measurements")).toBeFocused();
});
