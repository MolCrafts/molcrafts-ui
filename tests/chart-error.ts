import { expect, type Locator } from "@playwright/test";

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  return (await locator.boundingBox())!;
}

async function assertDiagnosticScroll(message: Locator) {
  const metrics = await message.evaluate(code => {
    const style = getComputedStyle(code);
    const limit = 8 * parseFloat(style.lineHeight);
    // Follow rendered ancestors across slots as well as ordinary React markup.
    for (let el: Element | null = code; el && el.getAttribute("role") !== "alert";) {
      if (/^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) {
        const end = el.scrollHeight - el.clientHeight;
        el.scrollTop = end;
        const remaining = end - el.scrollTop;
        el.scrollTop = 0;
        return { limit, height: el.getBoundingClientRect().height, remaining, overflowX: el.scrollWidth - el.clientWidth };
      }
      el = el.assignedSlot ?? el.parentElement ?? (el.getRootNode() as ShadowRoot).host;
    }
    throw new Error("The settled diagnostic has no vertical scroll region inside the alert");
  });
  expect(metrics.height).toBeGreaterThan(0);
  expect(metrics.height).toBeLessThanOrEqual(metrics.limit + 1);
  expect(Math.abs(metrics.remaining)).toBeLessThanOrEqual(1);
  expect(metrics.overflowX).toBeLessThanOrEqual(1);
}

/** C7.4. One sentence, a Fluent accordion disclosing the diagnostic, and nothing painted outside the bar. */
export async function assertErrorDisclosure(alert: Locator, sentence: string, diagnostic: string | RegExp,
  { initiallyOpen = false, longDiagnostic = false } = {}) {
  const trigger = alert.getByRole("button", { name: "Details", exact: true });
  const summary = alert.getByText(sentence, { exact: true });
  const message = alert.locator("code");
  const dismiss = alert.getByRole("button", { name: "Dismiss", exact: true });
  await expect(trigger).toHaveAttribute("aria-expanded", String(initiallyOpen));
  if (initiallyOpen) await trigger.press("Space");
  await expect(message).toBeHidden();
  await trigger.scrollIntoViewIfNeeded();
  await expect(alert.getByRole("button")).toHaveCount(1 + await dismiss.count());
  const icon = await box(alert.locator("svg:visible").first());
  const closed = await box(summary);
  expect(icon.x + icon.width).toBeLessThanOrEqual(closed.x);

  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toBeFocused();
  await expect(message).toBeVisible();
  if (typeof diagnostic === "string") expect(await message.textContent()).toBe(diagnostic);
  else await expect(message).toHaveText(diagnostic);
  // Wait for Fluent's disclosure animation to finish before measuring its final layout.
  await alert.evaluate(async el => {
    await Promise.all(el.getAnimations({ subtree: true }).filter(animation => animation.playState === "running" &&
      animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
  });
  if (longDiagnostic) await assertDiagnosticScroll(message);
  const bar = await box(alert);
  const detail = await box(message);
  expect(detail.y).toBeGreaterThanOrEqual(closed.y + closed.height);
  expect(detail.x).toBeGreaterThanOrEqual(bar.x);
  expect(detail.x + detail.width).toBeLessThanOrEqual(bar.x + bar.width);
  expect(detail.y + detail.height).toBeLessThanOrEqual(bar.y + bar.height);
  expect(await alert.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  expect(await message.evaluate(el => {
    const css = getComputedStyle(el);
    return css.fontFamily.replace(/["' ]/g, "") === css.getPropertyValue("--fontFamilyMonospace").replace(/["' ]/g, "");
  })).toBe(true);
  expect(await message.evaluate(el => getComputedStyle(el).userSelect)).toBe("text");
  if (!initiallyOpen) {
    await trigger.press("Space");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(message).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}

export async function assertWrappedError(bar: Locator, sentence: string) {
  await expect.poll(() => bar.getByText(sentence, { exact: true }).evaluate(el =>
    el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThan(1);
  expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
}
