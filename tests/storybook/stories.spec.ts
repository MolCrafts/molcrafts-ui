import { assertErrorDisclosure } from "../chart-error";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { capture } from "../evidence";
import { svgMarkContrast } from "../contrast";
import { accessibilityViolations } from "../consumer/axe";

type Entry = { id: string; type: string };
const index = JSON.parse(readFileSync(new URL("../../storybook-static/index.json", import.meta.url), "utf8"));
const examples = (Object.values(index.entries) as Entry[]).filter(entry => entry.type === "story");
if (!examples.length) throw new Error("The built Storybook has no integration stories");

for (const theme of ["light", "dark"]) {
  for (const { id } of examples) {
    test(`C2.1, C5.5, C7.3, C7.4, C8.1, C9.3 – ${id} in ${theme}`, async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.setViewportSize(theme === "dark" ? { width: 2560, height: 1291 } : { width: 1440, height: 900 });
      await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
      const canvas = page.locator(`#storybook-root [data-color-mode="${theme}"]`);
      await expect(canvas).toBeVisible();
      if (/--error-(state|details)$/.test(id)) {
        const sentence = id.startsWith("hosts-") ? "Could not open measurements.csv." :
          id.startsWith("charts-chart-element") ? "Could not display Catalyst yield." :
          id.startsWith("charts-vegaliteview") ? "Could not display Trend measurements." :
          "Could not display Absorbance versus concentration.";
        const alert = canvas.getByRole("alert");
        const inspect = () => assertErrorDisclosure(alert, sentence, /absorbance_[a-f0-9]{128}/, { initiallyOpen: id.endsWith("--error-details") });
        await inspect();
        expect(await accessibilityViolations(page)).toEqual([]);
        await capture(page, info, `${id}-${theme}`);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.reload();
        await inspect();
        const bounds = (await alert.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
      } else if (/^hosts-(?:native|react)-error--dismissible$/.test(id)) {
        const bar = canvas.getByRole("alert");
        const header = bar.getByRole("button", { name: "Details" });
        await header.press("Enter");
        await expect(header).toBeFocused();
        await expect(bar.getByText("A column is missing from the file.")).toBeVisible();
        await expect(bar.locator("code")).toHaveCount(0);
        expect(await accessibilityViolations(page)).toEqual([]);
        await bar.getByLabel("Dismiss", { exact: true }).press("Space");
        await expect(bar).toHaveCount(0);
      } else if (id.startsWith("hosts-shadow-root")) {
        const units = canvas.getByRole("button", { name: /Units/ });
        await units.focus();
        await page.keyboard.press("Enter");
        await page.getByRole("menuitem", { name: "Nanometers" }).click();
        await expect(units).toHaveAccessibleName("Units (nm)");
        const details = canvas.getByRole("button", { name: "Figure details" });
        await details.click();
        await expect(canvas.getByRole("dialog")).toContainText("displayed in nm");
        expect(await accessibilityViolations(page)).toEqual([]);
        await capture(page, info, `${id}-dialog-${theme}`);
        await canvas.getByRole("button", { name: "Close" }).click();
        await expect(details).toBeFocused();
        await expect(canvas.getByRole("dialog")).toHaveCount(0);
        await expect(units).toBeVisible();
      } else if (id.startsWith("hosts-workspace")) {
        const region = canvas.getByRole("region", { name: "Documents" });
        const tab = (name: string) => region.getByRole("tab", { name, exact: true });
        await expect(region.getByRole("tab")).toHaveCount(3);
        // Panes are groups, not landmarks named like their documents, and no empty alert stands in the page.
        await expect(region.getByRole("region")).toHaveCount(0);
        await expect(region.getByRole("group", { name: "Sketch" })).toBeVisible();
        await expect(canvas.getByRole("alert")).toHaveCount(0);
        // Without tab strips the documents stay mounted, and come back with them.
        await canvas.getByRole("button", { name: "Hide tabs" }).click();
        await expect(region.getByRole("tab")).toHaveCount(0);
        await expect(region.getByText("A 2D drawing of the molecule.")).toBeVisible();
        await canvas.getByRole("button", { name: "Show tabs" }).click();
        await expect(region.getByRole("tab")).toHaveCount(3);
        // The structure opens in its own pane, beside the sketch.
        const sketch = (await tab("Sketch").boundingBox())!;
        const structure = (await tab("3D structure").boundingBox())!;
        expect(structure.x).toBeGreaterThan(sketch.x + sketch.width);
        // An edited document is marked, and the host asks before it closes.
        await tab("Notes.md").click();
        await region.getByRole("textbox", { name: "Notes" }).fill("Edited.");
        await expect(tab("Notes.md, unsaved changes")).toBeVisible();
        await region.getByRole("button", { name: "Close Notes.md, unsaved changes" }).click();
        await expect(canvas.getByText("Discard changes to notes?")).toBeVisible();
        await canvas.getByRole("button", { name: "Keep" }).click();
        await expect(tab("Notes.md, unsaved changes")).toBeVisible();
        // A document's actions show in its pane's strip only while it is in front.
        const commands = region.getByRole("toolbar", { name: "Document commands" });
        await expect(commands.getByRole("button", { name: "Save notes" })).toBeVisible();
        await tab("3D structure").click();
        await expect(region.getByRole("button", { name: "Save notes" })).toHaveCount(0);
        await expect(commands).toHaveCount(0);
        // A new tab opens after the one in front; a preview tab is replaced in place and kept by a double click.
        await canvas.getByRole("button", { name: "Preview Bonds.csv" }).click();
        const peek = (await tab("Bonds.csv, preview").boundingBox())!;
        expect(peek.x).toBeLessThan((await tab("Notes.md, unsaved changes").boundingBox())!.x);
        // Behind another tab the preview still keeps its place.
        await tab("Notes.md, unsaved changes").click();
        await canvas.getByRole("button", { name: "Preview Angles.csv" }).click();
        await expect(tab("Bonds.csv, preview")).toHaveCount(0);
        expect((await tab("Angles.csv, preview").boundingBox())!.x).toBe(peek.x);
        await tab("Angles.csv, preview").dblclick();
        await expect(tab("Angles.csv")).toBeVisible();
        // A tab the host opens behind the one it keeps in front stays behind.
        await canvas.getByRole("button", { name: "Open Torsions.csv behind" }).click();
        await expect(tab("Torsions.csv")).toHaveAttribute("aria-selected", "false");
        await expect(tab("Angles.csv")).toHaveAttribute("aria-selected", "true");
        // Only the user's own changes of the document in front are reported.
        const recent = canvas.getByText(/^Recently in front: /);
        await expect(recent).toHaveText(/^Recently in front: Angles\.csv, notes, /);
        await expect(recent).not.toHaveText(/Torsions/);
        // Restoring a stored arrangement is not the user bringing a document forward:
        // the document the host keeps in front stays there.
        await canvas.getByRole("button", { name: "Store this arrangement" }).click();
        await tab("3D structure").click();
        await expect(recent).toHaveText(/^Recently in front: structure, Angles\.csv, /);
        await canvas.getByRole("button", { name: "Reopen the stored arrangement" }).click();
        await expect(tab("3D structure")).toHaveAttribute("aria-selected", "true");
        await expect(recent).toHaveText(/^Recently in front: structure, Angles\.csv, /);
        // Ctrl+Shift+Arrow moves the active document into the adjacent pane.
        await tab("Sketch").click();
        await page.keyboard.press("Control+Shift+ArrowRight");
        const moved = (await tab("Sketch").boundingBox())!;
        expect(moved.y).toBe((await tab("3D structure").boundingBox())!.y);
        expect(moved.x).toBeGreaterThan(sketch.x + sketch.width);
        // Closing a document hands the focus to the one now in front.
        await tab("3D structure").click();
        await region.getByRole("button", { name: "Close 3D structure" }).click();
        await expect(tab("3D structure")).toHaveCount(0);
        expect(await region.evaluate(el => el.contains(document.activeElement))).toBe(true);
        // A document that cannot close offers no close action.
        await tab("Sketch").click();
        await expect(region.getByRole("button", { name: "Close Sketch" })).toHaveCount(0);
        await page.keyboard.press("Delete");
        await expect(tab("Sketch")).toBeVisible();
        // Delete on a focused tab asks to close it.
        await tab("Notes.md, unsaved changes").focus();
        await page.keyboard.press("Delete");
        await expect(canvas.getByText("Discard changes to notes?")).toBeVisible();
        // The host closing another document leaves the focus in the one being edited.
        await canvas.getByRole("button", { name: "Keep" }).click();
        await tab("Notes.md, unsaved changes").press("Enter");
        const notes = region.getByRole("textbox", { name: "Notes" });
        await notes.focus();
        await canvas.getByRole("button", { name: "Close Angles.csv" }).evaluate(button => (button as HTMLElement).click());
        await expect(tab("Angles.csv")).toHaveCount(0);
        await expect(notes).toBeFocused();
      } else if (id.startsWith("hosts-embedded-preview")) {
        const mark = canvas.getByRole("img", { name: "MolPlot" });
        await mark.focus();
        await expect(canvas.getByRole("tooltip")).toHaveText("MolPlot");
        expect(await mark.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        await canvas.getByRole("button", { name: "Data table" }).click();
        const value = canvas.getByRole("cell", { name: "1.09" });
        await expect(value).toBeVisible();
        await expect(canvas.getByRole("columnheader", { name: "Length (Å)" })).toBeVisible();
      } else if (id.startsWith("conformance-")) {
        await expect(canvas).toHaveText("Storybook has 0 conformance findings.");
      } else if (/--(empty|no-match)$/.test(id)) {
        await expect(canvas.getByRole("heading")).toHaveText(id.endsWith("--empty") ? "No measurements" : "No measurements match the Overnight filter.");
        await expect(canvas.getByRole("heading").locator("..").locator("p")).toHaveCount(0);
        await expect(canvas.getByRole("status")).toHaveCount(0);
      } else if (id.endsWith("--loading")) {
        await expect(canvas.getByRole("status")).toBeVisible();
      } else {
        const figure = canvas.getByRole("figure");
        if (id.startsWith("charts-chart-element")) await expect(figure).toHaveAccessibleName("Catalyst yield");
        await expect(figure).toBeVisible();
        await expect(figure.locator("svg, canvas").first()).toBeVisible();
        if (id.endsWith("--outlined-series")) {
          const points = figure.locator(".mark-symbol.role-mark path");
          await expect(points).toHaveCount(7);
          expect(await points.evaluateAll(marks => new Set(marks.map(mark => getComputedStyle(mark).fill)).size)).toBe(7);
        }
        if (!id.endsWith("--canvas")) expect(await svgMarkContrast(figure), id).toBeGreaterThanOrEqual(3);
      }
      expect(await accessibilityViolations(page)).toEqual([]);
      await capture(page, info, `${id}-${theme}${id.includes("--error-") ? "-390" : ""}`);
      if (/--(empty|no-match)$/.test(id) || id === "charts-vegaview--error-state") {
        await canvas.getByRole("button", { name: /Load sample series|Clear filter/ }).click();
        await expect(canvas.getByRole("figure")).toHaveAttribute("data-chart-state", "ready");
      }
      expect(errors).toEqual([]);
    });
  }
}
