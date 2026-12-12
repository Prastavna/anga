import { expect, test } from "@playwright/test";
import { expectVisualTarget, openVisualCase } from "./helpers.ts";

test("depth chart with bids and asks", async ({ page }) => {
  await openVisualCase(page, "depth");
  await expectVisualTarget(page, "anga-depth-chart");
  await expect(page.locator('anga-depth-chart [part="bid-area"]')).toBeVisible();
  await expect(page.locator('anga-depth-chart [part="ask-area"]')).toBeVisible();
  await expect(page.locator('anga-depth-chart [part="summary"]')).toContainText("Spread");
  await expect(page.locator("#fixture")).toHaveScreenshot("depth.png");
});
