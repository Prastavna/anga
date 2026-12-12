import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Treemap chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/treemap-chart/element.ts", import.meta.url),
);

interface MountOptions {
  data?: unknown[];
  interactive?: boolean;
  label?: string;
  height?: number;
  depth?: number;
  emptyText?: string;
}

const baseData = [
  {
    id: "sales",
    label: "Sales",
    children: [
      { id: "online", label: "Online", value: 40 },
      { id: "stores", label: "Stores", value: 60 },
    ],
  },
  {
    id: "ops",
    label: "Operations",
    children: [
      { id: "cloud", label: "Cloud", value: 30 },
      { id: "office", label: "Office", value: 10 },
    ],
  },
];

async function mount(page: Page, options: MountOptions = {}): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-treemap-chart") !== undefined);

  await page.evaluate(
    (config) => {
      const element = document.createElement("anga-treemap-chart") as HTMLElement & {
        data: unknown[];
        interactive: boolean;
        label: string;
        height: number;
        depth: number;
        emptyText: string;
      };
      element.id = "treemap";
      element.label = config.label ?? "Spend by team";
      element.data = config.data;
      element.interactive = config.interactive;
      element.height = config.height ?? 320;
      element.depth = config.depth ?? 2;
      if (config.emptyText) element.emptyText = config.emptyText;
      document.body.append(element);
    },
    {
      data: options.data ?? baseData,
      interactive: options.interactive ?? false,
      label: options.label,
      height: options.height,
      depth: options.depth,
      emptyText: options.emptyText,
    },
  );

  await page.waitForFunction(() => {
    const host = document.querySelector("#treemap");
    return Boolean(host?.shadowRoot?.querySelector('[part~="plot"]'));
  });
}

test("renders nested nodes, fitting labels, summary and the data table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#treemap");

  await expect(host.locator('[part~="node"]')).toHaveCount(6);
  await expect(host.locator('[part~="leaf"]')).toHaveCount(4);
  await expect(host.locator('[part~="node"][data-parent="true"]')).toHaveCount(2);

  const visibleLabels = host.locator('[part~="label"]:visible');
  await expect(visibleLabels.filter({ hasText: "Sales" })).toHaveCount(1);
  await expect(visibleLabels.filter({ hasText: "Online" })).toHaveCount(1);
  await expect(visibleLabels.filter({ hasText: "Cloud" })).toHaveCount(1);

  await expect(host.locator('[part~="plot"]')).toHaveAttribute("role", "img");
  await expect(host.locator('[part~="plot"]')).toHaveAttribute("aria-label", "Spend by team");

  await expect(host.locator('[part~="summary"]')).toContainText("4 tiles");
  await expect(host.locator('[part~="summary"]')).toContainText("Total");
  await expect(host.locator('[part~="summary"]')).toContainText("Largest");

  await expect(host.locator('[part~="legend"]')).toBeVisible();
  await expect(host.locator('[part~="legend-item"]')).toHaveCount(2);

  await expect(host.locator('[part~="table"] caption')).toContainText("Spend by team");
  await expect(host.locator('[part~="table"] thead')).toContainText("Node");
  await expect(host.locator('[part~="table"] thead')).toContainText("Share");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(4);
  await expect(host.locator('[part~="table"] tbody')).toContainText("Sales / Online");
});

test("moves between leaves with the keyboard and updates the live region", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#treemap");
  const plot = host.locator('[part~="plot"]');
  const status = host.locator('[part~="status"]');

  await expect(plot).toHaveAttribute("role", "application");
  await expect(plot).toHaveAttribute("tabindex", "0");

  await plot.focus();
  await expect(status).toContainText("Online");

  await page.keyboard.press("ArrowRight");
  await expect(status).toContainText("Stores");

  await page.keyboard.press("End");
  await expect(status).toContainText("Office");

  await page.keyboard.press("Home");
  await expect(status).toContainText("Online");

  await page.keyboard.press("Escape");
  await expect(status).toHaveText("");
});

test("click on a leaf emits node-select with its path and share", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { nodeDetail?: unknown }).nodeDetail = undefined;
    document.querySelector("#treemap")?.addEventListener("node-select", (event) => {
      (window as unknown as { nodeDetail?: unknown }).nodeDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const leaf = page.locator('#treemap [part~="leaf"]').first();
  await leaf.click();

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { nodeDetail?: unknown }).nodeDetail))
    .toMatchObject({
      id: "online",
      label: "Online",
      value: 40,
      depth: 2,
      path: ["Sales", "Online"],
    });

  const detail = await page.evaluate(
    () => (window as unknown as { nodeDetail?: { share?: number } }).nodeDetail,
  );
  expect(detail?.share).toBeCloseTo(40 / 140, 5);
});

test("click on a parent header emits node-select and does not drill down", async ({ page }) => {
  await mount(page, { interactive: true });
  await page.evaluate(() => {
    (window as unknown as { nodeDetail?: unknown }).nodeDetail = undefined;
    document.querySelector("#treemap")?.addEventListener("node-select", (event) => {
      (window as unknown as { nodeDetail?: unknown }).nodeDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
  });

  const host = page.locator("#treemap");
  await expect(host.locator('[part~="node"]')).toHaveCount(6);
  const parent = host.locator('[part~="node"][data-parent="true"]').first();
  const box = await parent.boundingBox();
  if (!box) throw new Error("no parent box");
  await page.mouse.click(box.x + 20, box.y + 8);

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { nodeDetail?: unknown }).nodeDetail))
    .toMatchObject({ id: "sales", label: "Sales", depth: 1, path: ["Sales"] });
  await expect(host.locator('[part~="node"]')).toHaveCount(6);
});

test("keeps the tooltip inside the host", async ({ page }) => {
  await mount(page, { interactive: true });
  const host = page.locator("#treemap");
  await host.locator('[part~="plot"]').focus();
  await page.keyboard.press("End");

  const tooltip = host.locator('[part~="tooltip"]');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("Operations");
  await expect(tooltip).toContainText("Office");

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

test("renders an empty state without nodes or legend", async ({ page }) => {
  await mount(page, { data: [] });
  const host = page.locator("#treemap");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="node"]')).toHaveCount(0);
  await expect(host.locator('[part~="legend"]')).toBeHidden();
  await expect(host.locator('[part~="summary"]')).toContainText("No data");
});

test("has no serious axe violations", async ({ page }) => {
  await mount(page, { interactive: true });
  const results = await new AxeBuilder({ page }).include("#treemap").analyze();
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
  const plot = page.locator('#treemap [part~="plot"]');
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('#treemap [part~="status"]')).not.toBeEmpty();

  expect(errors).toEqual([]);
});
