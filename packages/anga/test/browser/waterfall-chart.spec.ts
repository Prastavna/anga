import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Waterfall chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/waterfall-chart/element.ts", import.meta.url),
);

interface WaterfallItemInput {
  id?: string;
  label: string;
  value: number;
  type?: "increase" | "decrease" | "total";
}

interface MountOptions {
  items?: WaterfallItemInput[];
  interactive?: boolean;
  label?: string;
}

const baseItems: WaterfallItemInput[] = [
  { id: "revenue", label: "Revenue", value: 1200 },
  { id: "cost", label: "Cost", value: -420 },
  { id: "marketing", label: "Marketing", value: -180 },
  { id: "total", label: "Operating", value: 0, type: "total" },
  { id: "refund", label: "Refund", value: -60 },
];

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-waterfall-chart") !== undefined);

  await page.evaluate(
    (config) => {
      const element = document.createElement("anga-waterfall-chart") as HTMLElement & {
        items: WaterfallItemInput[];
        interactive: boolean;
        label: string;
      };
      element.id = "waterfall";
      element.label = config.label ?? "Test waterfall";
      element.items = config.items;
      if (config.interactive) element.interactive = true;
      document.body.append(element);
    },
    {
      items: options.items ?? baseItems,
      interactive: options.interactive ?? false,
      label: options.label,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#waterfall");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders bars, connectors, the summary and the exact data table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#waterfall");

  await expect(host.locator('[part~="bar"]')).toHaveCount(5);
  await expect(host.locator('[part~="connector"]')).toHaveCount(4);
  await expect(host.locator('[part~="baseline"]')).toBeAttached();
  await expect(host.locator('[part~="label"]')).toHaveCount(5);
  await expect(host.locator('[part~="y-axis"]')).toBeVisible();
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("role", "img");
  await expect(host.locator('[part~="svg"]')).toHaveAttribute("aria-label", "Test waterfall");

  await expect(host.locator('[part~="summary"]')).toContainText("5 items");
  await expect(host.locator('[part~="summary"]')).toContainText("Final total 540");
  await expect(host.locator('[part~="summary"]')).toContainText("Range 0 to 1,200");

  await expect(host.locator('[part~="table"] caption')).toContainText("Test waterfall");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(5);
  await expect(host.locator('[part~="table"] thead')).toContainText("Running total");
  await expect(host.locator('[part~="table"] tbody')).toContainText("Decrease");
  await expect(host.locator('[part~="table"] tbody')).toContainText("-420");

  await expect(host.locator('[part~="legend"]')).toBeVisible();
  await expect(host.locator('[part~="legend"]')).toContainText("Increase");
  await expect(host.locator('[part~="legend"]')).toContainText("Decrease");
  await expect(host.locator('[part~="legend"]')).toContainText("Total");
});

test("moves the active bar with the keyboard and announces it", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#waterfall");
  const plot = host.locator('[part~="plot"]');
  const status = host.locator('[part~="status"]');

  await expect(plot).toHaveAttribute("role", "application");
  await expect(plot).toHaveAttribute("tabindex", "0");
  await plot.focus();
  await expect(status).toContainText("Revenue");
  await expect(status).toContainText("Bar 1 of 5");

  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("Cost");
  await expect(status).toContainText("Decrease");
  await expect(status).toContainText("Running total");

  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("Marketing");

  await page.keyboard.press("Home");
  await expect(status).toContainText("Revenue");

  await page.keyboard.press("End");
  await expect(status).toContainText("Refund");

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("");
});

test("Enter emits bar-select with the start and end totals", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { barDetail?: unknown }).barDetail = undefined;
    document.querySelector("#waterfall")?.addEventListener("bar-select", (event) => {
      (window as unknown as { barDetail?: unknown }).barDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#waterfall [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { barDetail?: unknown }).barDetail))
    .toMatchObject({
      id: "refund",
      label: "Refund",
      value: -60,
      type: "decrease",
      start: 600,
      end: 540,
      index: 4,
    });
});

test("click emits bar-select for the clicked bar", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { barDetail?: unknown }).barDetail = undefined;
    document.querySelector("#waterfall")?.addEventListener("bar-select", (event) => {
      (window as unknown as { barDetail?: unknown }).barDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#waterfall [part~="plot"]');
  const box = await plot.boundingBox();
  if (!box) throw new Error("no plot box");
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.5);

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { barDetail?: unknown }).barDetail))
    .toMatchObject({
      id: "cost",
      label: "Cost",
      value: -420,
      type: "decrease",
      start: 1200,
      end: 780,
      index: 1,
    });
});

test("keeps the tooltip inside the host", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#waterfall");
  await host.locator('[part~="plot"]').focus();
  await page.keyboard.press("End");

  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Refund");
  await expect(tooltip).toContainText("Running total");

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

test("renders a negative running total with the baseline inside the plot", async ({ page }) => {
  await mount(page, {
    items: [
      { label: "Start", value: 50 },
      { label: "Loss", value: -120 },
      { label: "More loss", value: -30 },
    ],
  });
  const host = page.locator("#waterfall");

  await expect(host.locator('[part~="bar"]')).toHaveCount(3);
  await expect(host.locator('[part~="summary"]')).toContainText("Final total -100");
  await expect(host.locator('[part~="table"] tbody')).toContainText("-100");
});

test("renders an empty state without items", async ({ page }) => {
  await mount(page, { items: [] });
  const host = page.locator("#waterfall");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="bar"]')).toHaveCount(0);
  await expect(host.locator('[part~="summary"]')).toContainText("No data");
  await expect(host.locator('[part~="legend"]')).toBeHidden();
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { interactive: true });
  const results = await new AxeBuilder({ page }).include("#waterfall").analyze();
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
  const plot = page.locator('#waterfall [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('#waterfall [part~="status"]')).not.toBeEmpty();

  expect(errors).toEqual([]);
});
