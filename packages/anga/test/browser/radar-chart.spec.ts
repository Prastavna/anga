import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Radar chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(new URL("../../src/web/radar-chart/element.ts", import.meta.url));

interface MountOptions {
  axes?: string[];
  series?: unknown[];
  interactive?: boolean;
  label?: string;
}

const baseAxes = ["Speed", "Quality", "Cost", "Reach", "Support", "Focus"];
const baseSeries = [
  { id: "current", name: "Current", data: [80, 70, 60, 90, 75, 85] },
  { id: "target", name: "Target", data: [90, 85, 75, 95, 85, 90], dashed: true },
];

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-radar-chart") !== undefined);

  await page.evaluate(
    (config) => {
      const element = document.createElement("anga-radar-chart") as HTMLElement & {
        axes: string[];
        series: unknown[];
        interactive: boolean;
        label: string;
      };
      element.id = "radar";
      element.label = config.label ?? "Test radar";
      element.axes = config.axes;
      element.series = config.series;
      element.interactive = config.interactive;
      document.body.append(element);
    },
    {
      axes: options.axes ?? baseAxes,
      series: options.series ?? baseSeries,
      interactive: options.interactive ?? false,
      label: options.label,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#radar");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders axes, rings, polygons and the exact data table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#radar");

  await expect(host.locator('[part~="axis-label"]')).toHaveCount(6);
  await expect(host.locator('[part~="axis-label"]').first()).toHaveText("Speed");
  await expect(host.locator('[part~="series"]')).toHaveCount(2);
  await expect(host.locator('[part~="series-line"]')).toHaveCount(2);
  await expect(host.locator('[part~="series-point"]')).toHaveCount(12);
  await expect(host.locator('[part~="ring"]')).toHaveCount(4);
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("role", "img");
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("aria-label", "Test radar");

  await expect(host.locator('[part~="summary"]')).toContainText("6 axes");
  await expect(host.locator('[part~="summary"]')).toContainText("2 series");
  await expect(host.locator('[part~="summary"]')).toContainText("Values from 0");

  await expect(host.locator('[part~="table"] caption')).toContainText("Test radar");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(6);
  await expect(host.locator('[part~="table"] thead')).toContainText("Axis");
  await expect(host.locator('[part~="table"] thead')).toContainText("Target");
});

test("moves the active axis and series with the keyboard and announces it", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#radar");
  const plot = host.locator('[part~="plot"]');
  const status = host.locator('[part~="status"]');

  await expect(plot).toHaveAttribute("role", "application");
  await expect(plot).toHaveAttribute("tabindex", "0");
  await plot.focus();
  await expect(status).toContainText("Speed");

  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("Quality");

  await page.keyboard.press("ArrowDown");
  await expect(status).toContainText("Target");

  await page.keyboard.press("Home");
  await expect(status).toContainText("Speed");

  await page.keyboard.press("End");
  await expect(status).toContainText("Focus");

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("");
});

test("legend toggle emits series-toggle and hides the polygon", async ({ page }) => {
  await mount(page);
  await page.evaluate(() => {
    (window as unknown as { seriesDetail?: unknown }).seriesDetail = undefined;
    document.querySelector("#radar")?.addEventListener("series-toggle", (event) => {
      (window as unknown as { seriesDetail?: unknown }).seriesDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const host = page.locator("#radar");
  const item = host.locator('[part~="legend-item"]').first();
  await expect(item).toHaveAttribute("aria-pressed", "true");
  await item.click();
  await expect(item).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { seriesDetail?: unknown }).seriesDetail))
    .toMatchObject({ id: "current", name: "Current", hidden: true });
  await expect(host.locator('[part~="series"]')).toHaveCount(1);
});

test("click on an axis emits point-select with every series value", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { pointDetail?: unknown }).pointDetail = undefined;
    document.querySelector("#radar")?.addEventListener("point-select", (event) => {
      (window as unknown as { pointDetail?: unknown }).pointDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#radar [part~="plot"]');
  const box = await plot.boundingBox();
  if (!box) throw new Error("no plot box");

  const viewWidth = 640;
  const viewHeight = 280;
  const scale = Math.min(box.width / viewWidth, box.height / viewHeight);
  const offsetX = (box.width - viewWidth * scale) / 2;
  const offsetY = (box.height - viewHeight * scale) / 2;
  await page.mouse.click(box.x + offsetX + 320 * scale, box.y + offsetY + 40 * scale);

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { pointDetail?: unknown }).pointDetail))
    .toMatchObject({ axis: "Speed", axisIndex: 0 });

  const detail = await page.evaluate(
    () =>
      (window as unknown as { pointDetail?: { series?: unknown[]; point?: unknown } }).pointDetail,
  );
  expect(detail?.series).toHaveLength(2);
  expect(detail?.point).toEqual({ x: expect.any(Number), y: expect.any(Number) });
});

test("keeps the tooltip inside the host", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#radar");
  await host.locator('[part~="plot"]').focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");

  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Focus");
  await expect(tooltip).toContainText("Target");

  const hostBox = await host.boundingBox();
  const tooltipBox = await tooltip.boundingBox();
  expect(hostBox).not.toBeNull();
  expect(tooltipBox).not.toBeNull();
  if (!hostBox || !tooltipBox) return;
  expect(tooltipBox.x).toBeGreaterThanOrEqual(hostBox.x - 1);
  expect(tooltipBox.y).toBeGreaterThanOrEqual(hostBox.y - 1);
  expect(tooltipBox.x + tooltipBox.width).toBeLessThanOrEqual(hostBox.x + hostBox.width + 1);
  expect(tooltipBox.y + tooltipBox.height).toBeLessThanOrEqual(hostBox.y + hostBox.height + 1);
});

test("renders an empty state without axes or series marks", async ({ page }) => {
  await mount(page, { axes: ["A", "B"], series: [] });
  const host = page.locator("#radar");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="series"]')).toHaveCount(0);
  await expect(host.locator('[part~="axis-label"]')).toHaveCount(0);
  await expect(host.locator('[part~="summary"]')).toContainText("No data");
  await expect(host.locator('[part~="legend"]')).toBeHidden();
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { interactive: true });
  const results = await new AxeBuilder({ page }).include("#radar").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("mounts and interacts without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await mount(page, { interactive: true });
  const plot = page.locator('#radar [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('#radar [part~="status"]')).not.toBeEmpty();

  expect(errors).toEqual([]);
});
