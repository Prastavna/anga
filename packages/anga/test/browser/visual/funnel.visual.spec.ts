import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

test("funnel chart stages", async ({ page }) => {
  await openVisualCase(page, "funnel");
  const chart = page.locator("anga-funnel-chart");
  await expect(chart).toBeVisible();
  await expect(chart.locator('[part="bar"]').first()).toBeVisible();
  await expect(chart.locator('[part="table"]')).toContainText("Visitors");
  await expect(page.locator("#fixture")).toHaveScreenshot("funnel.png");
});
