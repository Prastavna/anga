import { expect, test, type Page } from "@playwright/test";

/**
 * The playground is also the theming demo: one attribute swaps a colour
 * palette while the component markup stays exactly the same, and a second
 * attribute switches light and dark.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);
});

async function computedPalette(page: Page) {
  return page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const control = document.querySelector("anga-input")!.shadowRoot!.querySelector(".control")!;
    const track = document.querySelector("anga-switch")!.shadowRoot!.querySelector(".track")!;
    return {
      accent: root.getPropertyValue("--anga-color-accent").trim(),
      gain: root.getPropertyValue("--anga-color-gain").trim(),
      pending: root.getPropertyValue("--anga-color-pending").trim(),
      carbon: root.getPropertyValue("--anga-color-carbon").trim(),
      radius: root.getPropertyValue("--anga-radius-md").trim(),
      controlHeight: root.getPropertyValue("--anga-control-height").trim(),
      borderWidth: root.getPropertyValue("--anga-border-width").trim(),
      controlBorder: getComputedStyle(control).borderTopWidth,
      controlRadius: getComputedStyle(control).borderRadius,
      switchTrack: getComputedStyle(track).borderRadius,
    };
  });
}

async function setMode(page: Page, mode: "light" | "dark") {
  const pressed = await page.locator("#theme").getAttribute("aria-pressed");
  if ((pressed === "true") !== (mode === "dark")) await page.locator("#theme").click();
  await expect(page.locator("#theme")).toHaveAttribute("aria-pressed", String(mode === "dark"));
}

test("compact density tightens control height and space", async ({ page }) => {
  const read = () =>
    page.evaluate(() => {
      const control = document.querySelector("anga-input")!.shadowRoot!.querySelector(".control")!;
      return {
        height: Number.parseFloat(getComputedStyle(control).blockSize),
        space3: getComputedStyle(document.documentElement)
          .getPropertyValue("--anga-space-3")
          .trim(),
      };
    });

  const before = await read();
  await page.evaluate(() => {
    document.documentElement.dataset.angaDensity = "compact";
  });
  const after = await read();

  expect(before.height).toBe(36);
  expect(after.height).toBe(32);
  expect(after.space3).toBe("0.5rem");
});

test("palette switcher re-themes the page and components from tokens", async ({ page }) => {
  const root = page.locator("html");
  const markup = await page
    .locator("anga-input")
    .first()
    .evaluate((el) => el.outerHTML);

  await page.getByRole("radio", { name: "Vibrant" }).check();
  await expect(root).toHaveAttribute("data-anga-palette", "vibrant");
  await expect(page.locator("#palette-note")).toContainText("Vibrant");
  expect(await computedPalette(page)).toEqual({
    accent: "oklch(0.5 0.21 275)",
    gain: "oklch(0.5 0.15 155)",
    pending: "oklch(0.55 0.17 75)",
    carbon: "oklch(0.55 0.22 330)",
    radius: "0rem",
    controlHeight: "2.25rem",
    borderWidth: "1px",
    controlBorder: "1px",
    controlRadius: "0px",
    switchTrack: "0px",
  });

  await page.getByRole("radio", { name: "Neutral" }).check();
  await expect(root).toHaveAttribute("data-anga-palette", "neutral");
  await expect(page.locator("#palette-note")).toContainText("Neutral");
  expect(await computedPalette(page)).toMatchObject({
    accent: "oklch(0.289 0.062 263.9)",
    radius: "0rem",
    controlHeight: "2.25rem",
  });

  // Switching a palette is CSS only: the component markup is untouched.
  expect(
    await page
      .locator("anga-input")
      .first()
      .evaluate((el) => el.outerHTML),
  ).toBe(markup);
});

test("funky palette swaps colour and surface tokens but keeps the geometry", async ({ page }) => {
  const root = page.locator("html");

  await page.getByRole("radio", { name: "Funky" }).check();
  await expect(root).toHaveAttribute("data-anga-palette", "funky");
  await expect(page.locator("#palette-note")).toContainText("Funky");

  const theme = await computedPalette(page);
  const panelShadow = await page.evaluate(() => {
    const panel = document.querySelector("anga-menu")!.shadowRoot!.querySelector(".panel")!;
    return getComputedStyle(panel).boxShadow;
  });

  expect(theme).toMatchObject({
    accent: "oklch(0.68 0.23 350)",
    radius: "0rem",
    controlHeight: "2.25rem",
    borderWidth: "1px",
    controlBorder: "1px",
    controlRadius: "0px",
    switchTrack: "0px",
  });
  expect(panelShadow).not.toBe("none");
  expect(panelShadow).toContain("8px");
});

test("every palette keeps readable contrast in light and dark modes", async ({ page }) => {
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

  for (const palette of ["Neutral", "Vibrant", "Funky"]) {
    await page.getByRole("radio", { name: palette }).check();

    await setMode(page, "light");
    for (const value of Object.values(await ratios())) {
      expect(value, `${palette} light`).toBeGreaterThanOrEqual(4.5);
    }

    await setMode(page, "dark");
    for (const value of Object.values(await ratios())) {
      expect(value, `${palette} dark`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("palette switcher keeps native radio keyboard behaviour", async ({ page }) => {
  await page.getByRole("radio", { name: "Neutral" }).focus();
  await page.keyboard.press("ArrowRight");

  await expect(page.getByRole("radio", { name: "Vibrant" })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-anga-palette", "vibrant");
});

test("palette and theme choices survive a reload", async ({ page }) => {
  const root = page.locator("html");

  await page.getByRole("radio", { name: "Vibrant" }).check();
  await page.locator("#theme").click();
  await expect(root).toHaveAttribute("data-anga-theme", "dark");

  await page.reload();
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);

  await expect(page.getByRole("radio", { name: "Vibrant" })).toBeChecked();
  await expect(root).toHaveAttribute("data-anga-palette", "vibrant");
  await expect(root).toHaveAttribute("data-anga-theme", "dark");
  await expect(page.locator("#theme")).toHaveAttribute("aria-pressed", "true");
});

test("old ocean and violet choices migrate to vibrant", async ({ page }) => {
  const root = page.locator("html");

  for (const legacy of ["ocean", "violet"]) {
    await page.evaluate((value) => localStorage.setItem("anga-demo:palette", value), legacy);
    await page.reload();
    await page.waitForFunction(() => customElements.get("anga-input") !== undefined);

    await expect(page.getByRole("radio", { name: "Vibrant" })).toBeChecked();
    await expect(root).toHaveAttribute("data-anga-palette", "vibrant");
  }
});

test("the theme toggle follows the system until the user chooses", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);

  const root = page.locator("html");
  const button = page.locator("#theme");

  // System preference applies without writing an explicit attribute.
  expect(await root.getAttribute("data-anga-theme")).toBeNull();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".theme-toggle__moon")).toBeVisible();
  await expect(page.locator(".theme-toggle__sun")).toBeHidden();

  // A click records an explicit choice that no longer follows the system.
  await button.click();
  await expect(root).toHaveAttribute("data-anga-theme", "light");
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".theme-toggle__sun")).toBeVisible();

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-anga-theme", "light");
  await expect(button).toHaveAttribute("aria-pressed", "false");
});
