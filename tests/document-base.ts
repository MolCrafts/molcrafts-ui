import { expect, type Locator } from "@playwright/test";

function themeOf(locator: Locator) {
  return locator.evaluate(element => {
    const css = getComputedStyle(element);
    return {
      font: css.fontFamily, color: css.color, background: css.backgroundColor,
      brand: css.getPropertyValue("--colorBrandBackground").trim(),
    };
  });
}

export async function assertDocumentBase(base: Locator, provider: Locator, mode: "light" | "dark") {
  const theme = await themeOf(provider);
  expect(theme.font).toContain("Segoe UI");
  expect(theme.background).toBe(mode === "light" ? "rgb(255, 255, 255)" : "rgb(41, 41, 41)");
  expect(theme.brand).not.toBe("");
  expect(await themeOf(base)).toEqual(theme);

  const reset = await base.evaluate(element => {
    const probe = element.ownerDocument.createElement("div");
    probe.innerHTML = "<ol><li>one</li></ol><ul><li>two</li></ul><menu><li>three</li></menu>" +
      "<fieldset><legend>Units</legend></fieldset><dl><dt>Unit</dt><dd>nm</dd></dl><h2>Distance</h2><p>Value</p>";
    (element.shadowRoot ?? element).append(probe);
    const css = (tag: string) => getComputedStyle(probe.querySelector(tag)!);
    const result = {
      lists: ["ol", "ul", "menu"].map(tag => [css(tag + " li").listStyleType, css(tag).paddingInlineStart, css(tag).margin]),
      fieldset: css("fieldset").borderStyle, indent: css("dd").marginInlineStart,
      headingInheritsSize: css("h2").fontSize === getComputedStyle(probe).fontSize,
      headingMargin: css("h2").margin, paragraphMargin: css("p").margin,
    };
    probe.remove();
    return result;
  });
  expect(reset).toEqual({
    lists: Array.from({ length: 3 }, () => ["none", "0px", "0px"]),
    fieldset: "none", indent: "0px", headingInheritsSize: true, headingMargin: "0px", paragraphMargin: "0px",
  });
}

export async function assertDialogTheme(trigger: Locator, dialog: Locator) {
  await trigger.focus();
  // Fluent transitions button colors when the theme changes. Measure the settled opener.
  await trigger.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
  });
  const opener = await themeOf(trigger);
  await trigger.press("Enter");
  const text = await themeOf(dialog.locator("p"));
  expect(text.font).toBe(opener.font);
  expect(text.color).toBe(opener.color);
  expect(text.brand).toBe(opener.brand);
}
