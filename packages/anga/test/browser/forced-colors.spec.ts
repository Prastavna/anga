import { expect, test } from "@playwright/test";

/**
 * Forced-colours audit for the state that is carried by colour.
 *
 * The UA flattens author backgrounds to Canvas in forced-colours mode, so a
 * component that distinguishes a selected state with a tint loses it unless it
 * opts back in with a system colour. Each assertion compares against a probe
 * that resolves the real Highlight colour for the engine.
 */

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
});

async function highlightColour(page: import("@playwright/test").Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.cssText =
      "position:absolute;forced-color-adjust:none;background:Highlight;color:HighlightText";
    document.body.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  });
}

async function open(page: import("@playwright/test").Page, slug: string, tag: string) {
  await page.goto(`/docs/#/${slug}`);
  await page.waitForFunction((name) => customElements.get(name) !== undefined, tag, {
    timeout: 15_000,
  });
}

test("switch and checkbox keep their checked state", async ({ page }) => {
  await open(page, "switch", "anga-switch");
  const highlight = await highlightColour(page);

  await page.evaluate(async () => {
    const switches = document.querySelectorAll("anga-switch") as NodeListOf<
      HTMLElement & { checked: boolean; updateComplete: Promise<unknown> }
    >;
    switches[0]!.checked = true;
    await switches[0]!.updateComplete;
  });
  const track = page.locator("anga-switch [part='track']").first();
  await expect(track).toHaveCSS("background-color", highlight);

  await open(page, "checkbox", "anga-checkbox");
  await page.evaluate(async () => {
    const checkbox = document.querySelector("anga-checkbox") as HTMLElement & {
      checked: boolean;
      updateComplete: Promise<unknown>;
    };
    checkbox.checked = true;
    await checkbox.updateComplete;
  });
  await expect(page.locator("anga-checkbox [part='box']").first()).toHaveCSS(
    "background-color",
    highlight,
  );
});

test("tree checkboxes and selected tabs use Highlight", async ({ page }) => {
  await open(page, "tree", "anga-tree");
  const highlight = await highlightColour(page);
  await expect(page.locator("anga-tree [part='checkbox'][data-state='true']").first()).toHaveCSS(
    "background-color",
    highlight,
  );

  await open(page, "tabs", "anga-tabs");
  await expect(page.locator("anga-tab[aria-selected='true']").first()).toHaveCSS(
    "background-color",
    highlight,
  );
});

test("pagination current page and stepper active step use Highlight", async ({ page }) => {
  await open(page, "pagination", "anga-pagination");
  const highlight = await highlightColour(page);
  await expect(page.locator("anga-pagination .current").first()).toHaveCSS(
    "background-color",
    highlight,
  );

  await open(page, "stepper", "anga-stepper");
  await expect(
    page.locator("anga-stepper .step[data-state='active'] [part='indicator']").first(),
  ).toHaveCSS("background-color", highlight);
});

test("calendar selection keeps Highlight and the color swatch keeps its colour", async ({
  page,
}) => {
  await open(page, "calendar", "anga-calendar");
  const highlight = await highlightColour(page);
  await page.evaluate(async () => {
    const calendar = document.querySelector("anga-calendar") as HTMLElement & {
      value: string;
      updateComplete: Promise<unknown>;
    };
    calendar.value = "2026-12-08";
    await calendar.updateComplete;
  });
  const selected = page.locator("anga-calendar .day[aria-selected='true'] button").first();
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveCSS("background-color", highlight);

  await open(page, "color-picker", "anga-color-picker");
  const adjust = await page
    .locator("anga-color-picker [part='swatch'] .swatch-color")
    .first()
    .evaluate((element) => getComputedStyle(element).forcedColorAdjust);
  expect(adjust).toBe("none");
});
