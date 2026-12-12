import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import "../../src/web/financial-chart/element.ts";
import type { AngaFinancialChart } from "../../src/web/financial-chart/element.ts";
import { createFakeBridge, defaultProjection, financialBars } from "../fixtures/financial-chart.ts";
import type { FakeBridge, FakeProjection } from "../fixtures/financial-chart.ts";
import { cleanup, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

const pendingEngine = () => new Promise<never>(() => {});

const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 0);
  });

function projectionFor(bars: ReturnType<typeof financialBars>): FakeProjection {
  const start = bars[0].time;
  return {
    timeToX: (time) => 20 + ((time - start) / 60) * 40,
    xToTime: (x) => start + Math.round((x - 20) / 40) * 60,
    priceToY: (price) => 400 - price * 2,
    yToPrice: (y) => (400 - y) / 2,
  };
}

function pointFor(projection: FakeProjection, time: number, price: number) {
  return { x: projection.timeToX(time) as number, y: projection.priceToY(price) as number };
}

function dispatchPointer(
  target: Element,
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  x: number,
  y: number,
): Event {
  const init = {
    clientX: x,
    clientY: y,
    bubbles: true,
    composed: true,
    cancelable: true,
    pointerId: 1,
    button: 0,
  };
  const Ctor =
    typeof PointerEvent === "function"
      ? PointerEvent
      : (MouseEvent as unknown as typeof PointerEvent);
  const event = new Ctor(type, init);
  target.dispatchEvent(event);
  return event;
}

async function createEditable(projection: FakeProjection = defaultProjection) {
  const bridge = createFakeBridge(projection);
  const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
  element.bars = financialBars(12);
  element.editable = true;
  element.engineFactory = async () => bridge;
  document.body.append(element);
  await element.updateComplete;
  await element.engineReady;
  await element.updateComplete;
  const canvas = shadowOf(element).querySelector('[part~="canvas"]') as HTMLElement;
  return { element, bridge, canvas };
}

async function clickAt(canvas: Element, point: { x: number; y: number }) {
  dispatchPointer(canvas, "pointerdown", point.x, point.y);
  dispatchPointer(canvas, "pointerup", point.x, point.y);
}

function shadowSeries(bridge: FakeBridge, kind: string) {
  return bridge.chart.series.filter((series) => series.kind === kind && !series.removed).at(-1)!;
}

async function createShell(): Promise<AngaFinancialChart> {
  const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
  element.engineFactory = pendingEngine;
  document.body.append(element);
  await element.updateComplete;
  return element;
}

describe("anga-financial-chart shell", () => {
  it("renders the documented shell parts without a canvas or script", async () => {
    const element = await createShell();
    element.label = "Revenue";
    element.bars = financialBars(3);
    await settle(element);

    const shadow = shadowOf(element);
    for (const part of [
      "root",
      "legend",
      "canvas",
      "fallback",
      "error",
      "summary",
      "instructions",
      "live",
      "data-table",
      "attribution",
    ]) {
      expect(shadow.querySelector(`[part~="${part}"]`), part).toBeTruthy();
    }
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-label")).toBe("Revenue");
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-describedby")).toBe(
      "anga-financial-chart-instructions",
    );
    expect(shadow.querySelector("#anga-financial-chart-instructions")?.textContent).toContain(
      "arrow",
    );
    expect(shadow.querySelector("canvas")).toBeNull();
    expect(shadow.querySelector("script")).toBeNull();
    expect(shadow.querySelector('[part="canvas"]')?.childElementCount).toBe(0);
    expect(shadow.querySelector('[part="fallback"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="error"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part="summary"]')?.textContent).toContain("Revenue");
    expect(shadow.querySelector('[part="attribution"]')?.getAttribute("href")).toContain(
      "tradingview.com",
    );
    element.remove();
  });

  it("marks the chart busy and shows loading text", async () => {
    const element = await createShell();
    element.label = "Revenue";
    element.loading = true;
    await settle(element);

    const shadow = shadowOf(element);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-busy")).toBe("true");
    expect(shadow.querySelector('[part="fallback"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="fallback"]')?.textContent).toContain("Loading chart");
    element.remove();
  });

  it("caps the hidden table and keeps it aligned with the visible summary", async () => {
    const element = await createShell();
    element.bars = financialBars(40);
    element.label = "Volume";
    element.locale = "en-US";
    element.timeZone = "UTC";
    element.comparisons = [
      {
        id: "bench",
        name: "Benchmark",
        data: financialBars(40).map((bar) => ({ time: bar.time, value: bar.close })),
      },
    ];
    element.panes = [{ id: "rsi", period: 5 }];
    await settle(element);

    const shadow = shadowOf(element);
    const rows = shadow.querySelectorAll('[part="data-table"] tbody tr');
    expect(rows).toHaveLength(30);
    expect(shadow.querySelector('[part="data-table"] caption')?.textContent).toContain(
      "last 30 of 40",
    );
    const headers = shadow.querySelector('[part="data-table"] thead')?.textContent ?? "";
    expect(headers).toContain("Open");
    expect(headers).toContain("Volume");
    expect(headers).toContain("Benchmark");
    expect(headers).toContain("RSI 5");
    expect(shadow.querySelector('[part="summary"]')?.textContent).toContain("Comparisons");
    expect(shadow.querySelector('[part="summary"]')?.textContent).toContain("Panes");
    element.remove();
  });
});

