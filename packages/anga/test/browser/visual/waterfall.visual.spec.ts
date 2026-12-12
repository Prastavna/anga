import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("waterfall chart bridge", async ({ page }) => {
  await openVisualCase(page, "waterfall");
  const chart = page.locator("anga-waterfall-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="bar"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("Revenue");
  await expect(page.locator("#fixture")).toHaveScreenshot("waterfall.png");
});
