import { afterEach, describe, expect, it } from "vite-plus/test";
import { AngaFinancialChart } from "../../../src/web/financial-chart/element.ts";
import { financialChartManifest } from "../../../src/web/financial-chart/manifest.ts";
import {
  defaultRuntimeConfig,
  FinancialChartRuntime,
} from "../../../src/web/financial-chart/runtime.ts";
import type { FinancialRuntimeConfig } from "../../../src/web/financial-chart/runtime.ts";
import {
  accessibilityOptions,
  loadEngineModules,
} from "../../../src/web/financial-chart/engine.ts";
import { chartOptions } from "../../../src/web/financial-chart/options.ts";
import {
  mapThemeTokens,
  normalizeColor,
  readTheme,
  resetColorCache,
} from "../../../src/web/financial-chart/theme.ts";
import {
  createFakeBridge,
  financialBars,
  type FakeBridge,
  type FakeSeries,
} from "../../fixtures/financial-chart.ts";
import type { DrawingPrimitiveFactory } from "../../../src/web/financial-chart/drawings.ts";

afterEach(() => {
  document.body.innerHTML = "";
});

function baseTheme() {
  return mapThemeTokens(() => "");
}

function seriesByKind(bridge: FakeBridge, kind: string): FakeSeries[] {
  return bridge.chart.series.filter((series) => series.kind === kind && !series.removed);
}

interface Harness {
  bridge: FakeBridge;
  runtime: FinancialChartRuntime;
  queue: Array<() => void>;
  events: Array<{ name: string; detail: unknown }>;
  streamed: { count: number };
  config: FinancialRuntimeConfig;
  bars: ReturnType<typeof financialBars>;
}

function harness(
  overrides: Partial<FinancialRuntimeConfig> = {},
  drawingFactory?: DrawingPrimitiveFactory,
): Harness {
  const bridge = createFakeBridge();
  const queue: Array<() => void> = [];
  const events: Array<{ name: string; detail: unknown }> = [];
  const streamed = { count: 0 };
  const bars = financialBars(24);
  const config: FinancialRuntimeConfig = {
    ...defaultRuntimeConfig,
    label: "Price",
    locale: "en-US",
    timeZone: "UTC",
    overlays: [{ id: "sma", kind: "sma", period: 3 }],
    comparisons: [
      {
        id: "bench",
        name: "Benchmark",
        data: bars.map((bar) => ({ time: bar.time, value: bar.close })),
      },
    ],
    panes: [{ id: "rsi", period: 5 }],
    drawings: [
      {
        id: "level",
        type: "horizontal",
        points: [{ time: bars[0].time, price: 100 }],
        label: "Level",
      },
    ],
    markers: [{ time: bars[2].time, position: "belowBar", shape: "arrowUp", text: "Buy" }],
    ...overrides,
  };
  const runtime = new FinancialChartRuntime({
    chart: bridge.chart,
    modules: bridge.modules,
    a11y: bridge.a11y,
    theme: baseTheme(),
    emit: (name, detail) => events.push({ name, detail }),
    schedule: (callback) => {
      queue.push(callback);
      return queue.length;
    },
    cancelSchedule: () => {},
    drawingFactory,
    onStreamed: () => {
      streamed.count += 1;
    },
  });
  runtime.start(config, bars, "1D");
  return { bridge, runtime, queue, events, streamed, config, bars };
}

