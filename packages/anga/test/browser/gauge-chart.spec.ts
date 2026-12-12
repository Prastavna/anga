import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Gauge browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(new URL("../../src/web/gauge-chart/element.ts", import.meta.url));

interface ZoneOption {
  from: number;
  to: number;
  tone?: string;
  color?: string;
  label?: string;
}

interface MountOptions {
  value?: number;
  min?: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  target?: number | null;
  zones?: ZoneOption[];
  format?: string;
  loading?: boolean;
  empty?: boolean;
  rtl?: boolean;
}

/**
 * Import the source module through Vite.
 *
 * A dev-server reload, for example after an unrelated file change, can destroy
 * the evaluate context. A short retry keeps the suite stable on a shared
 * server.
 */
async function loadElement(page: Page): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.evaluate(async (path) => {
        await import(/* @vite-ignore */ `/@fs${path}`);
      }, elementPath);
      return;
    } catch {
      await page.waitForLoadState("domcontentloaded");
      await page.waitForTimeout(150);
    }
  }
  throw new Error("Could not load the gauge element.");
}

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await loadElement(page);
  await page.waitForFunction(() => customElements.get("anga-gauge-chart") !== undefined);

  await page.evaluate(
    (config) => {
      document.documentElement.dir = config.rtl ? "rtl" : "ltr";
      const element = document.createElement("anga-gauge-chart") as HTMLElement & {
        value: number;
        min: number;
        max: number;
        label: string;
        valueLabel: string;
        target: number | null;
        zones: ZoneOption[];
        format: string;
        loading: boolean;
      };
      element.id = "gauge";
      element.value = config.empty ? Number.NaN : (config.value ?? 72);
      element.min = config.min ?? 0;
      element.max = config.max ?? 100;
      element.label = config.label ?? "Test gauge";
      element.valueLabel = config.valueLabel ?? "";
      element.target = config.target ?? null;
      element.zones = config.zones ?? [];
      element.format = config.format ?? "number";
      element.loading = config.loading ?? false;
      document.body.append(element);
    },
    {
      value: options.value ?? 72,
      min: options.min ?? 0,
      max: options.max ?? 100,
      label: options.label ?? "Test gauge",
      valueLabel: options.valueLabel ?? "",
      target: options.target ?? null,
      zones: options.zones ?? [],
      format: options.format ?? "number",
      loading: options.loading ?? false,
      empty: options.empty ?? false,
      rtl: options.rtl ?? false,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#gauge");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders the meter attributes, zones, target and arc paths", async ({ page }) => {
  await mount(page, {
    value: 72,
    target: 80,
    valueLabel: "vs plan",
    zones: [
      { from: 0, to: 50, tone: "gain", label: "On track" },
      { from: 50, to: 100, tone: "danger", label: "At risk" },
    ],
  });
  const host = page.locator("#gauge");
  const root = host.locator('[part~="root"]');

  await expect(root).toHaveAttribute("role", "meter");
  await expect(root).toHaveAttribute("aria-valuenow", "72");
  await expect(root).toHaveAttribute("aria-valuemin", "0");
  await expect(root).toHaveAttribute("aria-valuemax", "100");
  await expect(root).toHaveAttribute("aria-label", "Test gauge");
  await expect(root).toHaveAttribute("aria-valuetext", /72 of 100, 72 percent/);

  await expect(host.locator('[part~="track"]')).toHaveAttribute("d", /^M/);
  await expect(host.locator('[part~="value-arc"]')).toHaveAttribute("d", /^M/);
  await expect(host.locator('[part~="zone"]')).toHaveCount(2);
  await expect(host.locator('[part~="target"]')).toHaveCount(1);
  await expect(host.locator('[part~="tick"]')).toHaveCount(5);
  await expect(host.locator('[part~="value-text"]')).toHaveText("72");
  await expect(host.locator('[part~="caption"]')).toHaveText("Test gauge");
  await expect(host.locator('[part~="summary"]')).toContainText("72 percent");
  await expect(host.locator('[part~="summary"]')).toContainText("target 80");
  await expect(host.locator("p.visually-hidden")).toContainText("Zones:");
});

test("updates the value and the meter attributes", async ({ page }) => {
  await mount(page);
  const host = page.locator("#gauge");
  const root = host.locator('[part~="root"]');

  await expect(root).toHaveAttribute("aria-valuenow", "72");

  await page.evaluate(() => {
    const element = document.querySelector("#gauge") as HTMLElement & { value: number };
    element.value = 30;
  });

  await expect(root).toHaveAttribute("aria-valuenow", "30");
  await expect(root).toHaveAttribute("aria-valuetext", /30 of 100, 30 percent/);
  await expect(host.locator('[part~="value-text"]')).toHaveText("30");
  await expect(host.locator('[part~="value-arc"]')).toHaveAttribute("d", /^M/);
});

test("renders an empty state without marks", async ({ page }) => {
  await mount(page, { empty: true });
  const host = page.locator("#gauge");
  const root = host.locator('[part~="root"]');

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(root).toHaveAttribute("aria-valuetext", "No data");
  await expect(root).toHaveAttribute("aria-valuenow", "0");
  await expect(host.locator('[part~="arc"]')).toBeHidden();
  await expect(host.locator('[part~="value-text"]')).toBeHidden();
  await expect(host.locator('[part~="summary"]')).toHaveText("No data");
});

test("renders a loading state and sets aria-busy", async ({ page }) => {
  await mount(page, { loading: true });
  const host = page.locator("#gauge");
  const root = host.locator('[part~="root"]');

  await expect(root).toHaveAttribute("aria-busy", "true");
  await expect(host.locator('[part~="loading"]')).toBeVisible();
  await expect(host.locator('[part~="loading"]')).toHaveText("Loading");
  await expect(host.locator('[part~="arc"]')).toBeHidden();
});

test("mirrors the marks but not the text in a right-to-left subtree", async ({ page }) => {
  await mount(page, { rtl: true });
  const host = page.locator("#gauge");

  await expect(host.locator('[part~="arc"]')).toHaveAttribute("transform", /scale\(-1 1\)/);
  await expect(host.locator('[part~="value-text"]')).toHaveText("72");

  const insideMirroredGroup = await page.evaluate(() => {
    const text = document
      .querySelector("#gauge")
      ?.shadowRoot?.querySelector('[part~="value-text"]');
    return text?.closest('[part~="arc"]') !== null;
  });
  expect(insideMirroredGroup).toBe(false);
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, {
    zones: [{ from: 0, to: 60, tone: "gain" }],
    target: 80,
  });
  const results = await new AxeBuilder({ page }).include("#gauge").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("mounts and updates without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await mount(page, { target: 90, zones: [{ from: 0, to: 100 }] });
  await page.evaluate(() => {
    const element = document.querySelector("#gauge") as HTMLElement & { value: number };
    element.value = 45;
  });
  await expect(page.locator('#gauge [part~="value-text"]')).toHaveText("45");

  expect(errors).toEqual([]);
});
