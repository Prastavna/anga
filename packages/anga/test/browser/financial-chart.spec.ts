import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/**
 * Financial chart browser suite.
 *
 * The playground does not register this element yet, so the spec imports the
 * source module through Vite's `/@fs` endpoint. No shared playground file is
 * edited, and the real canvas library runs in all three browser projects.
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

async function mount(page: Page): Promise<void> {
  await page.goto("/blank.html");
  await page.evaluate(async (path) => {
    await import(/* @vite-ignore */ `/@fs${path}`);
  }, elementPath);
  await page.waitForFunction(() => customElements.get("anga-financial-chart") !== undefined);

  await page.evaluate((data) => {
    const element = document.createElement("anga-financial-chart") as HTMLElement & {
      bars: unknown;
      overlays: unknown;
      panes: unknown;
      label: string;
      height: number;
      locale: string;
      timeZone: string;
      range: string;
    };
    element.id = "financial";
    element.label = "Apple";
    element.height = 320;
    element.locale = "en-US";
    element.timeZone = "UTC";
    element.range = "1D";
    element.bars = data;
    element.overlays = [
      {
        id: "sma",
        kind: "sma",
        period: 5,
        name: "SMA 5",
        color: "var(--anga-color-pending)",
      },
    ];
    element.panes = [{ id: "rsi", period: 5, height: 90 }];
    document.body.append(element);
  }, bars(30));

  await page.waitForFunction(() => {
    const element = document.querySelector("#financial");
    return Boolean(element?.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
}

test("hydrates the library inside the canvas part and keeps the table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");
  const canvas = host.locator('[part~="canvas"] canvas');

  await expect(canvas.first()).toBeVisible();
  await expect(host.locator('[part~="error"]')).toBeHidden();
  await expect(host.locator('[part~="root"]')).toHaveAttribute("aria-label", "Apple");
  await expect(host.locator('[part~="summary"]')).toContainText("Apple");
  await expect(host.locator('[part~="data-table"] tbody tr')).toHaveCount(30);
  await expect(host.locator('[part~="data-table"] thead')).toContainText("SMA 5");
  await expect(host.locator('[part~="data-table"] thead')).toContainText("RSI 5");
  await expect(host.locator('[part~="attribution"]')).toHaveAttribute("href", /tradingview/);

  const screenshot = await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      screenshot: () => string;
    };
    return element.screenshot();
  });
  expect(screenshot.startsWith("data:image/png")).toBe(true);
});

test("supports keyboard navigation and the plugin table", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");
  const layer = host.locator('[role="application"]').first();

  await layer.focus();
  await page.keyboard.press("ArrowRight");
  await expect(host.locator(".lw-chart-a11y-live-region").first()).not.toBeEmpty();

  await page.keyboard.press("t");
  const table = host.locator(".lw-chart-a11y-data-table").first();
  await expect(table).toBeVisible();
  await expect(table.locator("table")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(table).toBeHidden();
});

test("streams a new bar, announces it, and applies a range preset", async ({ page }) => {
  await mount(page);
  const host = page.locator("#financial");

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      bars: Array<{ time: number; open: number; high: number; low: number; close: number }>;
      live: boolean;
      appendBar: (bar: unknown) => void;
      setRange: (range: string) => void;
    };
    element.live = true;
    element.addEventListener("range-change", (event) => {
      (window as unknown as { rangeDetail?: unknown }).rangeDetail = (
        event as CustomEvent<unknown>
      ).detail;
    });
    const last = element.bars[element.bars.length - 1];
    element.appendBar({
      ...last,
      time: last.time + 60,
      close: last.close + 1,
      high: last.high + 1,
    });
    element.setRange("1M");
  });

  await expect(host.locator('[part~="summary"]')).toContainText("31 bars");
  await expect(host.locator('[part~="data-table"] caption')).toContainText("last 30 of 31");
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { rangeDetail?: { range?: string } }).rangeDetail?.range,
      ),
    )
    .toBe("1M");
});