describe("financial chart runtime", () => {
  it("creates the price, volume, overlay, comparison and pane series", () => {
    const { bridge, config } = harness();
    const candles = seriesByKind(bridge, "candlestick");
    expect(candles).toHaveLength(1);
    expect(candles[0].dataSets[0]).toHaveLength(24);
    expect(candles[0].dataSets[0][0]).toMatchObject({
      time: financialBars(24)[0].time,
      close: financialBars(24)[0].close,
    });

    const histograms = seriesByKind(bridge, "histogram");
    expect(histograms.length).toBeGreaterThanOrEqual(1);
    expect(seriesByKind(bridge, "line")).toHaveLength(3);
    expect(candles[0].priceLines).toHaveLength(1);
    expect(candles[0].priceLines[0]).toMatchObject({ price: 100, title: "Level" });
    expect(bridge.markers.markerSets[0]).toHaveLength(1);
    expect(config.label).toBe("Price");
  });

  it("applies a range preset through the shared window maths", () => {
    const { bridge, runtime, events } = harness();
    expect(bridge.chart.scale.visibleRanges).toHaveLength(1);
    events.length = 0;

    runtime.applyRange("1D");
    expect(bridge.chart.scale.visibleRanges).toHaveLength(2);
    expect(bridge.chart.scale.visibleRanges[1].to).toBe(financialBars(24)[23].time);
    expect(events.some((event) => event.name === "range-change")).toBe(true);
  });

  it("coalesces streaming appends into one frame and applies every new tail bar", () => {
    const { bridge, runtime, queue, streamed } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    const volume = seriesByKind(bridge, "histogram")[0];
    const last = financialBars(24)[23];
    const first = { ...last, time: last.time + 60, close: last.close + 1 };
    const second = { ...last, time: last.time + 120, close: last.close + 2 };

    runtime.appendBar(first);
    runtime.appendBar(second);
    expect(queue).toHaveLength(1);
    expect(candles.updates).toHaveLength(0);

    queue.shift()!();
    expect(candles.updates.map((point) => (point as { time: number }).time)).toEqual([
      first.time,
      second.time,
    ]);
    expect(candles.updates[1]).toMatchObject({ time: second.time, close: second.close });
    expect(volume.updates).toHaveLength(2);
    expect(streamed.count).toBe(1);
  });

  it("resets when a bar arrives out of order", () => {
    const { bridge, runtime, queue } = harness();
    const last = financialBars(24)[23];
    runtime.appendBar({ ...last, time: last.time - 30, close: last.close + 1 });
    expect(queue).toHaveLength(1);
    const candles = seriesByKind(bridge, "candlestick")[0];
    expect(candles.updates).toHaveLength(0);
    queue.shift()!();
    const rebuilt = seriesByKind(bridge, "candlestick")[0];
    expect(rebuilt).not.toBe(candles);
    expect(rebuilt.dataSets.at(-1)).toHaveLength(25);
  });

  it("resets when a non-tail bar is updated", () => {
    const { bridge, runtime, queue } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    const middle = financialBars(24)[5];
    runtime.updateBar({ ...middle, close: middle.close + 5 });
    queue.shift()!();
    const rebuilt = seriesByKind(bridge, "candlestick")[0];
    expect(rebuilt.dataSets[0][5]).toMatchObject({ close: middle.close + 5 });
    expect(candles.updates).toHaveLength(0);
  });

  it("does not call applyOptions or refresh unrelated series on a streaming tick", () => {
    const { bridge, runtime, queue, config } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    const overlay = seriesByKind(bridge, "line")[0];
    const last = financialBars(24)[23];
    const optionsBefore = candles.options.length;
    const overlayOptionsBefore = overlay.options.length;
    const overlayDataBefore = overlay.dataSets.length;

    const bars = runtime.appendBar({ ...last, time: last.time + 60, close: last.close + 1 });
    queue.shift()!();
    runtime.sync(config, bars);

    expect(candles.options).toHaveLength(optionsBefore);
    expect(overlay.options).toHaveLength(overlayOptionsBefore);
    expect(overlay.dataSets.length).toBe(overlayDataBefore + 1);
  });

  it("updates an existing bar in place and keeps one frame", () => {
    const { bridge, runtime, queue } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    const last = financialBars(24)[23];
    runtime.updateBar({ ...last, close: last.close + 5 });
    expect(queue).toHaveLength(1);
    queue.shift()!();
    expect(candles.updates.at(-1)).toMatchObject({ time: last.time, close: last.close + 5 });
  });

  it("replaces the whole data set without scheduling a frame", () => {
    const { bridge, runtime, queue } = harness();
    const next = financialBars(6);
    runtime.setBars(next);
    expect(queue).toHaveLength(0);
    const candles = seriesByKind(bridge, "candlestick")[0];
    expect(candles.dataSets.at(-1)).toHaveLength(6);
    expect(candles.dataSets.at(-1)![0]).toMatchObject({ time: next[0].time });
  });

  it("uses a volume overlay by default and a real pane when asked", () => {
    const overlay = harness({ volume: { visible: true, pane: false }, panes: [] });
    const overlayVolume = seriesByKind(overlay.bridge, "histogram")[0];
    expect(overlayVolume.paneIndex).toBe(0);
    expect(overlayVolume.options[0]).toMatchObject({ priceScaleId: "volume" });
    expect(overlayVolume.scaleOptions[0]).toMatchObject({ scaleMargins: { top: 0.8 } });

    const pane = harness({ volume: { visible: true, pane: true }, panes: [] });
    const paneVolume = seriesByKind(pane.bridge, "histogram")[0];
    expect(paneVolume.paneIndex).toBe(1);
    expect(paneVolume.options[0]).toMatchObject({ priceScaleId: "right" });
  });

  it("removes indicator panes when the pane spec is removed", () => {
    const { bridge, runtime, bars, config } = harness({
      panes: [{ id: "rsi", period: 5 }, { id: "macd" }],
    });
    expect(seriesByKind(bridge, "line").length).toBe(5);
    expect(seriesByKind(bridge, "histogram").length).toBe(2);
    runtime.sync({ ...config, panes: [] }, bars);
    expect(seriesByKind(bridge, "line").length).toBe(2);
    expect(seriesByKind(bridge, "histogram").length).toBe(1);
  });

  it("rebuilds from the tail when bars are popped", () => {
    const { bridge, runtime, queue } = harness();
    runtime.popBars(2);
    expect(queue).toHaveLength(1);
    queue.shift()!();
    const candles = seriesByKind(bridge, "candlestick")[0];
    expect(candles.dataSets.at(-1)).toHaveLength(22);
  });

  it("keeps horizontal drawings as price lines", () => {
    const { bridge, runtime } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    runtime.addDrawing({
      id: "second",
      type: "horizontal",
      points: [{ time: financialBars(1)[0].time, price: 99 }],
      color: "#ff0000",
      label: "Support",
    });
    expect(candles.priceLines).toHaveLength(2);
    expect(candles.priceLines[1]).toMatchObject({ price: 99, color: "#ff0000" });
  });

  it("updates and removes horizontal price lines", () => {
    const { bridge, runtime, events } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    runtime.updateDrawing({
      id: "level",
      type: "horizontal",
      points: [{ time: financialBars(1)[0].time, price: 102 }],
      label: "Resistance",
    });
    expect(candles.priceLines).toHaveLength(1);
    expect(candles.priceLines[0]).toMatchObject({ price: 102, title: "Resistance" });
    expect(events.some((event) => event.name === "drawing-change")).toBe(true);

    runtime.removeDrawing("level");
    expect(candles.priceLines).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({
      name: "drawing-change",
      detail: { action: "delete" },
    });
  });

  it("ignores setDrawingTool until editing is enabled", () => {
    const { bridge, runtime } = harness();
    runtime.setDrawingTool("fib");
    expect(runtime.getDrawingTool()).toBeNull();
    expect(bridge.chart.appliedOptions.at(-1) ?? {}).not.toMatchObject({ handleScroll: false });

    runtime.setEditable(true);
    runtime.setDrawingTool("fib");
    expect(runtime.getDrawingTool()).toBe("fib");
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: false,
      handleScale: false,
    });

    runtime.setEditable(false);
    expect(runtime.getDrawingTool()).toBeNull();
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
  });

  it("cancels the tool, draft, drag and selection when editing is disabled", () => {
    const { bridge, runtime, events } = harness();
    runtime.setEditable(true);
    runtime.selectDrawing("level");
    runtime.setDrawingTool("trendline");
    expect(runtime.pointerDown(120, 200)).toBe(true);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({ handleScroll: false });

    events.length = 0;
    runtime.setEditable(false);
    expect(runtime.getDrawingTool()).toBeNull();
    expect(runtime.getSelectedDrawingId()).toBeNull();
    expect(runtime.pointerUp()).toBe(false);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
    expect(runtime.getDrawings()).toHaveLength(1);
  });

  it("restores panning when a drag gesture throws", () => {
    const { bridge, runtime } = harness({
      drawings: [
        {
          id: "trend",
          type: "trendline",
          points: [
            { time: 1_767_006_000, price: 100 },
            { time: 1_767_006_600, price: 104 },
          ],
        },
      ],
    });
    runtime.setEditable(true);
    const start = { x: 100, y: 200 };
    expect(runtime.pointerDown(start.x, start.y)).toBe(true);
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({ handleScroll: false });

    const candle = seriesByKind(bridge, "candlestick")[0];
    candle.coordinateToPrice = () => {
      throw new Error("mapper failed");
    };
    expect(runtime.pointerMove(start.x + 10, start.y)).toBe("");
    expect(bridge.chart.appliedOptions.at(-1)).toMatchObject({
      handleScroll: true,
      handleScale: true,
    });
    expect(runtime.getDrawings()[0].points[0].price).toBe(100);
  });

  it("rejects invalid drawings and makes repeated mutations idempotent", () => {
    const { runtime, events } = harness();
    events.length = 0;
    const before = runtime.getDrawings().length;

    expect(
      runtime.addDrawing({
        id: "bad",
        type: "trendline",
        points: [
          { time: NaN, price: 100 },
          { time: financialBars(2)[1].time, price: 101 },
        ],
      }),
    ).toHaveLength(before);
    expect(
      runtime.addDrawing({
        id: "short",
        type: "fib",
        points: [{ time: financialBars(1)[0].time, price: 100 }],
      }),
    ).toHaveLength(before);
    expect(events).toHaveLength(0);

    const level = {
      id: "level",
      type: "horizontal" as const,
      points: [{ time: financialBars(1)[0].time, price: 105 }],
      label: "Replaced",
      width: 9,
    };
    expect(runtime.addDrawing(level)).toHaveLength(before);
    expect(events.at(-1)).toMatchObject({
      name: "drawing-change",
      detail: { action: "update" },
    });
    expect(runtime.getDrawings()[0]).toMatchObject({ label: "Replaced", width: 4 });
    expect(runtime.getDrawings()[0].points).toHaveLength(1);

    events.length = 0;
    const updated = {
      ...level,
      points: [{ time: financialBars(1)[0].time, price: 106 }],
    };
    runtime.updateDrawing(updated);
    expect(events).toHaveLength(1);
    runtime.updateDrawing(updated);
    expect(events).toHaveLength(1);
    expect(runtime.updateDrawing({ ...updated, id: "missing" })).toHaveLength(before);
    expect(runtime.removeDrawing("missing")).toHaveLength(before);
    expect(events).toHaveLength(1);
  });

  it("emits drawing-change select and deletes the selected drawing", () => {
    const { runtime, events } = harness();
    events.length = 0;
    expect(runtime.selectDrawing("level")).toBe(true);
    expect(events.at(-1)).toMatchObject({
      name: "drawing-change",
      detail: { action: "select" },
    });
    expect(runtime.selectDrawing("missing")).toBe(false);
    expect(runtime.getSelectedDrawingId()).toBe("level");

    expect(runtime.deleteSelectedDrawing()).toBe(true);
    expect(runtime.getDrawings()).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({
      name: "drawing-change",
      detail: { action: "delete" },
    });
    expect(runtime.deleteSelectedDrawing()).toBe(false);
  });

  it("re-resolves drawing coordinates on range, stream, theme and pan changes", () => {
    let refreshes = 0;
    const bars = financialBars(24);
    const { runtime, bridge, config, queue } = harness(
      {
        drawings: [
          {
            id: "trend",
            type: "trendline",
            points: [
              { time: bars[2].time, price: 100 },
              { time: bars[8].time, price: 104 },
            ],
          },
        ],
      },
      () => ({
        refresh() {
          refreshes += 1;
        },
      }),
    );

    const base = refreshes;
    runtime.applyRange("1M");
    expect(refreshes).toBeGreaterThan(base);
    expect(runtime.getDrawings()).toHaveLength(1);

    const afterRange = refreshes;
    bridge.chart.scale.handlers[0]?.({ from: bars[0].time, to: bars[3].time });
    expect(refreshes).toBeGreaterThan(afterRange);
    expect(runtime.getDrawings()[0].points[0].price).toBe(100);

    const afterPan = refreshes;
    runtime.setTheme({ ...baseTheme(), levelColor: "rgb(1, 2, 3)" });
    expect(refreshes).toBeGreaterThan(afterPan);

    const afterTheme = refreshes;
    const last = bars[bars.length - 1];
    runtime.appendBar({ ...last, time: last.time + 60, close: last.close + 1 });
    queue.shift()!();
    expect(refreshes).toBeGreaterThan(afterTheme);
    expect(runtime.getDrawings()).toHaveLength(1);

    runtime.popBars(1);
    queue.shift()!();
    expect(runtime.getDrawings()).toHaveLength(1);
    expect(runtime.getDrawings()[0].points[0].price).toBe(100);

    runtime.setBars(financialBars(6));
    expect(runtime.getDrawings()).toHaveLength(1);
    expect(config.drawings).toHaveLength(1);
  });

  it("attaches one primitive for every trendline and Fibonacci drawing", () => {
    const { bridge, runtime } = harness();
    const candles = seriesByKind(bridge, "candlestick")[0];
    runtime.addDrawing({
      id: "trend",
      type: "trendline",
      points: [
        { time: financialBars(2)[0].time, price: 100 },
        { time: financialBars(2)[1].time, price: 102 },
      ],
    });
    runtime.addDrawing({
      id: "fib",
      type: "fib",
      points: [
        { time: financialBars(2)[0].time, price: 100 },
        { time: financialBars(2)[1].time, price: 104 },
      ],
    });
    expect(candles.priceLines).toHaveLength(1);
    expect(candles.primitives).toHaveLength(1);
  });

  it("uses a supplied primitive factory for vector drawings", () => {
    const bridge = createFakeBridge();
    const bars = financialBars(12);
    const primitive = { refresh() {}, setHovered() {} };
    const runtime = new FinancialChartRuntime({
      chart: bridge.chart,
      modules: bridge.modules,
      a11y: bridge.a11y,
      theme: baseTheme(),
      drawingFactory: () => primitive,
    });
    const config: FinancialRuntimeConfig = {
      ...defaultRuntimeConfig,
      panes: [],
      drawings: [
        {
          id: "trend",
          type: "trendline",
          points: [
            { time: bars[0].time, price: 100 },
            { time: bars[1].time, price: 102 },
          ],
        },
      ],
    };
    runtime.start(config, bars);
    const candles = seriesByKind(bridge, "candlestick")[0];
    expect(candles.primitives).toEqual([primitive]);
    runtime.setBars(financialBars(6));
    const rebuilt = seriesByKind(bridge, "candlestick")[0];
    expect(rebuilt.primitives).toEqual([primitive]);
    expect(runtime.getDrawings()).toHaveLength(1);
  });

  it("applies pane heights on the following frame", () => {
    const { bridge, queue } = harness({
      volume: { visible: true, pane: true, height: 70 },
      panes: [{ id: "rsi", period: 5, height: 90 }],
    });
    bridge.chart.paneHeights.length = 0;
    expect(queue.length).toBeGreaterThanOrEqual(1);
    queue.shift()!();
    expect(bridge.chart.paneHeights).toEqual(
      expect.arrayContaining([
        { index: 1, height: 70 },
        { index: 2, height: 90 },
      ]),
    );
  });

  it("survives a chart without a pane API", () => {
    const withoutApi = harness({ panes: [{ id: "rsi", height: 90 }] });
    withoutApi.bridge.chart.panes = undefined;
    expect(() => withoutApi.queue.shift()!()).not.toThrow();

    const withoutSetHeight = harness({ panes: [{ id: "rsi", height: 90 }] });
    withoutSetHeight.bridge.chart.panes = () => [{}];
    expect(() => withoutSetHeight.queue.shift()!()).not.toThrow();
  });

  it("uses a separate price scale for comparisons", () => {
    const { bridge } = harness();
    const comparison = seriesByKind(bridge, "line").find(
      (series) => series.options[0]?.priceScaleId === "left",
    );
    expect(comparison).toBeTruthy();
    expect(comparison!.options[0]?.priceScaleId).toBe("left");
  });

  it("keeps an empty comparison series without range coupling", () => {
    const { bridge, runtime } = harness({
      comparisons: [{ id: "empty", name: "Empty", data: [] }],
    });
    const comparison = seriesByKind(bridge, "line").find(
      (series) => series.options[0]?.priceScaleId === "left",
    );
    expect(comparison!.dataSets[0]).toEqual([]);
    const before = comparison!.dataSets.length;
    runtime.applyRange("1M");
    expect(comparison!.dataSets).toHaveLength(before);
  });

  it("falls back to fitContent when a preset needs fewer than two bars", () => {
    const { bridge, runtime, events } = harness();
    runtime.setBars(financialBars(1));
    events.length = 0;
    runtime.applyRange("1D");
    expect(bridge.chart.scale.fitCount).toBeGreaterThanOrEqual(1);
    expect(events.some((event) => event.name === "range-change")).toBe(true);
  });

  it("detaches the plugin, unsubscribes and removes the chart", () => {
    const { bridge, runtime } = harness();
    runtime.dispose();
    expect(bridge.a11y.detachCount).toBe(1);
    expect(bridge.chart.crosshairHandlers).toHaveLength(0);
    expect(bridge.chart.clickHandlers).toHaveLength(0);
    expect(bridge.chart.scale.unsubscribed).toHaveLength(1);
    expect(bridge.chart.removed).toBe(true);
    expect(bridge.chart.series.every((series) => series.removed)).toBe(true);
    expect(() => runtime.dispose()).not.toThrow();
  });

  it("returns a screenshot data URL when the chart supports it", () => {
    const { runtime } = harness();
    expect(runtime.screenshot()).toBe("data:image/png;base64,FAKE");
  });

  it("forwards label and theme changes to the accessibility plugin", () => {
    const { bridge, runtime, config, bars } = harness();
    runtime.sync({ ...config, label: "Renamed" }, bars);
    expect(bridge.a11y.applyOptionsCalls).toContainEqual({ chartTitle: "Renamed" });

    const theme = { ...baseTheme(), accentColor: "rgb(4, 5, 6)", upColor: "rgb(9, 9, 9)" };
    runtime.setTheme(theme);
    expect(bridge.a11y.applyOptionsCalls).toContainEqual({ focusIndicatorColor: "rgb(4, 5, 6)" });
    expect(bridge.markers.markerSets.at(-1)?.[0]).toMatchObject({ color: "rgb(4, 5, 6)" });
    const volume = seriesByKind(bridge, "histogram")[0];
    const lastPoint = volume.dataSets.at(-1)?.[0] as { color: string };
    expect([theme.upColor, theme.downColor]).toContain(lastPoint.color);
  });

  it("updates pane guide colours on a theme change", () => {
    const { bridge, runtime } = harness();
    const rsi = seriesByKind(bridge, "line").find((series) =>
      series.priceLines.some((line) => (line as { price?: number }).price === 70),
    );
    expect(rsi).toBeTruthy();
    const before = rsi!.priceLines.filter(
      (line) => (line as { title?: string }).title === "70",
    ).length;
    runtime.setTheme({ ...baseTheme(), downColor: "rgb(7, 8, 9)" });
    const after = rsi!.priceLines.filter((line) => (line as { title?: string }).title === "70");
    expect(after).toHaveLength(before);
    expect((after[0] as { color?: string }).color).toBe("rgb(7, 8, 9)");
  });
});

