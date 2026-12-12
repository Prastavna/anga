import { expect, test } from "@playwright/test";
import { expectVisualTarget, openVisualCase } from "./helpers.ts";

/**
 * Screenshot coverage for `anga-chart`.
 *
 * Each case captures `#fixture` at the size declared in the fixture. Light,
 * dark, RTL and narrow are separate names on purpose: a regression in one mode
 * should fail one file, not the whole family.
 */

test("line chart", async ({ page }) => {
  await openVisualCase(page, "chart-line");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part="root"]')).toHaveAttribute("data-state", "ready");
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-line.png");
});

test("area chart", async ({ page }) => {
  await openVisualCase(page, "chart-area");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part="area"] path')).toHaveCount(2);
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-area.png");
});

test("grouped bar chart", async ({ page }) => {
  await openVisualCase(page, "chart-bar");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part="bars"] path')).toHaveCount(8);
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-bar.png");
});

test("stacked bar chart", async ({ page }) => {
  await openVisualCase(page, "chart-stacked-bar");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part="bars"] path')).toHaveCount(12);
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-stacked-bar.png");
});

test("sparkline", async ({ page }) => {
  await openVisualCase(page, "chart-sparkline");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part~="legend"]')).toBeHidden();
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-sparkline.png");
});

test("dark theme line chart", async ({ page }) => {
  await openVisualCase(page, "chart-dark");
  await expect(page.locator("#fixture")).toHaveAttribute("data-visual-theme", "dark");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-dark.png");
});

test("right-to-left line chart", async ({ page }) => {
  await openVisualCase(page, "chart-rtl");
  await expect(page.locator("#fixture")).toHaveAttribute("data-visual-dir", "rtl");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator('anga-chart [part="root"]')).toHaveAttribute("dir", "rtl");
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-rtl.png");
});

test("narrow line chart", async ({ page }) => {
  await openVisualCase(page, "chart-narrow");
  await expectVisualTarget(page, "anga-chart");
  await expect(page.locator("#fixture")).toHaveScreenshot("chart-narrow.png");
});