test("creates, drags and deletes a trendline with the pointer", async ({ page }) => {
  await mount(page);
  await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      editable: boolean;
      setDrawingTool: (tool: string | null) => void;
      getDrawings: () => Array<{ points: Array<{ time: number; price: number }> }>;
    };
    (window as unknown as { drawingEvents: string[] }).drawingEvents = [];
    element.addEventListener("drawing-change", (event) => {
      (window as unknown as { drawingEvents: string[] }).drawingEvents.push(
        (event as CustomEvent<{ action: string }>).detail.action,
      );
    });
    element.editable = true;
    element.setDrawingTool("trendline");
  });

  const canvas = page.locator('#financial [part~="canvas"]');
  const box = await canvas.boundingBox();
  if (!box) throw new Error("no canvas box");
  const xs = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      bars: Array<{ time: number }>;
      chart: { timeScale(): { timeToCoordinate(time: number): number | null } };
    };
    const scale = element.chart.timeScale();
    const width = document.querySelector("#financial")!.getBoundingClientRect().width;
    return {
      first: scale.timeToCoordinate(element.bars[2].time) ?? width * 0.28,
      second: scale.timeToCoordinate(element.bars[8].time) ?? width * 0.62,
    };
  });
  const first = { x: box.x + xs.first, y: box.y + box.height * 0.35 };
  const second = { x: box.x + xs.second, y: box.y + box.height * 0.6 };

  const flagsWhileArmed = await page.evaluate(() => {
    const chart = (
      document.querySelector("#financial") as unknown as {
        chart: { options(): { handleScroll: unknown; handleScale: unknown } };
      }
    ).chart;
    const disabled = (value: unknown): boolean =>
      typeof value === "boolean"
        ? !value
        : Object.values(value as Record<string, unknown>).every((entry) =>
            typeof entry === "boolean" ? !entry : disabled(entry),
          );
    return {
      scroll: disabled(chart.options().handleScroll),
      scale: disabled(chart.options().handleScale),
    };
  });
  expect(flagsWhileArmed).toEqual({ scroll: true, scale: true });

  await page.mouse.click(first.x, first.y);
  await page.mouse.click(second.x, second.y);
  const host = page.locator("#financial");
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Trend line");
  await expect(host.locator('[part~="drawing-list"] li').first()).toHaveAttribute(
    "aria-current",
    "true",
  );

  const before = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => Array<{ points: Array<{ price: number }> }>;
    };
    return element.getDrawings()[0].points.map((point) => point.price);
  });

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      setDrawingTool: (tool: string | null) => void;
    };
    element.setDrawingTool(null);
  });

  const end = { x: box.x + box.width * 0.72, y: box.y + box.height * 0.48 };
  await page.mouse.move(second.x, second.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.mouse.up();

  const after = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => Array<{ points: Array<{ price: number }> }>;
    };
    return element.getDrawings()[0].points.map((point) => point.price);
  });
  expect(after).not.toEqual(before);

  const actions = await page.evaluate(
    () => (window as unknown as { drawingEvents: string[] }).drawingEvents,
  );
  expect(actions).toContain("create");
  expect(actions).toContain("update");

  await page.evaluate(() => {
    document
      .querySelector("#financial")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
  });
  await expect(host.locator('[part~="drawing-list"]')).toContainText("No drawings");

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      setDrawingTool: (tool: string | null) => void;
    };
    element.setDrawingTool(null);
  });
  const flagsDisarmed = await page.evaluate(() => {
    const chart = (
      document.querySelector("#financial") as unknown as {
        chart: { options(): { handleScroll: unknown; handleScale: unknown } };
      }
    ).chart;
    const disabled = (value: unknown): boolean =>
      typeof value === "boolean"
        ? !value
        : Object.values(value as Record<string, unknown>).every((entry) =>
            typeof entry === "boolean" ? !entry : disabled(entry),
          );
    return {
      scroll: disabled(chart.options().handleScroll),
      scale: disabled(chart.options().handleScale),
    };
  });
  expect(flagsDisarmed).toEqual({ scroll: false, scale: false });
});

test("reapplies token colours on refreshTheme", async ({ page }) => {
  await mount(page);
  const result = await page.evaluate(() => {
    const element = document.querySelector("#financial") as HTMLElement & {
      refreshTheme: () => void;
    };
    element.style.setProperty("--anga-chart-up", "rgb(1, 2, 3)");
    element.refreshTheme();
    return Boolean(element.shadowRoot?.querySelector('[part~="canvas"] canvas'));
  });
  expect(result).toBe(true);
});

async function handleFlags(page: Page): Promise<{ scroll: boolean; scale: boolean }> {
  return page.evaluate(() => {
    const chart = (
      document.querySelector("#financial") as unknown as {
        chart: { options(): { handleScroll: unknown; handleScale: unknown } };
      }
    ).chart;
    const disabled = (value: unknown): boolean =>
      typeof value === "boolean"
        ? !value
        : Object.values(value as Record<string, unknown>).every((entry) =>
            typeof entry === "boolean" ? !entry : disabled(entry),
          );
    return {
      scroll: disabled(chart.options().handleScroll),
      scale: disabled(chart.options().handleScale),
    };
  });
}

async function enableDrawing(page: Page, tool: string | null = null): Promise<void> {
  await page.evaluate((nextTool) => {
    const element = document.querySelector("#financial") as HTMLElement & {
      editable: boolean;
      setDrawingTool: (tool: string | null) => void;
    };
    element.editable = true;
    element.setDrawingTool(nextTool);
  }, tool);
}

