import { expect, test, type Locator } from "@playwright/test";
import { nativeButton } from "./native-button";
import { contrast } from "../contrast";
import { capture } from "../evidence";
import { accessibilityViolations } from "./axe";

const channels = (css: string) => css.match(/[\d.]+/g)!.map(Number);

/** Read device-independent pixels through the middle of the bottom edge.
 * Some controls paint inside a transparent 1px border using a pseudo-element. */
async function bottomPixels(control: Locator) {
  const png = await control.screenshot({ scale: "css" });
  return control.evaluate(async (_, encoded) => {
    const image = new Image();
    image.src = "data:image/png;base64," + encoded;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(Math.floor(image.width / 2), image.height - 4, 1, 4).data;
    return [0, 4, 8, 12].map(offset => [...pixels.slice(offset, offset + 3)]);
  }, png.toString("base64"));
}
async function token(control: Locator, name: string) {
  return control.evaluate((el, tokenName) => {
    const probe = document.createElement("span");
    probe.style.color = `var(--${tokenName})`;
    el.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);
}

for (const mode of ["light", "dark"] as const) {
  test(`C5.1 filled textarea text and placeholders on three surfaces in ${mode}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(mode === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
    await page.goto("/fields");
    const surfaces = page.getByRole("region");
    await expect(surfaces).toHaveCount(3);
    for (const [index, surface] of (await surfaces.all()).entries()) {
      const expected = await token(surface, index === 0 ? "colorNeutralBackground3" : "colorNeutralBackground1");
      const areas = surface.getByRole("textbox", { name: "Annotation", exact: true });
      await expect(areas).toHaveCount(2);
      for (const area of await areas.all()) {
        const bg = await area.evaluate(el => {
          for (let ancestor: Element | null = el; ancestor; ancestor = ancestor.parentElement) {
            const color = getComputedStyle(ancestor).backgroundColor;
            if (color !== "rgba(0, 0, 0, 0)") return color;
          }
          throw new Error("Missing textarea background");
        });
        expect(bg).toBe(expected);
        await expect(area).toHaveAttribute("placeholder", "Describe the observation");
        const hint = await area.evaluate(el => getComputedStyle(el, "::placeholder").color);
        expect(contrast(channels(hint), channels(bg))).toBeGreaterThanOrEqual(4.5);
        await area.fill("First observation\nSecond observation");
        const ink = await area.evaluate(el => getComputedStyle(el).color);
        expect(contrast(channels(ink), channels(bg))).toBeGreaterThanOrEqual(4.5);
      }
    }
    await capture(page, info, `field-appearances-${mode}`);
  });

  test(`C5.1 C8.2 commit native numbers and colors, identify invalid fields in ${mode}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/fields");
    const surface = page.getByRole("region", { name: "Surface 1" });
    const native = surface.getByRole("group", { name: "Native fields" });
    const offset = native.getByRole("textbox", { name: "Offset" });
    const color = native.getByRole("textbox", { name: "Series color" });
    const offsetHost = native.locator("fluent-text-input", { has: page.getByRole("textbox", { name: "Offset" }) });
    const colorHost = native.locator("fluent-text-input", { has: page.getByRole("textbox", { name: "Series color" }) });
    const commit = await nativeButton(page, '[aria-label="Surface 1"] form', "Apply measurements");
    const saved = native.getByRole("status", { name: "Applied measurements" });
    await expect(offsetHost).toHaveAttribute("inputmode", "decimal");
    await offset.fill("-2.5e1");
    await color.fill("#a1b2c3");
    await commit.click();
    await expect(saved).toHaveText("-25 Å · #A1B2C3");
    for (const text of ["", "12px", "1e9999"]) {
      await offset.fill(text);
      await commit.click();
      await expect(offset).toBeFocused();
      await expect(offsetHost).toHaveAttribute("aria-invalid", "true");
      await expect(offsetHost).toHaveAccessibleDescription("Enter a finite decimal value for Offset.");
      await expect(offsetHost.locator("..").getByRole("alert")).toHaveText("Enter a finite decimal value for Offset.");
      await expect(saved).toHaveText("-25 Å · #A1B2C3");
    }
    await offset.fill(".75");
    await color.fill("#zzzzzz");
    await commit.click();
    await expect(color).toBeFocused();
    await expect(colorHost).toHaveAttribute("aria-invalid", "true");
    await expect(colorHost.locator("..").getByRole("alert")).toHaveText("Enter Series color as #RRGGBB.");
    await color.fill("#c0ffee");
    await commit.click();
    await expect(saved).toHaveText("0.75 Å · #C0FFEE");
    await expect(colorHost).toHaveAttribute("aria-invalid", "false");
    await expect(colorHost.locator("..").getByRole("alert")).toBeEmpty();

    const picker = page.getByRole("group", { name: "Series color" });
    const selected = picker.getByRole("status", { name: "Selected color" });
    for (const name of ["Hue", "Saturation", "Brightness"]) {
      const slider = picker.getByRole("slider", { name });
      const previous = await selected.textContent();
      await slider.focus();
      await slider.press("ArrowRight");
      await expect(selected).not.toHaveText(previous!);
    }
  });

  // Fluent Web Components 3.2.5 keeps the neutral bottom stroke on user-invalid
  // underline inputs and exposes aria-describedby on the host instead of its
  // focusable textbox. Each probe becomes an unexpected pass on its own fix.
  for (const defect of ["resting invalid stroke", "focused textbox description"] as const) {
    test(`C8.2 upstream native ${defect} in ${mode}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode });
      await page.goto("/fields");
      const surface = page.getByRole("region", { name: "Surface 1" });
      const group = surface.getByRole("group", { name: "Native fields" });
      const textbox = group.getByRole("textbox", { name: "Offset" });
      const host = group.locator("fluent-text-input", { has: page.getByRole("textbox", { name: "Offset" }) });
      await textbox.fill("2");
      await textbox.fill("");
      await (await nativeButton(page, '[aria-label="Surface 1"] form', "Apply measurements")).click();
      await expect(textbox).toBeFocused();
      const message = "Enter a finite decimal value for Offset.";
      await expect(host).toHaveAccessibleDescription(message);
      if (defect === "resting invalid stroke") {
        await textbox.press("Tab");
        expect(await textbox.evaluate(el => el.matches(":user-invalid"))).toBe(true);
        const pixels = await bottomPixels(host.locator("[part=root]"));
        const invalid = channels(await token(surface, "colorPaletteRedBorder2"));
        test.fail(true, "Fluent underline retains colorNeutralStrokeAccessible after invalid input blurs.");
        expect(pixels).toContainEqual(invalid);
      } else {
        test.fail(true, "Fluent leaves the internal textbox without the host’s accessible description.");
        await expect(textbox).toHaveAccessibleDescription(message);
      }
    });
  }

  test(`C5.1 C8.1 C8.2 underline focus, validation, disabled and adornments in ${mode}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.setViewportSize(mode === "light" ? { width: 1440, height: 900 } : { width: 2560, height: 1291 });
    await page.goto("/fields");
    const surface = page.getByRole("region", { name: "Surface 1" });
    const bg = channels(await surface.evaluate(el => getComputedStyle(el).backgroundColor));
    const focus = channels(await token(surface, "colorCompoundBrandStroke"));
    const native = surface.locator("fluent-text-input", { has: page.getByRole("textbox", { name: "Offset" }) });
    const react = surface.locator(".fui-Input").first();
    for (const [control, root, previous] of [
      [react.locator("input"), react, null],
      [native.locator("input"), native.locator("[part=root]"), surface.locator(".fui-Textarea textarea")],
    ] as const) {
      if (previous) await previous.focus();
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
      await expect.poll(async () => (await bottomPixels(root)).filter(pixel => pixel.join() === focus.join()).length).toBeGreaterThanOrEqual(2);
      expect(contrast(focus, bg)).toBeGreaterThanOrEqual(3);
      await control.fill("2");
      await expect(control).toHaveValue("2");
    }
    for (const field of [react, native]) {
      await expect(field.getByText("X", { exact: true })).toBeVisible();
      await expect(field.getByText("Å", { exact: true })).toBeVisible();
    }
    const inner = native.locator("input");
    await native.evaluate(el => el.toggleAttribute("disabled", true));
    await expect(inner).toBeDisabled();
    await expect(native.locator("[part=root]")).toHaveCSS("border-bottom-color", await token(surface, "colorNeutralStrokeDisabled"));
    const disabled = surface.getByLabel("Reference");
    await expect(disabled).toBeDisabled();
    await expect(disabled.locator("..")).toHaveCSS("border-bottom-color", await token(surface, "colorNeutralStrokeDisabled"));
    expect.soft(await accessibilityViolations(page)).toEqual([]);
    await page.goto("/charts");
    const width = page.getByRole("spinbutton", { name: "Width" });
    await width.fill("-1");
    await width.press("Tab");
    await expect(width).toHaveAttribute("aria-invalid", "true");
    await expect(width).toHaveAccessibleDescription(/Width must be positive/);
    const panel = page.getByRole("complementary", { name: "Inspector" });
    const invalid = channels(await token(panel, "colorPaletteRedBorder2"));
    await expect.poll(() => bottomPixels(width.locator(".."))).toContainEqual(invalid);
    expect(contrast(invalid, channels(await token(panel, "colorNeutralBackground1")))).toBeGreaterThanOrEqual(3);
    await capture(page, info, `field-validation-${mode}`);
  });
}
