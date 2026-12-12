import { expect, test } from "@playwright/test";
import { expectVisualTarget, openVisualCase } from "./helpers.ts";

test("pie chart", async ({ page }) => {
  await openVisualCase(page, "pie");
  await expectVisualTarget(page, "anga-pie-chart");
  await expect(page.locator('anga-pie-chart [part="slice"]')).toHaveCount(4);
  await expect(page.locator('anga-pie-chart [part="legend-item"]')).toHaveCount(4);
  await expect(page.locator("#fixture")).toHaveScreenshot("pie.png");
});

test("donut chart", async ({ page }) => {
  await openVisualCase(page, "donut");
  await expectVisualTarget(page, "anga-pie-chart");
  await expect(page.locator('anga-pie-chart [part="center-label"]')).toHaveText("Portfolio");
  await expect(page.locator("#fixture")).toHaveScreenshot("donut.png");
});
