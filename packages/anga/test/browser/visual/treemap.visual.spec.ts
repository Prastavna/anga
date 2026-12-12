import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("treemap with nested revenue", async ({ page }) => {
  await openVisualCase(page, "treemap");
  const chart = page.locator("anga-treemap-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part~="leaf"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("Retail");
  await expect(page.locator("#fixture")).toHaveScreenshot("treemap.png");
});
