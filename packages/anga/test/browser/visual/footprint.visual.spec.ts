import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("footprint chart with bid and ask clusters", async ({ page }) => {
  await openVisualCase(page, "footprint");
  const chart = page.locator("anga-footprint-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="cell"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("BTC-USD");
  await expect(page.locator("#fixture")).toHaveScreenshot("footprint.png");
});
