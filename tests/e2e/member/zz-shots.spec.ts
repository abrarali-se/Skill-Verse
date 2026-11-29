// TEMPORARY: screenshots of the chat side panel for the design review. Not part of the suite.
import type { Page } from "@playwright/test";

import { signedInTest } from "../helpers/signed-in";

const test = signedInTest("member");
const OUT = process.env.SHOTS_DIR ?? "tests/e2e/.results/shots";

async function shot(page: Page, name: string) {
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

async function openFirstChat(page: Page) {
  await page.goto("/messages", { waitUntil: "networkidle" });
  await page.locator("a[href*='room='], button:has-text('ago'), li a").first().click().catch(() => undefined);
  await page.waitForTimeout(2500);
}

test("chat panel screenshots", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFirstChat(page);
  await shot(page, "1_desktop_goals");
  await page.getByRole("tab", { name: "Sessions" }).first().click().catch(() => undefined);
  await shot(page, "2_desktop_sessions");
  await page.getByRole("button", { name: "All swaps" }).first().click().catch(() => undefined);
  await shot(page, "3_desktop_list");
  await page.getByRole("tab", { name: "Media" }).first().click().catch(() => undefined);
  await shot(page, "4_desktop_media");
  await page.getByRole("button", { name: /more|menu|options/i }).last().click().catch(() => undefined);
  await page.getByRole("menuitem", { name: /leave a review/i }).click().catch(() => undefined);
  await shot(page, "5_desktop_review");

  await page.setViewportSize({ width: 390, height: 844 });
  await openFirstChat(page);
  await shot(page, "6_phone_chat");
  await page.getByRole("button", { name: /plan|swap/i }).first().click().catch(() => undefined);
  await shot(page, "7_phone_panel");
});
