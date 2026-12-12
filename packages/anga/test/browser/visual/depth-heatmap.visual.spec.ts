import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("order-book heatmap", async ({ page }) => {
  await openVisualCase(page, "depth-heatmap");
  const chart = page.locator("anga-depth-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="heatmap-cell"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("BTC-USD");
  await expect(page.locator("#fixture")).toHaveScreenshot("depth-heatmap.png");
});
