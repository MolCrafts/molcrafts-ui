import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Page, TestInfo } from "@playwright/test";

/** Preserve screenshots for both suites when their Playwright output directory is cleaned. */
export async function capture(page: Page, info: TestInfo, name: string) {
  const dir = join(process.cwd(), ".ci-out", "family-evidence");
  await mkdir(dir, { recursive: true });
  const path = join(dir, name + ".png");
  await page.screenshot({ path });
  await info.attach(name, { path, contentType: "image/png" });
}