describe("financial chart theme and options", () => {
  it("maps tokens to chart options and keeps the attribution logo", () => {
    const theme = mapThemeTokens((token, fallback) => {
      if (token === "--anga-chart-up") return "oklch(0.7 0.1 150)";
      if (token === "--anga-chart-bg") return "color-mix(in oklch, white, black)";
      return fallback;
    });
    const options = chartOptions({
      theme,
      locale: "en-US",
      timeZone: "UTC",
      height: 280,
      crosshair: { mode: "magnet" },
    });
    const layout = options.layout as Record<string, unknown>;
    expect(layout.attributionLogo).toBe(true);
    expect(layout.fontSize).toBe(theme.fontSize);
    expect(options.height).toBe(280);
    expect((options.rightPriceScale as Record<string, unknown>).borderColor).toBe(
      theme.borderColor,
    );
    expect((options.crosshair as Record<string, unknown>).mode).toBe(1);
  });

  it("normalises oklch through a 1x1 canvas", () => {
    resetColorCache();
    const context = {
      fillStyle: "",
      clearRect() {},
      fillRect() {},
      getImageData() {
        return { data: new Uint8ClampedArray([10, 20, 30, 128]) };
      },
    };
    const doc = {
      createElement: () => ({ getContext: () => context }),
    } as unknown as Document;

    expect(normalizeColor("oklch(0.5 0.1 20)", doc)).toBe("rgba(10, 20, 30, 0.502)");
    expect(normalizeColor("color-mix(in oklch, red, blue)", doc)).toBe("rgba(10, 20, 30, 0.502)");
  });

  it("falls back to the raw colour when no canvas context exists", () => {
    resetColorCache();
    const doc = {
      createElement: () => ({ getContext: () => null }),
    } as unknown as Document;
    const value = "oklch(0.5 0.1 20)";
    expect(normalizeColor(value, doc)).toBe(value);
  });

  it("reads element tokens through getComputedStyle", () => {
    const element = document.createElement("div");
    element.style.setProperty("--anga-chart-up", "rgb(1, 2, 3)");
    document.body.append(element);
    const theme = readTheme(element, (value) => value);
    expect(theme.upColor).toBe("rgb(1, 2, 3)");
  });

  it("replaces unparsed modern colours with sRGB fallbacks", () => {
    const theme = readTheme(document.createElement("div"), (value) =>
      value.startsWith("oklch") ? value : "rgb(1, 2, 3)",
    );
    expect(theme.upColor).toBe("#1d8a4a");
    expect(theme.downColor).toBe("#c23333");
    expect(theme.accentColor).toBe("#25304a");
    expect(theme.series[0]).toBe("#25304a");
  });

  it("does not touch the document when normalisation has no document", () => {
    resetColorCache();
    expect(normalizeColor("oklch(0.5 0.1 20)", null)).toBe("oklch(0.5 0.1 20)");
  });

  it("resolves the drawing level token through oklch, color-mix and var", () => {
    resetColorCache();
    const context = {
      fillStyle: "",
      clearRect() {},
      fillRect() {},
      getImageData() {
        return { data: new Uint8ClampedArray([10, 20, 30, 255]) };
      },
    };
    const doc = {
      createElement: () => ({ getContext: () => context }),
    } as unknown as Document;

    const themed = readTheme(document.createElement("div"), (value) => normalizeColor(value, doc));
    expect(themed.levelColor).toBe("rgb(10, 20, 30)");

    const unfallback = readTheme(document.createElement("div"), (value) => value);
    expect(unfallback.levelColor).toBe("#25304a");

    const mixed = mapThemeTokens((token, fallback) =>
      token === "--anga-chart-level" ? "color-mix(in oklch, white, black)" : fallback,
    );
    expect(mixed.levelColor).toBe("color-mix(in oklch, white, black)");

    const variable = readTheme(document.createElement("div"), (value) =>
      value === "oklch(0.289 0.062 263.9)" ? "var(--anga-chart-level)" : value,
    );
    expect(variable.levelColor).toBe("#25304a");
  });

  it("memoises the dynamic engine import", async () => {
    const first = loadEngineModules();
    const second = loadEngineModules();
    expect(first).toBe(second);
    const modules = await first;
    expect(modules.CandlestickSeries).toBeTruthy();
    expect(modules.LineSeries).toBeTruthy();
    expect(modules.HistogramSeries).toBeTruthy();
  });

  it("builds the plugin options with a table cap and announcement mirror", () => {
    const onAnnounce = () => {};
    const options = accessibilityOptions({
      theme: baseTheme(),
      label: "Apple",
      locale: "en-US",
      timeZone: "UTC",
      height: 320,
      scale: "normal",
      crosshair: { mode: "normal" },
      onAnnounce,
    });
    expect(options.chartTitle).toBe("Apple");
    expect(options.tableMaxRows).toBe(30);
    expect(options.onAnnounce).toBe(onAnnounce);
    expect(options.showFocusIndicator).toBe(true);
    expect(options.dataUpdates).toEqual({ mode: "active" });
  });
});

