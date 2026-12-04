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

test("funky preset swaps colour, shape, border and shadow tokens", async ({ page }) => {
  const root = page.locator("html");

  await page.getByRole("radio", { name: "Funky" }).check();
  await expect(root).toHaveAttribute("data-anga-style", "funky");
  await expect(page.locator("#design-note")).toContainText("Funky");

  const theme = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const control = document.querySelector("anga-input")!.shadowRoot!.querySelector(".control")!;
    const track = document.querySelector("anga-switch")!.shadowRoot!.querySelector(".track")!;
    const panel = document.querySelector("anga-menu")!.shadowRoot!.querySelector(".panel")!;
    return {
      radius: rootStyle.getPropertyValue("--anga-radius-md").trim(),
      borderWidth: rootStyle.getPropertyValue("--anga-border-width").trim(),
      accent: rootStyle.getPropertyValue("--anga-color-accent").trim(),
      controlBorder: getComputedStyle(control).borderTopWidth,
      controlRadius: getComputedStyle(control).borderRadius,
      switchTrack: getComputedStyle(track).borderRadius,
      panelShadow: getComputedStyle(panel).boxShadow,
    };
  });

  expect(theme).toMatchObject({
    radius: "1.25rem",
    borderWidth: "2px",
    accent: "oklch(0.68 0.23 350)",
    controlBorder: "2px",
    controlRadius: "20px",
    switchTrack: "999px",
  });
  expect(theme.panelShadow).not.toBe("none");
  expect(theme.panelShadow).toContain("8px");
});

test("funky preset keeps readable contrast in light and dark modes", async ({ page }) => {
  const root = page.locator("html");
  await page.getByRole("radio", { name: "Funky" }).check();

  const ratios = () =>
    page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

      const rgb = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const luminance = (color: string) => {
        const [r, g, b] = rgb(color).map((channel) => {
          const value = channel / 255;
          return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a: string, b: string) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (high + 0.05) / (low + 0.05);
      };
      const probe = (background: string, foreground: string) => {
        const el = document.createElement("span");
        el.style.backgroundColor = background;
        el.style.color = foreground;
        document.body.append(el);
        const style = getComputedStyle(el);
        const value = ratio(style.color, style.backgroundColor);
        el.remove();
        return value;
      };

      const body = getComputedStyle(document.body);
      return {
        text: ratio(body.color, body.backgroundColor),
        muted: probe("var(--anga-color-bg)", "var(--anga-color-fg-muted)"),
        accent: probe("var(--anga-color-accent)", "var(--anga-color-accent-fg)"),
        danger: probe("var(--anga-color-danger)", "var(--anga-color-danger-fg)"),
        pending: probe("var(--anga-color-bg)", "var(--anga-color-pending)"),
      };
    });

  for (const value of Object.values(await ratios())) {
    expect(value).toBeGreaterThanOrEqual(4.5);
  }

  await page.locator("#theme").click();
  await expect(root).toHaveAttribute("data-anga-theme", "dark");

  for (const value of Object.values(await ratios())) {
    expect(value).toBeGreaterThanOrEqual(4.5);
  }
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
