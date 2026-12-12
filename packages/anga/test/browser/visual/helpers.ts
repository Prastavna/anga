import { expect, type Page } from "@playwright/test";

/**
 * Open one fixture case and wait for the page's own readiness marker.
 *
 * The marker is set only after every custom element has settled, both layout
 * passes are done and the web fonts are ready. Waiting on it here keeps the
 * screenshot specs free of sleeps and timing-dependent assertions.
 */
export async function openVisualCase(page: Page, name: string): Promise<void> {
  await page.goto(`/visual.html?case=${encodeURIComponent(name)}`);

  const fixture = page.locator("#fixture");
  await expect(fixture).toHaveAttribute("data-visual-case", name);
  await expect(fixture).toHaveAttribute("data-visual-ready", "true", { timeout: 15_000 });
  await expect(page.locator("html")).toHaveAttribute("lang", "en-GB");
}

/** The element under test must be visible before any baseline is compared. */
const TARGET_MARKERS: Record<string, string> = {
  "anga-chart": "chart",
  "anga-pie-chart": "pie-chart",
  "anga-scatter-chart": "scatter-chart",
  "anga-depth-chart": "depth-chart",
};

export async function expectVisualTarget(page: Page, tag: string): Promise<void> {
  const host = page.locator(tag);
  const marker = TARGET_MARKERS[tag];
  await expect(host).toBeVisible();
  if (marker) await expect(host).toHaveAttribute("data-visual-target", marker);
  await expect(host.locator('[part="svg"]')).toBeVisible();
}
