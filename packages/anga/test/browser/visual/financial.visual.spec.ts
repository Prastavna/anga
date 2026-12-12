import { expect, test } from "@playwright/test";
import { openVisualCase } from "./helpers.ts";

/**
 * The financial fixture is a shell until the canvas drawing phase is reviewed.
 * This asserts the route exists without creating a canvas baseline that would
 * fail on every legitimate drawing change.
 */
test("financial fixture shell is ready for the drawing phase", async ({ page }) => {
  await openVisualCase(page, "financial");
  const shell = page.locator('[data-financial-shell="pending-drawing-phase"]');
  await expect(shell).toBeVisible();
  await expect(shell).toContainText("Screenshot baseline lands after the drawing phase");
});