describe("financial chart manifest contract", () => {
  const properties = AngaFinancialChart.properties as Record<
    string,
    { attribute?: string | false; reflect?: boolean; type?: { name?: string } }
  >;

  it("documents exactly the reactive properties", () => {
    expect(Object.keys(properties).sort()).toEqual(
      financialChartManifest.props.map((prop) => prop.name).sort(),
    );
    expect(properties.engineFactory).toBeUndefined();
    expect(properties.engineReady).toBeUndefined();
  });

  it("matches attribute, reflection and type metadata", () => {
    for (const raw of financialChartManifest.props) {
      const prop = raw as {
        name: string;
        type: string;
        attribute?: string | false;
        reflect?: boolean;
      };
      const lit = properties[prop.name];
      expect(lit, prop.name).toBeTruthy();
      expect(lit.attribute === false, `${prop.name} attribute`).toBe(prop.attribute === false);
      expect(Boolean(lit.reflect), `${prop.name} reflect`).toBe(Boolean(prop.reflect));
      const type = lit.type?.name?.toLowerCase();
      if (type) {
        expect(type, `${prop.name} type`).toBe(prop.type === "array" ? "array" : prop.type);
      }
    }
  });

  it("documents only tokens its styles use", () => {
    const styles = (AngaFinancialChart.styles as unknown as Array<{ cssText: string }>).map(
      (style) => style.cssText,
    );
    const used = new Set([...styles.join("\n").matchAll(/--anga-[a-z0-9-]+/g)].map((m) => m[0]));
    for (const token of financialChartManifest.tokens) {
      expect(used.has(token.name), token.name).toBe(true);
    }
  });

  it("keeps event names unique and React-safe", () => {
    const names = financialChartManifest.events.map((event) => event.name);
    const react = financialChartManifest.events.map((event) => event.react);
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(react).size).toBe(react.length);
    expect(names).toContain("engine-error");
    expect(names).toContain("drawing-change");
  });
});

