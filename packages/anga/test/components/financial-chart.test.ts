import { afterEach, describe, expect, it } from "vite-plus/test";
import "../../src/web/financial-chart/element.ts";
import type { AngaFinancialChart } from "../../src/web/financial-chart/element.ts";
import { createFakeBridge, financialBars } from "../fixtures/financial-chart.ts";
import { cleanup, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

const pendingEngine = () => new Promise<never>(() => {});

const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 0);
  });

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
});
