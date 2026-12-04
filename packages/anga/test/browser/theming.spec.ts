import { expect, test, type Page } from "@playwright/test";

/**
 * The playground is also the theming demo: one attribute swaps a token preset
 * while the component markup stays exactly the same.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);
});

async function computedTheme(page: Page) {
  return page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const control = document.querySelector("anga-input")!.shadowRoot!.querySelector(".control")!;
    const track = document.querySelector("anga-switch")!.shadowRoot!.querySelector(".track")!;
    return {
      radius: root.getPropertyValue("--anga-radius-md").trim(),
      controlHeight: root.getPropertyValue("--anga-control-height").trim(),
      control: getComputedStyle(control).borderRadius,
      switchTrack: getComputedStyle(track).borderRadius,
    };
  });
}

test("design-system switcher re-themes the page and components from tokens", async ({ page }) => {
  const root = page.locator("html");
  const markup = await page
    .locator("anga-input")
    .first()
    .evaluate((el) => el.outerHTML);

  await page.getByRole("radio", { name: "Soft" }).check();
  await expect(root).toHaveAttribute("data-anga-style", "soft");
  await expect(page.locator("#design-note")).toContainText("Soft");
  expect(await computedTheme(page)).toEqual({
    radius: "0.75rem",
    controlHeight: "2.5rem",
    control: "12px",
    switchTrack: "999px",
  });

  await page.getByRole("radio", { name: "Compact" }).check();
  await expect(root).toHaveAttribute("data-anga-style", "compact");
  await expect(page.locator("#design-note")).toContainText("Compact");
  expect(await computedTheme(page)).toEqual({
    radius: "0.25rem",
    controlHeight: "2rem",
    control: "4px",
    switchTrack: "4px",
  });

  // Switching a design system is CSS only: the component markup is untouched.
  expect(
    await page
      .locator("anga-input")
      .first()
      .evaluate((el) => el.outerHTML),
  ).toBe(markup);
});

test("design-system switcher keeps native radio keyboard behaviour", async ({ page }) => {
  await page.getByRole("radio", { name: "Morning" }).focus();
  await page.keyboard.press("ArrowRight");

  await expect(page.getByRole("radio", { name: "Soft" })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-anga-style", "soft");
});

test("design-system and day/night choices survive a reload", async ({ page }) => {
  const root = page.locator("html");

  await page.getByRole("radio", { name: "Soft" }).check();
  await page.locator("#theme").click();
  await expect(root).toHaveAttribute("data-anga-theme", "dark");

  await page.reload();
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);

  await expect(page.getByRole("radio", { name: "Soft" })).toBeChecked();
  await expect(root).toHaveAttribute("data-anga-style", "soft");
  await expect(root).toHaveAttribute("data-anga-theme", "dark");
  await expect(page.locator("#theme")).toHaveAttribute("aria-pressed", "true");
});
