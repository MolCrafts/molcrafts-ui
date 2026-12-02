import { expect, type Page, test } from "@playwright/test";
import { assertErrorDisclosure } from "../chart-error";
import { capture } from "../evidence";
import { accessibilityViolations } from "./axe";

/** Constitution clauses verified here: C2.3, C2.4, C2.6, C5.8, C8.1, C8.2, C8.3, C8.4. */

const DARK_SURFACE = "rgb(41, 41, 41)";
const LIGHT_SURFACE = "rgb(255, 255, 255)";

async function open(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/preview.html");
  await expect(page.getByRole("group", { name: "MolPlot: Bond lengths" })).toBeVisible();
  return errors;
}

const dark = (page: Page) => page.locator("#frame-dark");
const light = (page: Page) => page.locator("#frame-light");
const backgroundOf = (page: Page, frame: string) =>
  page.locator(`${frame} [role=group]`).first().evaluate((node) => getComputedStyle(node).backgroundColor);

test("C2.4 a dark embed and a light embed keep their own theme in one light page", async ({ page }) => {
  const errors = await open(page);
  expect(await backgroundOf(page, "#frame-dark")).toBe(DARK_SURFACE);
  expect(await backgroundOf(page, "#frame-light")).toBe(LIGHT_SURFACE);
  // The dark embed leaves the host document in its own light theme.
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT_SURFACE);
  // Read-only drops the action that mutates.
  await expect(dark(page).getByRole("button", { name: "Clear" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("C8.2 C8.3 the toolbar is one tab stop, arrows move within it, and a menu returns focus", async ({ page }) => {
  await open(page);
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  const mark = dark(page).getByRole("img", { name: "MolPlot" });
  await expect(mark).toBeFocused();
  await expect(dark(page).getByRole("tooltip")).toHaveText("MolPlot");
  await expect(dark(page).getByRole("group").getByText("MolPlot", { exact: true })).toHaveCount(0);
  expect(await mark.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press("Tab");
  await expect(dark(page).getByRole("button", { name: "Reset view" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(dark(page).getByRole("button", { name: "Zoom in" })).toBeFocused();
  await page.keyboard.press("End");
  const trigger = dark(page).getByRole("button", { name: "Export" });
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  // C2.4: the menu opens inside the embed's shadow root, in the embed's theme.
  expect(await menu.evaluate((node) => (node.getRootNode() as ShadowRoot).host?.id)).toBe("header-dark");
  expect(await menu.evaluate((node) => getComputedStyle(node.closest("[role=presentation]") ?? node).backgroundColor)).toBe(DARK_SURFACE);
  await expect(page.getByRole("menuitem", { name: "PNG image" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "SVG image" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Action log")).toHaveText("svg");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();

  // The next tab stop is the next embed, not another button of this toolbar.
  await page.keyboard.press("Tab");
  await expect(light(page).getByRole("img", { name: "MolPlot" })).toBeFocused();
});

test("C5.8 C8.7 icon-only actions have names and tooltips; toggles and shortcuts act", async ({ page }) => {
  await open(page);
  const table = dark(page).getByRole("button", { name: "Data table" });
  await expect(table).toHaveAttribute("aria-pressed", "false");
  await table.click();
  await expect(table).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Action log")).toHaveText("table:true");

  await dark(page).getByRole("button", { name: "Reset view" }).focus();
  await expect(page.getByRole("tooltip")).toHaveText("Reset view (F)");
  await page.locator("#before").focus();
  await page.keyboard.press("f");
  // Several embeds listen on one document; the first to handle the key consumes it.
  await expect(page.getByLabel("Action log")).toHaveText("table:true,fit");
});

test("C4.4 a narrow preview keeps its title in the bar and folds inspect and export into More actions", async ({ page }) => {
  await open(page);
  const narrow = page.locator("#frame-narrow");
  const title = narrow.getByTitle("Dihedral distribution after minimization");
  const bar = narrow.getByRole("group");
  const titleBounds = (await title.boundingBox())!;
  const barBounds = (await bar.boundingBox())!;
  expect(titleBounds.y).toBeGreaterThanOrEqual(barBounds.y);
  expect(titleBounds.y + titleBounds.height).toBeLessThanOrEqual(barBounds.y + barBounds.height);
  await expect(title).toHaveCSS("text-overflow", "ellipsis");
  await expect(narrow.getByRole("button", { name: "Export" })).toHaveCount(0);
  await narrow.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: "Data table" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Export: PNG image" }).click();
  await expect(page.getByLabel("Action log")).toHaveText("png");
});

test("C8.4 the notice announces its state and leaves when the content is ready", async ({ page }) => {
  await open(page);
  const notice = dark(page).getByRole("status");
  await expect(notice).toContainText("Loading structure…");
  await page.evaluate(() => window.preview.notice.update({ kind: "error", message: "Could not open the structure.", detail: "Invalid atom record" }));
  await expect(dark(page).getByRole("alert")).toContainText("Could not open the structure.");
  await dark(page).getByRole("button", { name: "Open sample structure" }).click();
  const host = page.locator("#notice-dark");
  await expect(host).toBeHidden();
  await page.evaluate(() => window.preview.notice.destroy());
  await expect(host).not.toHaveAttribute("hidden");
});

test("C2.3 C3.7 the host document and its embeds follow their own theme owners", async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.preview.light.setTheme("dark"));
  await expect.poll(() => backgroundOf(page, "#frame-light")).toBe(DARK_SURFACE);
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT_SURFACE);
  // Without a chosen mode the document and the narrow embed follow the system preference.
  expect(await backgroundOf(page, "#frame-narrow")).toBe(LIGHT_SURFACE);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => backgroundOf(page, "#frame-narrow")).toBe(DARK_SURFACE);
  await expect(page.locator("body")).toHaveCSS("background-color", DARK_SURFACE);
});

test("C2.4 destroying an embed removes its root, portals and style sheets", async ({ page }) => {
  await open(page);
  const count = () =>
    page.evaluate(() => ({
      children: document.getElementById("header-dark")!.shadowRoot!.childNodes.length,
      sheets: document.getElementById("header-dark")!.shadowRoot!.adoptedStyleSheets.length,
      head: document.head.querySelectorAll("style").length,
      body: document.body.children.length,
    }));
  const before = await count();
  expect(before.sheets).toBeGreaterThan(1);
  // Open and close a menu first, so a portal has existed.
  await dark(page).getByRole("button", { name: "Export" }).click();
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.preview.dark.destroy());
  const after = await count();
  expect(after.children).toBe(0);
  expect(after.sheets).toBe(0);
  expect(after.head).toBeLessThan(before.head);
  expect(after.body).toBe(before.body);
  // The other embeds keep working.
  await light(page).getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByLabel("Action log")).toHaveText("zoom-in");
});

test("C2.6 the embed stays operable in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  await expect(dark(page).getByRole("button", { name: "Zoom in" })).toBeVisible();
  // Forced colors replace the theme surface with a system color.
  expect(await backgroundOf(page, "#frame-dark")).not.toBe(DARK_SURFACE);
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(dark(page).getByRole("img", { name: "MolPlot" })).toBeFocused();
  await page.keyboard.press("Tab");
  const first = dark(page).getByRole("button", { name: "Reset view" });
  await expect(first).toBeFocused();
  // C8.2: keyboard focus is visible.
  expect(await first.evaluate((node) => getComputedStyle(node).outlineStyle)).not.toBe("none");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Action log")).toHaveText("zoom-in");
});

test("C8.4 loading is stated in text under reduced motion", async ({ page }) => {
  // The preview adds no motion of its own; the spinner is Fluent's and follows Fluent's reduced-motion rule.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(dark(page).getByRole("status")).toContainText("Loading structure…");
});

test("C8.1 the embeds pass an accessibility scan, closed and with a menu open", async ({ page }) => {
  await open(page);
  expect(await accessibilityViolations(page)).toEqual([]);
  await dark(page).getByRole("button", { name: "Export" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  expect(await accessibilityViolations(page)).toEqual([]);
});

for (const mode of ["light", "dark"] as const) {
  test(`C7.3 C7.4 C8.1 the embedded notice owns the empty and error states in ${mode}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(mode === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
    await open(page);
    await page.evaluate(theme => {
      const { notice, dark: header } = window.preview;
      header.setTheme(theme);
      notice.setTheme(theme);
      notice.update({ kind: "empty", message: "No structure",
        action: { label: "Load structure", run: () => notice.update({ kind: "error", message: "Could not load the structure.",
          detail: "Invalid atom record" }) } });
    }, mode);
    const frame = dark(page);
    await expect(frame.getByRole("heading").locator("..").locator("p")).toHaveCount(0);
    const reset = frame.getByRole("button", { name: "Reset view (F)", exact: true });
    await expect(reset).toHaveText("");
    await reset.hover();
    await expect(frame.getByRole("tooltip")).toHaveText("Reset view (F)");
    await page.mouse.move(0, 0);
    await expect(frame.getByRole("status")).toHaveCount(0);
    expect(await accessibilityViolations(page)).toEqual([]);
    await capture(page, info, `consumer-structure-empty-${mode}`);
    await frame.getByRole("button", { name: "Load structure" }).click();
    const alert = frame.getByRole("alert");
    await expect(alert).toHaveCount(1);
    await expect(frame.getByText("674 atoms")).toHaveCount(0);
    expect(await accessibilityViolations(page)).toEqual([]);
    await capture(page, info, `consumer-structure-error-${mode}`);
    await assertErrorDisclosure(alert, "Could not load the structure.", "Invalid atom record");
    await frame.evaluate(el => { (el as HTMLElement).style.width = "200px"; });
    const sentence = alert.getByText("Could not load the structure.", { exact: true });
    expect(await sentence.evaluate(el => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThan(1);
    expect(await alert.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await frame.getByRole("button", { name: "Open sample structure" }).click();
    await expect(page.locator("#notice-dark")).toBeHidden();
    await page.evaluate(() => window.preview.notice.update({ kind: "empty", message: "No selection" }));
    const passive = frame.getByRole("heading", { name: "No selection" }).locator("..");
    await expect(passive).toHaveText("No selection");
    await expect(passive.getByRole("button")).toHaveCount(0);
  });
}

test("C7.4 at 390px lengthy preview diagnostics wrap and scroll below the explanation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const path = "/measurements/" + "ab".repeat(900);
  await page.evaluate(path => window.preview.notice.update({
    kind: "error", message: "Could not read the selected measurements file.",
    explanation: "The file contains an unknown column.", detail: path + "\n\nInvalid column",
  }), path);
  const alert = dark(page).getByRole("alert");
  await alert.getByRole("button", { name: "Details" }).press("Enter");
  await assertErrorDisclosure(alert, "Could not read the selected measurements file.", path + "\nInvalid column",
    { initiallyOpen: true, longDiagnostic: true });
  const explanation = alert.getByText("The file contains an unknown column.");
  const technical = alert.locator("code");
  const panel = explanation.locator("..");
  const gap = await panel.evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue("--spacingVerticalXS")));
  const textBox = (await explanation.boundingBox())!;
  const codeBox = (await technical.boundingBox())!;
  expect(Math.abs(codeBox.y - textBox.y - textBox.height - gap)).toBeLessThanOrEqual(1);
  expect((await technical.textContent())?.includes("\n\n")).toBe(false);
  const bounds = (await alert.boundingBox())!;
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
});