describe("anga-financial-chart prop defaults", () => {
  it("does not share mutable default objects between instances", () => {
    const first = document.createElement("anga-financial-chart") as AngaFinancialChart;
    const second = document.createElement("anga-financial-chart") as AngaFinancialChart;
    expect(first.priceFormat).not.toBe(second.priceFormat);
    expect(first.volume).not.toBe(second.volume);
    expect(first.crosshair).not.toBe(second.crosshair);

    first.priceFormat.precision = 4;
    first.volume.visible = false;
    first.crosshair.mode = "hidden";
    expect(second.priceFormat.precision).toBe(2);
    expect(second.volume.visible).toBe(true);
    expect(second.crosshair.mode).toBe("normal");
  });

  it("reflects the documented attributes and keeps object props property-only", async () => {
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    document.body.append(element);
    await element.updateComplete;

    element.range = "1M";
    element.scale = "log";
    element.loading = true;
    element.live = true;
    element.editable = true;
    await element.updateComplete;

    expect(element.getAttribute("range")).toBe("1M");
    expect(element.getAttribute("scale")).toBe("log");
    expect(element.hasAttribute("loading")).toBe(true);
    expect(element.hasAttribute("live")).toBe(true);
    expect(element.hasAttribute("editable")).toBe(true);
    expect(element.hasAttribute("volume")).toBe(false);
    expect(element.hasAttribute("price-format")).toBe(false);
    expect(element.hasAttribute("crosshair")).toBe(false);
    element.remove();
  });
});

describe("anga-financial-chart fallback", () => {
  it("shows the error and keeps the table when the engine fails", async () => {
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(5);
    element.label = "Price";
    const details: Array<{ message: string }> = [];
    element.addEventListener("engine-error", (event) => {
      details.push((event as CustomEvent<{ message: string }>).detail);
    });
    element.engineFactory = async () => {
      throw new Error("chunk failed");
    };

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    const shadow = shadowOf(element);
    const error = shadow.querySelector('[part="error"]') as HTMLElement;
    expect(error.hidden).toBe(false);
    expect(error.textContent).toContain("chunk failed");
    expect(error.getAttribute("role")).toBe("alert");
    expect(shadow.querySelectorAll('[part="data-table"] tbody tr')).toHaveLength(5);
    expect(shadow.querySelector('[part="fallback"]')?.hasAttribute("hidden")).toBe(true);
    expect(element.chart).toBeNull();
    expect(details).toEqual([{ message: "chunk failed" }]);
    element.remove();
  });
});

