import { expect, type Locator } from "@playwright/test";

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  return (await locator.boundingBox())!;
}

async function labelBounds(trigger: Locator) {
  return trigger.evaluate(button => {
    const slotted = button.querySelector("slot")?.assignedElements()[0];
    const label = slotted ?? button;
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (walker.currentNode.textContent?.trim() === "Details") {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        const { right, top, bottom } = range.getBoundingClientRect();
        return { right, top, bottom };
      }
    }
    throw new Error("Missing visible Details label");
  });
}

async function assertBarPadding(alert: Locator) {
  const { top, bottom, spacing } = await alert.evaluate(el => {
    const css = getComputedStyle(el);
    return { top: css.paddingTop, bottom: css.paddingBottom, spacing: css.getPropertyValue("--spacingVerticalXS").trim() };
  });
  expect([top, bottom]).toEqual([spacing, spacing]);
}

async function assertDiagnosticScroll(message: Locator, barGrowth: number) {
  const metrics = await message.evaluate(code => {
    const style = getComputedStyle(code);
    const limit = 8 * parseFloat(style.lineHeight);
    const gap = parseFloat(style.getPropertyValue("--spacingVerticalXS"));
    // Follow rendered ancestors across slots as well as ordinary React markup.
    for (let el: Element | null = code; el && el.getAttribute("role") !== "alert";) {
      if (/^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) {
        const end = el.scrollHeight - el.clientHeight;
        el.scrollTop = end;
        const remaining = end - el.scrollTop;
        el.scrollTop = 0;
        return { limit, gap, height: el.getBoundingClientRect().height, remaining, overflowX: el.scrollWidth - el.clientWidth };
      }
      el = el.assignedSlot ?? el.parentElement ?? (el.getRootNode() as ShadowRoot).host;
    }
    throw new Error("The settled diagnostic has no vertical scroll region inside the alert");
  });
  expect(metrics.height).toBeGreaterThan(0);
  expect(metrics.height).toBeLessThanOrEqual(metrics.limit + 1);
  expect(barGrowth).toBeLessThanOrEqual(metrics.limit + metrics.gap + 1);
  expect(Math.abs(metrics.remaining)).toBeLessThanOrEqual(1);
  expect(metrics.overflowX).toBeLessThanOrEqual(1);
}

/** C7.4. Measure painted content rather than the two libraries' different button and slot trees. */
export async function assertErrorDisclosure(alert: Locator, sentence: string, diagnostic: string | RegExp,
  { initiallyOpen = false, longDiagnostic = false } = {}) {
  const trigger = alert.getByRole("button", { name: "Details", exact: true });
  const summary = alert.getByText(sentence, { exact: true });
  const message = alert.locator("code");
  const icon = alert.locator("svg:visible").first();
  const chevron = alert.locator("svg:visible").last();
  const dismiss = alert.getByRole("button", { name: "Dismiss", exact: true });
  await expect(trigger).toHaveAttribute("aria-expanded", String(initiallyOpen));
  if (initiallyOpen) await trigger.press("Space");
  await expect(message).toBeHidden();
  await trigger.scrollIntoViewIfNeeded();
  const firstRow = [icon, summary, trigger, ...(await dismiss.count() ? [dismiss] : [])];
  await expect(alert.getByRole("button")).toHaveCount(1 + await dismiss.count());
  await assertBarPadding(alert);
  const closedBar = await box(alert);
  const closed = await Promise.all(firstRow.map(box));
  expect(closed[0].x + closed[0].width).toBeLessThanOrEqual(closed[1].x);
  expect(closed[1].x + closed[1].width).toBeLessThanOrEqual(closed[2].x + 1);
  expect(closed[2].y + closed[2].height).toBeGreaterThan(closed[1].y);
  expect(closed[1].y + closed[1].height).toBeGreaterThan(closed[2].y);
  expect((await box(chevron)).x + 1).toBeGreaterThanOrEqual((await labelBounds(trigger)).right);

  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toBeFocused();
  await expect(message).toBeVisible();
  await expect(message).toHaveText(diagnostic);
  // Wait for Fluent's disclosure animation to finish before measuring its final layout.
  await alert.evaluate(async el => {
    await Promise.all(el.getAnimations({ subtree: true }).filter(animation => animation.playState === "running" &&
      animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
  });
  const open = await Promise.all(firstRow.map(box));
  for (const [i, rect] of open.entries()) {
    for (const dim of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(rect[dim] - closed[i][dim]), `first-row item ${i} ${dim}`).toBeLessThanOrEqual(1);
    }
  }
  expect((await box(chevron)).x + 1).toBeGreaterThanOrEqual((await labelBounds(trigger)).right);
  const firstLine = await summary.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const { top, bottom } = range.getClientRects()[0];
    return { top, bottom };
  });
  const label = await labelBounds(trigger);
  expect(label.top).toBeLessThan(firstLine.bottom);
  expect(label.bottom).toBeGreaterThan(firstLine.top);
  const detail = await box(message);
  const bar = await box(alert);
  await assertBarPadding(alert);
  if (longDiagnostic) await assertDiagnosticScroll(message, bar.height - closedBar.height);
  expect(Math.abs(detail.x - open[1].x)).toBeLessThanOrEqual(1);
  const metrics = await alert.evaluate(el => {
    const css = getComputedStyle(el);
    return {
      end: parseFloat(css.paddingRight) + parseFloat(css.borderRightWidth),
      size: css.getPropertyValue("--fontSizeBase200").trim(),
      font: css.getPropertyValue("--fontFamilyMonospace").trim(),
      overflow: el.scrollWidth - el.clientWidth,
    };
  });
  expect(Math.abs(bar.x + bar.width - metrics.end - detail.x - detail.width)).toBeLessThanOrEqual(1);
  expect(metrics.overflow).toBeLessThanOrEqual(1);
  await expect(message).toHaveCSS("font-size", metrics.size);
  expect(await message.evaluate(el => getComputedStyle(el).fontFamily.replace(/["' ]/g, ""))).toBe(metrics.font.replace(/["' ]/g, ""));
  expect(await message.evaluate(el => getComputedStyle(el).userSelect)).toBe("text");
  if (!initiallyOpen) {
    await trigger.press("Space");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(message).toBeHidden();
    await expect(trigger).toBeFocused();
  }
}
