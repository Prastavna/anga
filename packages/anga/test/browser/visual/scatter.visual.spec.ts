import { expect, test } from "@playwright/test";
import { expectVisualTarget, openVisualCase } from "./helpers.ts";

test("scatter chart with groups", async ({ page }) => {
  await openVisualCase(page, "scatter-groups");
  await expectVisualTarget(page, "anga-scatter-chart");
  await expect(page.locator('anga-scatter-chart [part="mark"]')).toHaveCount(8);
  await expect(page.locator('anga-scatter-chart [part="legend-item"]')).toHaveCount(2);
  await expect(page.locator("#fixture")).toHaveScreenshot("scatter-groups.png");
});
