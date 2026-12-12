import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("radar chart with two series", async ({ page }) => {
  await openVisualCase(page, "radar");
  const chart = page.locator("anga-radar-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="axis-label"]').first()).toContainText("Speed");
  await expect(chart.locator('[part="table"]')).toContainText("Model A");
  await expect(page.locator("#fixture")).toHaveScreenshot("radar.png");
});
