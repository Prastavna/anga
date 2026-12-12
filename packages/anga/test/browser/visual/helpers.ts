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

/**
 * Chart text must stay inside the host box. The screenshot target adds page
 * padding, so a label that overflows the host would still look fine in the
 * image while being clipped by any real card with `overflow: hidden`.
 */
export async function expectTextInsideTarget(page: Page, tag: string): Promise<void> {
  const overflow = await page.evaluate((selector) => {
    const host = document.querySelector(selector);
    const root = host?.shadowRoot;
    if (!host || !root) return [];
    const bounds = host.getBoundingClientRect();
    return Array.from(root.querySelectorAll<HTMLElement>(".y-axis-label, .axis-label"))
      .map((label) => ({ text: label.textContent ?? "", box: label.getBoundingClientRect() }))
      .filter(({ box }) => box.left < bounds.left - 1 || box.right > bounds.right + 1)
      .map(
        ({ text, box }) =>
          `"${text}" at ${box.left.toFixed(1)}..${box.right.toFixed(1)} ` +
          `outside host ${bounds.left.toFixed(1)}..${bounds.right.toFixed(1)}`,
      );
  }, tag);
  expect(overflow, "labels must stay inside the host box").toEqual([]);
}

export async function expectVisualTarget(page: Page, tag: string): Promise<void> {
  const host = page.locator(tag);
  const marker = TARGET_MARKERS[tag];
  await expect(host).toBeVisible();
  if (marker) await expect(host).toHaveAttribute("data-visual-target", marker);
  await expect(host.locator('[part="svg"]')).toBeVisible();
  await expectTextInsideTarget(page, tag);
}