describe("anga-financial-chart engine", () => {
  it("hydrates with a fake engine and emits ready", async () => {
    const bridge = createFakeBridge();
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(8);
    element.range = "1D";
    let ready = 0;
    element.addEventListener("ready", () => {
      ready += 1;
    });
    element.engineFactory = async () => bridge;

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    expect(ready).toBe(1);
    expect(element.chart).toBe(bridge.chart);
    expect(bridge.chart.series.some((series) => series.kind === "candlestick")).toBe(true);
    expect(bridge.chart.scale.visibleRanges).toHaveLength(1);
    element.remove();
  });

  it("applies a range change and reports it", async () => {
    const bridge = createFakeBridge();
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(24);
    element.engineFactory = async () => bridge;
    const ranges: Array<{ range: string }> = [];
    element.addEventListener("range-change", (event) => {
      ranges.push((event as CustomEvent<{ range: string }>).detail);
    });

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    element.setRange("1D");
    await settle(element);

    expect(bridge.chart.scale.visibleRanges.length).toBeGreaterThanOrEqual(2);
    expect(ranges.at(-1)?.range).toBe("1D");
    element.remove();
  });

  it("exposes the streaming commands with requestAnimationFrame coalescing", async () => {
    const bridge = createFakeBridge();
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    const bars = financialBars(6);
    element.bars = bars;
    element.engineFactory = async () => bridge;

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    const last = bars[bars.length - 1];
    element.appendBar({ ...last, time: last.time + 60, close: last.close + 1 });
    element.updateBar({ ...last, time: last.time + 60, close: last.close + 2 });
    expect(element.bars).toHaveLength(7);
    expect(element.bars.at(-1)?.time).toBe(last.time + 60);
    element.popBars(1);
    expect(element.bars).toHaveLength(6);
    element.remove();
  });

  it("mirrors plugin announcements and live updates into the live region", async () => {
    const bridge = createFakeBridge();
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(6);
    element.live = true;
    let announce: ((message: string) => void) | undefined;
    element.engineFactory = async (_container, options) => {
      announce = options.onAnnounce;
      return bridge;
    };

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    announce?.("Point 2 of 6. Close 101.");
    await settle(element);
    expect(shadowOf(element).querySelector('[part="live"]')?.textContent).toContain("Point 2 of 6");

    const last = financialBars(6)[5];
    element.appendBar({ ...last, time: last.time + 60, close: last.close + 1 });
    await nextFrame();
    await element.updateComplete;
    expect(shadowOf(element).querySelector('[part="live"]')?.textContent).toContain("Last close");
    element.remove();
  });

  it("reapplies the theme on refresh and on a palette attribute change", async () => {
    const bridge = createFakeBridge();
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(4);
    element.engineFactory = async () => bridge;

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    const candle = bridge.chart.series.find((series) => series.kind === "candlestick")!;
    element.style.setProperty("--anga-chart-up", "rgb(1, 2, 3)");
    element.refreshTheme();
    expect(candle.options.at(-1)).toMatchObject({ upColor: "rgb(1, 2, 3)" });

    element.style.setProperty("--anga-chart-up", "rgb(4, 5, 6)");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(candle.options.at(-1)).toMatchObject({ upColor: "rgb(4, 5, 6)" });
    element.remove();
  });

  it("arms a drawing tool, locks pan and zoom, and restores them", async () => {
    const { element, bridge } = await createEditable();
    element.setDrawingTool("trendline");
    await element.updateComplete;
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: false,
      handleScale: false,
    });

    element.setDrawingTool(null);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
    element.remove();
  });

  it("does not lock panning until editable arms the tool", async () => {
    const { element, bridge } = await createEditable();
    element.editable = false;
    await settle(element);
    element.setDrawingTool("trendline");
    await settle(element);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });

    element.editable = true;
    await settle(element);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: false,
      handleScale: false,
    });
    element.remove();
  });

  it("creates a trendline with two pointer clicks", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const events: Array<{ action: string }> = [];
    element.addEventListener("drawing-change", (event) => {
      events.push((event as CustomEvent<{ action: string }>).detail);
    });
    element.setDrawingTool("trendline");

    const first = pointFor(projection, financialBars(12)[2].time, 100);
    const second = pointFor(projection, financialBars(12)[8].time, 104);
    await clickAt(canvas, first);
    dispatchPointer(canvas, "pointermove", second.x, second.y);
    await clickAt(canvas, second);
    await settle(element);

    const drawings = element.getDrawings();
    expect(drawings).toHaveLength(1);
    expect(drawings[0]).toMatchObject({ type: "trendline" });
    expect(drawings[0].points).toHaveLength(2);
    expect(drawings[0].points[0].price).toBeCloseTo(100, 4);
    expect(drawings[0].points[1].price).toBeCloseTo(104, 4);
    expect(events.at(-1)?.action).toBe("create");
    expect(shadowOf(element).querySelector('[part~="drawing-list"]')?.textContent).toContain(
      "Trend line",
    );
    expect(
      shadowOf(element).querySelector('[part~="drawing-list"] li')?.getAttribute("aria-current"),
    ).toBe("true");
    element.remove();
  });

  it("creates Fibonacci and horizontal drawings", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    element.setDrawingTool("fib");
    const a = pointFor(projection, financialBars(12)[1].time, 99);
    const b = pointFor(projection, financialBars(12)[9].time, 103);
    await clickAt(canvas, a);
    await clickAt(canvas, b);
    expect(element.getDrawings()[0].type).toBe("fib");

    element.setDrawingTool("horizontal");
    await clickAt(canvas, pointFor(projection, financialBars(12)[4].time, 101));
    expect(element.getDrawings()).toHaveLength(2);
    expect(element.getDrawings()[1].type).toBe("horizontal");
    expect(element.getDrawings()[1].points).toHaveLength(1);
    element.remove();
  });

  it("drags an endpoint and then moves the whole trendline", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const bars = financialBars(12);
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[8].time, price: 104 },
      ],
    });
    await settle(element);
    const updates: string[] = [];
    element.addEventListener("drawing-change", (event) => {
      updates.push((event as CustomEvent<{ action: string }>).detail.action);
    });

    const start = pointFor(projection, bars[2].time, 100);
    const moved = pointFor(projection, bars[3].time, 98);
    dispatchPointer(canvas, "pointerdown", start.x, start.y);
    dispatchPointer(canvas, "pointermove", moved.x, moved.y);
    dispatchPointer(canvas, "pointerup", moved.x, moved.y);
    let drawing = element.getDrawings()[0];
    expect(drawing.points[0].price).toBeCloseTo(98, 4);
    expect(drawing.points[1].price).toBeCloseTo(104, 4);
    expect(updates).toContain("update");

    const body = pointFor(projection, bars[5].time, 102);
    const shift = 8;
    dispatchPointer(canvas, "pointerdown", body.x, body.y);
    dispatchPointer(canvas, "pointermove", body.x + 40, body.y + shift);
    dispatchPointer(canvas, "pointerup", body.x + 40, body.y + shift);
    drawing = element.getDrawings()[0];
    expect(drawing.points[0].price).toBeCloseTo(94, 4);
    expect(drawing.points[1].price).toBeCloseTo(100, 4);
    element.remove();
  });

  it("deletes the selected drawing with Delete and cancels with Escape", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas, bridge } = await createEditable(projection);
    const bars = financialBars(12);
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[8].time, price: 104 },
      ],
    });
    await settle(element);
    const actions: string[] = [];
    element.addEventListener("drawing-change", (event) => {
      actions.push((event as CustomEvent<{ action: string }>).detail.action);
    });

    const start = pointFor(projection, bars[2].time, 100);
    dispatchPointer(canvas, "pointerdown", start.x, start.y);
    dispatchPointer(canvas, "pointerup", start.x, start.y);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
    await settle(element);
    expect(element.getDrawings()).toHaveLength(0);
    expect(actions).toContain("delete");

    element.setDrawingTool("trendline");
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({ handleScroll: false });
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle(element);
    expect(element.getDrawings()).toHaveLength(0);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
    element.remove();
  });

  it("cancels an in-progress drawing with Escape", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    element.setDrawingTool("fib");
    await clickAt(canvas, pointFor(projection, financialBars(12)[1].time, 100));
    expect(element.getDrawings()).toHaveLength(0);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle(element);
    expect(element.getDrawings()).toHaveLength(0);
    element.remove();
  });

  it("adds, updates and removes every drawing type", async () => {
    const projection = projectionFor(financialBars(12));
    const { element } = await createEditable(projection);
    const bars = financialBars(12);
    const drawings = [
      {
        id: "trend",
        type: "trendline" as const,
        points: [
          { time: bars[1].time, price: 99 },
          { time: bars[6].time, price: 103 },
        ],
      },
      {
        id: "fib",
        type: "fib" as const,
        points: [
          { time: bars[2].time, price: 100 },
          { time: bars[7].time, price: 104 },
        ],
      },
      {
        id: "level",
        type: "horizontal" as const,
        points: [{ time: bars[3].time, price: 101 }],
      },
    ];
    for (const drawing of drawings) element.addDrawing(drawing);
    await settle(element);
    expect(element.getDrawings()).toHaveLength(3);
    expect(shadowOf(element).querySelectorAll('[part~="drawing-list"] li')).toHaveLength(3);

    for (const drawing of element.getDrawings()) {
      element.updateDrawing({
        ...drawing,
        label: "Updated",
        points: drawing.points.map((point) => ({ ...point, price: point.price + 1 })),
      });
    }
    await settle(element);
    expect(element.getDrawings().every((drawing) => drawing.label === "Updated")).toBe(true);

    for (const drawing of element.getDrawings()) element.removeDrawing(drawing.id);
    await settle(element);
    expect(element.getDrawings()).toHaveLength(0);
    expect(shadowOf(element).querySelector('[part~="drawing-list"]')?.textContent).toContain(
      "No drawings",
    );
    element.remove();
  });

  it("keeps drawings across setBars and reapplies the level colour", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, bridge } = await createEditable(projection);
    element.setDrawingTool("horizontal");
    element.addDrawing({
      id: "level",
      type: "horizontal",
      points: [{ time: financialBars(12)[2].time, price: 101 }],
    });
    await settle(element);
    const candle = shadowSeries(bridge, "candlestick");
    expect(candle.priceLines.at(-1)).toMatchObject({ price: 101 });

    element.style.setProperty("--anga-chart-level", "rgb(7, 8, 9)");
    element.refreshTheme();
    expect(candle.priceLines.at(-1)).toMatchObject({ color: "rgb(7, 8, 9)" });

    element.setBars(financialBars(6));
    await settle(element);
    expect(element.getDrawings()).toHaveLength(1);
    const rebuilt = shadowSeries(bridge, "candlestick");
    expect(rebuilt.primitives).toHaveLength(1);
    element.remove();
  });

  it("disposes on disconnect and hydrates again on reconnect", async () => {
    let calls = 0;
    const bridges = [createFakeBridge(), createFakeBridge()];
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(3);
    let ready = 0;
    element.addEventListener("ready", () => {
      ready += 1;
    });
    element.engineFactory = async () => bridges[calls++]!;

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;
    expect(calls).toBe(1);
    expect(ready).toBe(1);

    element.remove();
    expect(bridges[0].a11y.detachCount).toBe(1);
    expect(bridges[0].chart.removed).toBe(true);
    expect(bridges[0].chart.crosshairHandlers).toHaveLength(0);

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;
    expect(calls).toBe(2);
    expect(ready).toBe(2);
    expect(element.chart).toBe(bridges[1].chart);
    element.remove();
  });

  it("keeps Delete and Escape local to focused controls", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const bars = financialBars(12);
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[8].time, price: 104 },
      ],
    });
    await settle(element);
    expect(element.getDrawings()).toHaveLength(1);

    const controls: Array<() => HTMLElement> = [
      () => {
        const input = document.createElement("input");
        document.body.append(input);
        return input;
      },
      () => {
        const textarea = document.createElement("textarea");
        document.body.append(textarea);
        return textarea;
      },
      () => {
        const select = document.createElement("select");
        document.body.append(select);
        return select;
      },
      () => {
        const editable = document.createElement("div");
        editable.setAttribute("contenteditable", "true");
        document.body.append(editable);
        return editable;
      },
      () => {
        const button = document.createElement("button");
        document.body.append(button);
        return button;
      },
    ];

    for (const make of controls) {
      const control = make();
      control.focus();
      for (const key of ["Delete", "Backspace", "Escape"]) {
        const event = new KeyboardEvent("keydown", {
          key,
          bubbles: true,
          cancelable: true,
          composed: true,
        });
        control.dispatchEvent(event);
        expect(event.defaultPrevented, `${key} in ${control.tagName}`).toBe(false);
      }
      control.remove();
    }
    expect(element.getDrawings()).toHaveLength(1);

    const deleteEvent = new KeyboardEvent("keydown", {
      key: "Delete",
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    document.body.dispatchEvent(deleteEvent);
    await settle(element);
    expect(deleteEvent.defaultPrevented).toBe(true);
    expect(element.getDrawings()).toHaveLength(0);

    element.setDrawingTool("trendline");
    await settle(element);
    const selection = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    document.body.dispatchEvent(selection);
    await settle(element);
    expect(selection.defaultPrevented).toBe(true);
    expect(element.getDrawings()).toHaveLength(0);
    expect(canvas).toBeTruthy();
    element.remove();
  });

  it("ignores pointer and wheel input while editable is false", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas, bridge } = await createEditable(projection);
    element.editable = false;
    await settle(element);
    element.setDrawingTool("trendline");
    await settle(element);

    const bars = financialBars(12);
    const point = pointFor(projection, bars[2].time, 100);
    const down = dispatchPointer(canvas, "pointerdown", point.x, point.y);
    const move = dispatchPointer(canvas, "pointermove", point.x + 20, point.y + 10);
    const up = dispatchPointer(canvas, "pointerup", point.x + 20, point.y + 10);
    const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true });
    canvas.dispatchEvent(wheel);

    expect(down.defaultPrevented).toBe(false);
    expect(move.defaultPrevented).toBe(false);
    expect(up.defaultPrevented).toBe(false);
    expect(wheel.defaultPrevented).toBe(false);
    expect(element.getDrawings()).toHaveLength(0);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
    element.remove();
  });

  it("removes pointer and keyboard listeners on disconnect", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const pointerSpy = vi.spyOn(canvas, "removeEventListener");
    const documentSpy = vi.spyOn(document, "removeEventListener");

    element.remove();
    const pointerTypes = pointerSpy.mock.calls.map((call) => call[0]);
    expect(pointerTypes).toEqual(
      expect.arrayContaining(["pointerdown", "pointermove", "pointerup", "pointercancel"]),
    );
    expect(documentSpy.mock.calls.map((call) => call[0])).toContain("keydown");

    pointerSpy.mockRestore();
    documentSpy.mockRestore();
  });

  it("disarms the tool and restores panning across a disconnect", async () => {
    let calls = 0;
    const bridges = [createFakeBridge(), createFakeBridge()];
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(12);
    element.editable = true;
    element.engineFactory = async () => bridges[calls++]!;

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;
    element.setDrawingTool("trendline");
    await settle(element);
    expect(bridges[0].chart.appliedOptions.at(-1)).toMatchObject({ handleScroll: false });

    element.remove();
    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;
    await settle(element);

    expect(bridges[1].chart.appliedOptions.every((options) => options.handleScroll !== false)).toBe(
      true,
    );
    element.remove();
  });

  it("captures the pointer, cancels a drag and ignores the late release", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const bars = financialBars(12);
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[8].time, price: 104 },
      ],
    });
    await settle(element);

    const setCapture = vi.fn();
    const releaseCapture = vi.fn();
    (canvas as Element & { setPointerCapture?: unknown }).setPointerCapture = setCapture;
    (canvas as Element & { releasePointerCapture?: unknown }).releasePointerCapture =
      releaseCapture;

    const start = pointFor(projection, bars[2].time, 100);
    dispatchPointer(canvas, "pointerdown", start.x, start.y);
    expect(setCapture).toHaveBeenCalledWith(1);

    dispatchPointer(canvas, "pointercancel", start.x, start.y);
    const before = element.getDrawings()[0].points.map((point) => point.price);
    dispatchPointer(canvas, "pointermove", start.x + 40, start.y + 20);
    dispatchPointer(canvas, "pointerup", start.x + 40, start.y + 20);
    expect(element.getDrawings()[0].points.map((point) => point.price)).toEqual(before);
    expect(releaseCapture).not.toHaveBeenCalled();
    element.remove();
  });

  it("moves a horizontal level vertically only", async () => {
    const projection = projectionFor(financialBars(12));
    const { element, canvas } = await createEditable(projection);
    const bars = financialBars(12);
    const time = bars[4].time;
    element.addDrawing({ id: "level", type: "horizontal", points: [{ time, price: 101 }] });
    await settle(element);

    const start = pointFor(projection, time, 101);
    dispatchPointer(canvas, "pointerdown", start.x, start.y);
    dispatchPointer(canvas, "pointermove", start.x + 80, start.y + 20);
    dispatchPointer(canvas, "pointerup", start.x + 80, start.y + 20);

    const drawing = element.getDrawings()[0];
    expect(drawing.points[0].time).toBe(time);
    expect(drawing.points[0].price).toBeCloseTo(91, 4);
    element.remove();
  });

  it("exposes the drawing selection helpers", async () => {
    const projection = projectionFor(financialBars(12));
    const { element } = await createEditable(projection);
    const bars = financialBars(12);
    const actions: string[] = [];
    element.addEventListener("drawing-change", (event) => {
      actions.push((event as CustomEvent<{ action: string }>).detail.action);
    });
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[8].time, price: 104 },
      ],
    });
    await settle(element);
    expect(element.getSelectedDrawingId()).toBe("trend");

    expect(element.selectDrawing(null)).toBe(true);
    await settle(element);
    expect(element.getSelectedDrawingId()).toBeNull();
    expect(element.selectDrawing("trend")).toBe(true);
    await settle(element);
    expect(actions).toContain("select");
    expect(element.selectDrawing("missing")).toBe(false);

    element.setDrawingTool("fib");
    expect(element.getDrawingTool()).toBe("fib");
    expect(element.cancelDrawing()).toBe(true);
    expect(element.getDrawingTool()).toBeNull();
    expect(element.getSelectedDrawingId()).toBe("trend");
    expect(element.cancelDrawing()).toBe(true);
    expect(element.getSelectedDrawingId()).toBeNull();
    expect(element.cancelDrawing()).toBe(false);

    expect(element.deleteSelectedDrawing()).toBe(false);
    element.selectDrawing("trend");
    expect(element.deleteSelectedDrawing()).toBe(true);
    expect(element.getDrawings()).toHaveLength(0);
    element.remove();
  });

  it("coalesces drawing announcements into one frame", async () => {
    const projection = projectionFor(financialBars(12));
    const { element } = await createEditable(projection);
    const bars = financialBars(12);
    const queue: FrameRequestCallback[] = [];
    const spy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      queue.push(callback);
      return queue.length;
    });

    try {
      element.addDrawing({
        id: "a",
        type: "trendline",
        points: [
          { time: bars[1].time, price: 99 },
          { time: bars[4].time, price: 101 },
        ],
      });
      element.addDrawing({
        id: "b",
        type: "horizontal",
        points: [{ time: bars[2].time, price: 100 }],
      });
      element.updateDrawing({
        id: "b",
        type: "horizontal",
        points: [{ time: bars[2].time, price: 102 }],
        label: "Moved",
      });
      element.removeDrawing("a");
      expect(queue).toHaveLength(1);

      queue[0](0);
      await element.updateComplete;
      const live = shadowOf(element).querySelector('[part="live"]')?.textContent ?? "";
      expect(live).toContain("Drawing deleted.");
      expect(live).not.toContain("Drawing created.");
      expect(live).not.toContain("Drawing updated.");
    } finally {
      spy.mockRestore();
    }
    element.remove();
  });

  it("renders one drawing line per drawing outside a live region", async () => {
    const projection = projectionFor(financialBars(12));
    const { element } = await createEditable(projection);
    const bars = financialBars(12);
    element.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: bars[1].time, price: 99 },
        { time: bars[5].time, price: 103 },
      ],
    });
    element.addDrawing({
      id: "fib",
      type: "fib",
      points: [
        { time: bars[2].time, price: 100 },
        { time: bars[6].time, price: 104 },
      ],
    });
    element.addDrawing({
      id: "level",
      type: "horizontal",
      points: [{ time: bars[3].time, price: 101 }],
    });
    await settle(element);

    const shadow = shadowOf(element);
    const list = shadow.querySelector('[part~="drawing-list"]') as HTMLElement;
    expect(list).toBeTruthy();
    expect(list.getAttribute("aria-live")).toBeNull();
    expect(list.getAttribute("role")).toBeNull();
    expect(list.querySelectorAll("li")).toHaveLength(3);
    const text = list.textContent ?? "";
    expect(text).toContain("Trend line");
    expect(text).toContain("Fibonacci retracement");
    expect(text).toContain("Horizontal level");

    const instructions = shadow.querySelector('[part="instructions"]');
    expect(instructions?.getAttribute("aria-describedby")).toBe(list.id);
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-describedby")).toBe(
      instructions?.id,
    );
    expect(shadow.querySelector('[part="live"]')?.getAttribute("aria-live")).toBe("polite");
    element.remove();
  });

  it("renders the empty drawing list before hydration", async () => {
    const element = await createShell();
    const list = shadowOf(element).querySelector('[part~="drawing-list"]');
    expect(list).toBeTruthy();
    expect(list?.textContent).toContain("No drawings");
    element.remove();
  });
});
