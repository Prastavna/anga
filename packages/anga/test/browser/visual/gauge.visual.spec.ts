import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("gauge with zones and target", async ({ page }) => {
  await openVisualCase(page, "gauge");
  const chart = page.locator("anga-gauge-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="value-arc"]')).toBeVisible();
  await expect(chart.locator('[part="root"]')).toHaveAttribute("role", "meter");
  await expect(page.locator("#fixture")).toHaveScreenshot("gauge.png");
});