describe("financial chart fallback", () => {
  it("shows the error, keeps the table and never throws", async () => {
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.bars = financialBars(4);
    const details: Array<{ message: string }> = [];
    element.addEventListener("engine-error", (event) => {
      details.push((event as CustomEvent<{ message: string }>).detail);
    });
    element.engineFactory = async () => {
      throw new Error("engine down");
    };

    document.body.append(element);
    await element.updateComplete;
    await element.engineReady;
    await element.updateComplete;

    const shadow = element.shadowRoot;
    expect(shadow).toBeTruthy();
    const error = shadow!.querySelector('[part="error"]') as HTMLElement;
    const table = shadow!.querySelector('[part="data-table"] table') as HTMLTableElement;
    expect(error.hidden).toBe(false);
    expect(error.textContent).toContain("engine down");
    expect(table.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(element.chart).toBeNull();
    expect(details).toEqual([{ message: "engine down" }]);
    element.remove();
  });

  it("renders the shell without a canvas or script in happy-dom", async () => {
    const element = document.createElement("anga-financial-chart") as AngaFinancialChart;
    element.label = "Apple";
    element.loading = true;
    element.bars = financialBars(2);
    element.engineFactory = () => new Promise(() => {});

    document.body.append(element);
    await element.updateComplete;

    const shadow = element.shadowRoot!;
    expect(shadow.querySelector('[part="root"]')?.getAttribute("aria-busy")).toBe("true");
    expect(shadow.querySelector('[part="canvas"]')).toBeTruthy();
    expect(shadow.querySelector('[part="canvas"] canvas')).toBeNull();
    expect(shadow.querySelector("script")).toBeNull();
    expect(shadow.querySelector('[part="fallback"]')?.textContent).toContain("Loading chart");
    expect(shadow.querySelector('[part="legend"]')?.textContent).toContain("Apple");
    expect(shadow.querySelector('[part="data-table"]')).toBeTruthy();
    expect(shadow.querySelectorAll('[part="data-table"] tbody tr')).toHaveLength(2);
    element.remove();
  });
});