test("keeps a selected drawing when Delete is pressed in a page input", async ({ page }) => {
  await mount(page);
  await enableDrawing(page);
  const box = await page.locator('#financial [part~="canvas"]').boundingBox();
  if (!box) throw new Error("no canvas box");

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      addDrawing: (drawing: unknown) => void;
      bars: Array<{ time: number }>;
    };
    element.addDrawing({
      id: "level",
      type: "horizontal",
      points: [{ time: element.bars[3].time, price: 101 }],
    });
  });
  const host = page.locator("#financial");
  await expect(host.locator('[part~="drawing-list"] li').first()).toHaveAttribute(
    "aria-current",
    "true",
  );

  const input = page.locator("#page-input");
  await page.evaluate(() => {
    const field = document.createElement("input");
    field.id = "page-input";
    field.value = "hello";
    document.body.append(field);
  });
  await input.focus();
  await input.press("Backspace");
  await input.press("Delete");
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Horizontal level");

  await page.evaluate(() => {
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }),
    );
  });
  await expect(host.locator('[part~="drawing-list"]')).toContainText("No drawings");
  expect(box.width).toBeGreaterThan(0);
});

test("creates a horizontal level and drags it vertically only", async ({ page }) => {
  await mount(page);
  await enableDrawing(page, "horizontal");
  const canvas = page.locator('#financial [part~="canvas"]');
  const box = await canvas.boundingBox();
  if (!box) throw new Error("no canvas box");

  const x = box.x + box.width * 0.45;
  const y = box.y + box.height * 0.4;
  await page.mouse.click(x, y);
  await expect(page.locator('#financial [part~="drawing-list"]')).toContainText("Horizontal level");

  const before = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => Array<{ points: Array<{ time: number; price: number }> }>;
    };
    return element.getDrawings()[0].points[0];
  });
  await enableDrawing(page, null);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 60, { steps: 6 });
  await page.mouse.up();

  const after = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => Array<{ points: Array<{ time: number; price: number }> }>;
    };
    return element.getDrawings()[0].points[0];
  });
  expect(after.time).toBe(before.time);
  expect(after.price).not.toBeCloseTo(before.price, 3);
  await expect.poll(() => handleFlags(page)).toEqual({ scroll: false, scale: false });
});

test("walks Escape from draft to tool to selection and keeps drawings through zoom", async ({
  page,
}) => {
  await mount(page);
  await enableDrawing(page, "fib");
  const box = await page.locator('#financial [part~="canvas"]').boundingBox();
  if (!box) throw new Error("no canvas box");
  const canvas = page.locator('#financial [part~="canvas"]');

  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.4);
  expect(await handleFlags(page)).toEqual({ scroll: true, scale: true });
  await page.keyboard.press("Escape");
  expect(await handleFlags(page)).toEqual({ scroll: true, scale: true });
  await page.keyboard.press("Escape");
  expect(await handleFlags(page)).toEqual({ scroll: false, scale: false });

  await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      addDrawing: (drawing: unknown) => void;
      bars: Array<{ time: number }>;
    };
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: element.bars[2].time, price: 100 },
        { time: element.bars[8].time, price: 104 },
      ],
    });
  });
  const host = page.locator("#financial");
  await expect(host.locator('[part~="drawing-list"] li').first()).toHaveAttribute(
    "aria-current",
    "true",
  );

  await page.keyboard.press("Escape");
  await expect(host.locator('[part~="drawing-list"] li').first()).not.toHaveAttribute(
    "aria-current",
  );
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Trend line");

  const before = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => unknown[];
    };
    return element.getDrawings();
  });
  await page.evaluate(() => {
    (window as unknown as { zoomEvents: number }).zoomEvents = 0;
    document.querySelector("#financial")!.addEventListener("visible-range-change", () => {
      (window as unknown as { zoomEvents: number }).zoomEvents += 1;
    });
  });
  await canvas.hover();
  await page.mouse.wheel(0, -240);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { zoomEvents: number }).zoomEvents))
    .toBeGreaterThan(0);
  const after = await page.evaluate(() => {
    const element = document.querySelector("#financial") as unknown as {
      getDrawings: () => unknown[];
    };
    return element.getDrawings();
  });
  expect(after).toEqual(before);
  await expect(host.locator('[part~="drawing-list"]')).toContainText("Trend line");
});

test("locks panning for a drag without a tool and restores on pointerup", async ({ page }) => {
  await mount(page);
  await enableDrawing(page, "trendline");
  const box = await page.locator('#financial [part~="canvas"]').boundingBox();
  if (!box) throw new Error("no canvas box");
  const first = { x: box.x + box.width * 0.3, y: box.y + box.height * 0.35 };
  const second = { x: box.x + box.width * 0.6, y: box.y + box.height * 0.55 };
  await page.mouse.click(first.x, first.y);
  await page.mouse.click(second.x, second.y);
  await enableDrawing(page, null);

  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  expect(await handleFlags(page)).toEqual({ scroll: true, scale: true });
  await page.mouse.up();
  expect(await handleFlags(page)).toEqual({ scroll: false, scale: false });
});
