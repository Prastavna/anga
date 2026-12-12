import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("financial candlestick chart", async ({ page }) => {
  await openVisualCase(page, "financial");
  const chart = page.locator("anga-financial-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="data-table"]')).toContainText("BTC-USD");
  await expect(page.locator("#fixture")).toHaveScreenshot("financial.png");
});
