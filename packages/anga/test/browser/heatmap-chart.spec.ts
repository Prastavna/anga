import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Heatmap browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/heatmap-chart/element.ts", import.meta.url),
);

interface MountOptions {
  rows?: string[];
  columns?: string[];
  values?: (number | null)[][];
  valuesInteractive?: boolean;
  showValues?: boolean;
  label?: string;
}

const baseRows = ["North", "South", "East"];
const baseColumns = ["Q1", "Q2", "Q3"];
const baseValues: (number | null)[][] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, null, 9],
];

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-heatmap-chart") !== undefined);

  await page.evaluate(
    (config) => {
      const element = document.createElement("anga-heatmap-chart") as HTMLElement & {
        rows: string[];
        columns: string[];
        values: (number | null)[][];
        showValues: boolean;
        interactive: boolean;
        label: string;
      };
      element.id = "heatmap";
      element.label = config.label ?? "Test heatmap";
      element.rows = config.rows;
      element.columns = config.columns;
      element.values = config.values;
      element.showValues = config.showValues ?? false;
      if (config.valuesInteractive) element.interactive = true;
      document.body.append(element);
    },
    {
      rows: options.rows ?? baseRows,
      columns: options.columns ?? baseColumns,
      values: options.values ?? baseValues,
      showValues: options.showValues ?? false,
      valuesInteractive: options.valuesInteractive ?? false,
      label: options.label,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#heatmap");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders cells, the summary and the exact data table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#heatmap");

  await expect(host.locator('[part~="cell"]')).toHaveCount(9);
  await expect(host.locator('[part~="plot"]')).toHaveAttribute("role", "img");
  await expect(host.locator('[part~="plot"]')).toHaveAttribute("aria-label", "Test heatmap");
  await expect(host.locator('[part~="summary"]')).toContainText("3 rows by 3 columns");
  await expect(host.locator('[part~="summary"]')).toContainText("Values from 1 to 9");

  await expect(host.locator('[part~="table"] caption')).toContainText("Test heatmap");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(3);
  await expect(host.locator('[part~="table"] thead')).toContainText("Row");
  await expect(host.locator('[part~="table"] thead')).toContainText("Q2");
  await expect(host.locator('[part~="table"] tbody')).toContainText("No data");
  await expect(host.locator('[part~="legend"]')).toBeVisible();
  await expect(host.locator('[part~="legend-swatch"]')).toBeVisible();
  await expect(host.locator('[part~="legend"]')).toContainText("No data");
});

test("moves the active cell with the keyboard and announces it", async ({ page }) => {
  await mount(page, { valuesInteractive: true });
  const host = page.locator("#heatmap");
  const plot = host.locator('[part~="plot"]');
  const status = host.locator('[part~="status"]');

  await expect(plot).toHaveAttribute("role", "application");
  await expect(plot).toHaveAttribute("tabindex", "0");
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("North, Q2");
  await expect(status).toContainText("column 2 of 3");

  await page.keyboard.press("ArrowDown");
  await expect(status).toContainText("South, Q2");

  await page.keyboard.press("Home");
  await expect(status).toContainText("South, Q1");

  await page.keyboard.press("End");
  await expect(status).toContainText("South, Q3");

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("");
});

test("click emits cell-select with the row, column and value", async ({ page }) => {
  await mount(page, { valuesInteractive: true });
  await page.evaluate(() => {
    (window as unknown as { cellDetail?: unknown }).cellDetail = undefined;
    document.querySelector("#heatmap")?.addEventListener("cell-select", (event) => {
      (window as unknown as { cellDetail?: unknown }).cellDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const plot = page.locator('#heatmap [part~="plot"]');
  const box = await plot.boundingBox();
  if (!box) throw new Error("no plot box");
  await page.mouse.click(box.x + box.width * (5 / 6), box.y + box.height * (1 / 6));

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { cellDetail?: unknown }).cellDetail))
    .toMatchObject({
      row: 0,
      column: 2,
      rowLabel: "North",
      columnLabel: "Q3",
      value: 3,
    });
});

test("keeps the tooltip inside the host", async ({ page }) => {
  await mount(page, { valuesInteractive: true });
  const host = page.locator("#heatmap");
  await host.locator('[part~="plot"]').focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");

  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("East, Q3");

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

test("shows values only when the cells are large enough", async ({ page }) => {
  await mount(page, { showValues: true });
  const host = page.locator("#heatmap");
  await expect(host.locator('[part~="cell-value"]')).toHaveCount(8);
  await expect(host.locator('[part~="cell-value"]').first()).toHaveText("1");
});

test("renders a 200 by 200 fallback without value labels or label overflow", async ({ page }) => {
  const rows = Array.from({ length: 200 }, (_, index) => `R${index + 1}`);
  const columns = Array.from({ length: 200 }, (_, index) => `C${index + 1}`);
  const values = rows.map((_, row) => columns.map((__, column) => row + column));
  await mount(page, { rows, columns, values, showValues: true });

  const counts = await page.evaluate(() => {
    const root = document.querySelector("#heatmap")?.shadowRoot;
    return {
      cells: root?.querySelectorAll('[part~="cell"]').length ?? 0,
      values: root?.querySelectorAll('[part~="cell-value"]').length ?? 0,
      columns: root?.querySelectorAll('[part~="column-label"]').length ?? 0,
      rows: root?.querySelectorAll('[part~="row-label"]').length ?? 0,
    };
  });

  expect(counts.cells).toBe(40000);
  expect(counts.values).toBe(0);
  expect(counts.columns).toBeLessThanOrEqual(14);
  expect(counts.rows).toBeLessThanOrEqual(16);

  const overflow = await page.evaluate(() => {
    const host = document.querySelector("#heatmap");
    const root = host?.shadowRoot;
    if (!host || !root) return null;
    const hostBox = host.getBoundingClientRect();
    const labels = [...root.querySelectorAll('[part~="column-label"], [part~="row-label"]')];
    return labels.some((label) => {
      const box = label.getBoundingClientRect();
      return (
        box.left < hostBox.left - 1 ||
        box.top < hostBox.top - 1 ||
        box.right > hostBox.right + 1 ||
        box.bottom > hostBox.bottom + 1
      );
    });
  });
  expect(overflow).toBe(false);
});

test("renders an empty state without cells", async ({ page }) => {
  await mount(page, { rows: [], columns: [], values: [] });
  const host = page.locator("#heatmap");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="cell"]')).toHaveCount(0);
  await expect(host.locator('[part~="summary"]')).toContainText("No data");
  await expect(host.locator('[part~="legend"]')).toBeHidden();
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { valuesInteractive: true });
  const results = await new AxeBuilder({ page }).include("#heatmap").analyze();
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

  await mount(page, { valuesInteractive: true });
  await page.locator('#heatmap [part~="plot"]').focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('#heatmap [part~="status"]')).not.toBeEmpty();

  expect(errors).toEqual([]);
});
