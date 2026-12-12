import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("chart with a right value axis", async ({ page }) => {
  await openVisualCase(page, "chart-right-axis");
  const chart = page.locator("anga-chart");
  await expect(chart.locator('[part="right-axis"]')).toBeVisible();
  await expect(chart.locator('[part="right-axis"]')).toContainText(/0[.,]\d/);
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-right-axis.png");
});
