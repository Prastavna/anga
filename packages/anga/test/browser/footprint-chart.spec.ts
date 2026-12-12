import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Footprint chart browser suite.
 *
 * The playground does not register the element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/footprint-chart/element.ts", import.meta.url),
);

const startTime = Date.UTC(2026, 0, 5, 9, 30) / 1000;

interface MountOptions {
  bars?: unknown[];
  interactive?: boolean;
  expectCells?: boolean;
}

function makeBars(count: number, levels = 5): unknown[] {
  return Array.from({ length: count }, (_, bar) => ({
    time: startTime + bar * 60,
    levels: Array.from({ length: levels }, (_, level) => ({
      price: 100 + (levels - 1 - level) * 0.25,
      bid: 1 + ((bar + level) % 5) * 0.5,
      ask: 1 + ((bar * 2 + level) % 4) * 0.5,
    })),
  }));
}

async function openElement(page: Page): Promise<void> {
  // Vite can reload the page once after it optimises a new dependency. Retry
  // that first navigation so a cold dev server does not fail the suite.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.goto("/blank.html", { waitUntil: "domcontentloaded" });
      await page.evaluate(async (path) => {
        await import(/* @vite-ignore */ `/@fs${path}`);
      }, elementPath);
      await page.waitForFunction(() => customElements.get("anga-footprint-chart") !== undefined);
      return;
    } catch (error) {
      if (attempt === 2) throw error;
      await page.waitForTimeout(300);
    }
  }
}

async function mount(page: Page, options: MountOptions = {}): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await openElement(page);

  await page.evaluate(
    ({ data, interactive }) => {
      const element = document.createElement("anga-footprint-chart") as HTMLElement & {
        bars: unknown;
        interactive: boolean;
        label: string;
        height: number;
        locale: string;
        maxBars: number;
      };
      element.id = "footprint";
      element.label = "BTC-USD footprint";
      element.height = 300;
      element.locale = "en-US";
      element.maxBars = 120;
      element.interactive = interactive;
      element.bars = data;
      document.body.append(element);
    },
    { data: options.bars ?? makeBars(8), interactive: options.interactive ?? true },
  );

  await page.waitForFunction((expectCells) => {
    const element = document.querySelector("#footprint");
    if (!element?.shadowRoot) return false;
    return expectCells
      ? Boolean(element.shadowRoot.querySelector('[part~="cell"]'))
      : Boolean(element.shadowRoot.querySelector('[part~="empty"]'));
  }, options.expectCells ?? true);

  return errors;
}

test("renders cells, a legend, a summary and the hidden table", async ({ page }) => {
  const errors = await mount(page);
  const host = page.locator("#footprint");

  await expect(host.locator('[part~="cell"]')).toHaveCount(40);
  await expect(host.locator('[part~="bar"]')).toHaveCount(8);
  await expect(host.locator('[part~="legend"]')).toContainText("Bid");
  await expect(host.locator('[part~="legend"]')).toContainText("Ask");
  await expect(host.locator('[part~="legend"]')).toContainText("Point of control");
  await expect(host.locator('[part~="summary"]')).toContainText("POC");
  await expect(host.locator('[part~="table"] tbody tr')).toHaveCount(40);
  await expect(host.locator('[part~="table"] caption')).toContainText("Showing 40 price levels");
  await expect(host.locator('[part~="empty"]')).toBeHidden();

  expect(errors).toEqual([]);
});

test("moves the keyboard focus between cells and announces them", async ({ page }) => {
  const errors = await mount(page);
  const host = page.locator("#footprint");
  const layer = host.locator('[role="application"]').first();
  const status = host.locator('[part~="status"]');

  await layer.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await status.textContent())?.trim()).toContain("Bar 2 of 8");
  await expect.poll(async () => (await status.textContent())?.trim()).toContain("Price");

  await page.keyboard.press("ArrowDown");
  await expect.poll(async () => (await status.textContent())?.trim()).toContain("Level 2 of 5");

  await page.keyboard.press("End");
  await expect.poll(async () => (await status.textContent())?.trim()).toContain("Bar 8 of 8");

  await page.keyboard.press("Home");
  await expect.poll(async () => (await status.textContent())?.trim()).toContain("Bar 1 of 8");

  await page.keyboard.press("Escape");
  await expect.poll(async () => (await status.textContent())?.trim()).toBe("");

  expect(errors).toEqual([]);
});

test("emits cell-select with the cell values", async ({ page }) => {
  const errors = await mount(page);
  await page.evaluate(() => {
    const events: unknown[] = [];
    (window as unknown as { footprintEvents: unknown[] }).footprintEvents = events;
    document.querySelector("#footprint")!.addEventListener("cell-select", (event) => {
      events.push((event as CustomEvent<unknown>).detail);
    });
  });

  const plot = page.locator('#footprint [part~="plot"]').first();
  const box = await plot.boundingBox();
  if (!box) throw new Error("no plot box");
  await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.45);

  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { footprintEvents: unknown[] }).footprintEvents.length,
      ),
    )
    .toBeGreaterThan(0);

  const detail = await page.evaluate(
    () =>
      (window as unknown as { footprintEvents: Array<Record<string, unknown>> }).footprintEvents[0],
  );
  expect(detail).toMatchObject({
    price: expect.any(Number),
    bid: expect.any(Number),
    ask: expect.any(Number),
    total: expect.any(Number),
    delta: expect.any(Number),
    poc: expect.any(Boolean),
    time: expect.any(Number),
  });
  expect(Number(detail.total)).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});

test("paints a streamed bar before the summary refresh", async ({ page }) => {
  const errors = await mount(page);
  const host = page.locator("#footprint");
  const before = await page.evaluate(
    async (nextTime) => {
      const element = document.querySelector("#footprint") as HTMLElement & {
        appendBar: (bar: unknown) => void;
        updateComplete: Promise<unknown>;
        shadowRoot: ShadowRoot;
      };
      element.appendBar({
        time: nextTime,
        levels: [
          { price: 100, bid: 2, ask: 3 },
          { price: 100.25, bid: 1, ask: 2 },
        ],
      });
      await element.updateComplete;
      return {
        cells: element.shadowRoot.querySelectorAll('[part~="cell"]').length,
        summary: element.shadowRoot.querySelector('[part~="summary"]')?.textContent ?? "",
      };
    },
    startTime + 8 * 60,
  );

  expect(before.cells).toBe(42);
  expect(before.summary).toContain("8 bars");

  await expect
    .poll(async () => (await host.locator('[part~="summary"]').textContent()) ?? "")
    .toContain("9 bars");

  expect(errors).toEqual([]);
});

test("shows the empty state and no cells", async ({ page }) => {
  const errors = await mount(page, { bars: [], expectCells: false });
  const host = page.locator("#footprint");

  await expect(host.locator('[part~="empty"]')).toBeVisible();
  await expect(host.locator('[part~="empty"]')).toHaveText("No data");
  await expect(host.locator('[part~="cell"]')).toHaveCount(0);
  await expect(host.locator('[part~="summary"]')).toBeHidden();

  expect(errors).toEqual([]);
});

test("has no serious axe violations", async ({ page }) => {
  const errors = await mount(page);
  const results = await new AxeBuilder({ page }).include("#footprint").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
  expect(errors).toEqual([]);
});
