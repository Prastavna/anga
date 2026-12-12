import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("stacked area chart", async ({ page }) => {
  await openVisualCase(page, "chart-stacked-area");
  const chart = page.locator("anga-chart");
  await expect(chart.locator('[part="area"] path').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("Storage");
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-stacked-area.png");
});
