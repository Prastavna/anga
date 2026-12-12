import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("heatmap matrix", async ({ page }) => {
  await openVisualCase(page, "heatmap");
  const chart = page.locator("anga-heatmap-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="cell"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("North");
  await expect(page.locator("#fixture")).toHaveScreenshot("heatmap.png");
});
