import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Drawing tool browser suite. The spec imports the source module through
 * Vite's `/@fs` endpoint and runs the real chart engine.
 */

const elementPath = fileURLToPath(
  new URL("../../src/web/financial-chart/element.ts", import.meta.url),
);

const startTime = Date.UTC(2026, 0, 5, 9, 30) / 1000;

function bars(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    time: startTime + index * 60,
    open: 100 + index * 0.1,
    high: 101 + index * 0.1,
    low: 99 + index * 0.1,
    close: 100.5 + index * 0.1,
    volume: 1000 + index,
  }));
}

interface ChartElement extends HTMLElement {
  bars: Array<{ time: number }>;
  label: string;
  height: number;
  locale: string;
  timeZone: string;
  range: string;
  editable: boolean;
  setDrawingTool: (tool: string | null) => void;
  getDrawingTool: () => string | null;
  getDrawings: () => Array<{
    id: string;
    type: string;
    points: Array<{ time: number; price: number }>;
  }>;
  addDrawing: (drawing: unknown) => void;
  chart: {
    timeScale(): { timeToCoordinate(time: number): number | null };
    panes(): Array<{
      getSeries(): Array<{
        priceToCoordinate(price: number): number | null;
      }>;
    }>;
  };
}

async function mount(page: Page): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-financial-chart") !== undefined);

  await page.evaluate((data) => {
    const element = document.createElement("anga-financial-chart") as ChartElement;
    element.id = "financial";
    element.label = "Apple";
    element.height = 320;
    element.locale = "en-US";
    element.timeZone = "UTC";
    element.range = "1D";
    element.bars = data;
    document.body.append(element);
  }, bars(30));

  await page.waitForFunction(() => {
    const element = document.querySelector("#financial");
    return Boolean(element?.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
}

async function canvasBox(page: Page) {
  const box = await page.locator('#financial [part~="canvas"]').boundingBox();
  if (!box) throw new Error("no canvas box");
  return box;
}

async function xForBar(page: Page, index: number): Promise<number> {
  const x = await page.evaluate((barIndex) => {
    const element = document.querySelector("#financial") as ChartElement;
    return element.chart.timeScale().timeToCoordinate(element.bars[barIndex].time);
  }, index);
  if (x === null) throw new Error("no bar coordinate");
  return x;
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test("creates a rectangle and a measure, drags, selects and deletes", async ({ page }) => {
  const errors = watchErrors(page);
  await mount(page);
  const box = await canvasBox(page);
  const canvas = page.locator('#financial [part~="canvas"]');
  const host = page.locator("#financial");

  const left = await xForBar(page, 3);
  const right = await xForBar(page, 9);

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as ChartElement;
    element.editable = true;
    element.setDrawingTool("rectangle");
  });

  const first = { x: box.x + left, y: box.y + box.height * 0.35 };
  const second = { x: box.x + right, y: box.y + box.height * 0.6 };
  await page.mouse.click(first.x, first.y);
  await page.mouse.click(second.x, second.y);

  await expect(host.locator('[part~="drawing-list"]')).toContainText("Rectangle");
  let drawings = await page.evaluate(() =>
    (document.querySelector("#financial") as ChartElement).getDrawings(),
  );
  expect(drawings[0].type).toBe("rectangle");
  expect(drawings[0].points).toHaveLength(2);
  const beforeDrag = drawings[0].points.map((point) => point.price);

  await page.evaluate(() => {
    (document.querySelector("#financial") as ChartElement).setDrawingTool(null);
  });

  const moved = { x: first.x + 40, y: box.y + box.height * 0.22 };
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  await page.mouse.move(moved.x, moved.y, { steps: 6 });
  await page.mouse.up();

  drawings = await page.evaluate(() =>
    (document.querySelector("#financial") as ChartElement).getDrawings(),
  );
  const afterDrag = drawings[0].points.map((point) => point.price);
  expect(afterDrag).not.toEqual(beforeDrag);

  await page.evaluate(() => {
    (document.querySelector("#financial") as ChartElement).setDrawingTool("measure");
  });
  const measureFirst = { x: box.x + box.width * 0.3, y: box.y + box.height * 0.2 };
  const measureSecond = { x: box.x + box.width * 0.55, y: box.y + box.height * 0.45 };
  await page.mouse.click(measureFirst.x, measureFirst.y);
  await page.mouse.click(measureSecond.x, measureSecond.y);

  await expect(host.locator('[part~="drawing-list"]')).toContainText("Measure");
  drawings = await page.evaluate(() =>
    (document.querySelector("#financial") as ChartElement).getDrawings(),
  );
  expect(drawings).toHaveLength(2);
  expect(drawings[1].type).toBe("measure");
  expect(drawings[1].points).toHaveLength(2);

  await page.evaluate(() => {
    (document.querySelector("#financial") as ChartElement).setDrawingTool(null);
  });

  const interior = await page.evaluate(() => {
    const element = document.querySelector("#financial") as ChartElement;
    const rectangle = element.getDrawings().find((drawing) => drawing.type === "rectangle")!;
    const [a, b] = rectangle.points;
    const timeScale = element.chart.timeScale();
    const series = element.chart.panes()[0].getSeries()[0];
    const x1 = timeScale.timeToCoordinate(a.time) ?? 0;
    const x2 = timeScale.timeToCoordinate(b.time) ?? 0;
    const y1 = series.priceToCoordinate(a.price) ?? 0;
    const y2 = series.priceToCoordinate(b.price) ?? 0;
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  });
  await page.mouse.click(box.x + interior.x, box.y + interior.y);
  await canvas.focus();
  await page.keyboard.press("Delete");

  await expect(host.locator('[part~="drawing-list"]')).not.toContainText("Rectangle");
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Measure");
  expect(errors).toEqual([]);
});

test("drags only the channel offset handle", async ({ page }) => {
  const errors = watchErrors(page);
  await mount(page);
  const box = await canvasBox(page);

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as ChartElement;
    element.editable = true;
    element.setDrawingTool("channel");
  });

  const x1 = await xForBar(page, 3);
  const x2 = await xForBar(page, 9);
  const x3 = await xForBar(page, 12);
  await page.mouse.click(box.x + x1, box.y + box.height * 0.3);
  await page.mouse.click(box.x + x2, box.y + box.height * 0.5);
  await page.mouse.click(box.x + x3, box.y + box.height * 0.4);

  const host = page.locator("#financial");
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Parallel channel");
  const before = await page.evaluate(
    () => (document.querySelector("#financial") as ChartElement).getDrawings()[0].points,
  );
  expect(before).toHaveLength(3);

  await page.evaluate(() => {
    (document.querySelector("#financial") as ChartElement).setDrawingTool(null);
  });

  const handle = await page.evaluate(() => {
    const element = document.querySelector("#financial") as ChartElement;
    const drawing = element.getDrawings()[0];
    const second = drawing.points[1];
    const third = drawing.points[2];
    const series = element.chart.panes()[0].getSeries()[0];
    return {
      x: element.chart.timeScale().timeToCoordinate(second.time) ?? 0,
      y: series.priceToCoordinate(third.price) ?? 0,
    };
  });
  await page.mouse.move(box.x + handle.x, box.y + handle.y);
  await page.mouse.down();
  await page.mouse.move(box.x + handle.x, box.y + handle.y + 40, { steps: 6 });
  await page.mouse.up();

  const after = await page.evaluate(
    () => (document.querySelector("#financial") as ChartElement).getDrawings()[0].points,
  );
  expect(after[0]).toEqual(before[0]);
  expect(after[1]).toEqual(before[1]);
  expect(after[2].time).toBe(before[2].time);
  expect(after[2].price).not.toBeCloseTo(before[2].price, 3);
  expect(errors).toEqual([]);
});

test("creates a horizontal level with the keyboard and passes axe", async ({ page }) => {
  const errors = watchErrors(page);
  await mount(page);
  const host = page.locator("#financial");
  const canvas = page.locator('#financial [part~="canvas"]');

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as ChartElement;
    element.editable = true;
    element.setDrawingTool("horizontal");
  });

  await expect(canvas).toHaveAttribute("tabindex", "0");
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");

  await expect(host.locator('[part~="drawing-list"]')).toContainText("Horizontal level");
  const drawings = await page.evaluate(() =>
    (document.querySelector("#financial") as ChartElement).getDrawings(),
  );
  expect(drawings).toHaveLength(1);
  expect(drawings[0].type).toBe("horizontal");
  expect(drawings[0].points).toHaveLength(1);

  const results = await new AxeBuilder({ page }).include("#financial").analyze();
  expect(results.violations).toEqual([]);
  expect(errors).toEqual([]);
});
