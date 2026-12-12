/**
 * Fixtures and a fake chart API for `anga-financial-chart`.
 *
 * happy-dom has no canvas, so unit and component tests never instantiate the
 * real library. The fake records exactly the calls the runtime makes.
 */

import type { EngineBridge } from "../../src/web/financial-chart/engine.ts";
import type {
  EngineChart,
  EngineCrosshairParam,
  EngineModules,
  EngineSeries,
  SeriesMarkersApi,
} from "../../src/web/financial-chart/runtime.ts";
import type { Candle } from "../../src/web/financial-chart/types.ts";
import { candles } from "./chart-data.ts";

export interface FakeProjection {
  timeToX(time: number): number | null;
  xToTime(x: number): unknown;
  priceToY(price: number): number | null;
  yToPrice(y: number): number | null;
}

export interface FakeSeries extends EngineSeries {
  kind: string;
  paneIndex: number;
  dataSets: unknown[][];
  updates: unknown[];
  options: Record<string, unknown>[];
  priceLines: Record<string, unknown>[];
  primitives: unknown[];
  removed: boolean;
  scaleOptions: Record<string, unknown>[];
}

export interface FakeTimeScale {
  fitCount: number;
  visibleRanges: { from: number; to: number }[];
  handlers: Array<(range: { from: unknown; to: unknown } | null) => void>;
  unsubscribed: Array<(range: { from: unknown; to: unknown } | null) => void>;
}

export interface FakeChart extends EngineChart {
  series: FakeSeries[];
  crosshairHandlers: Array<(param: EngineCrosshairParam) => void>;
  clickHandlers: Array<(param: EngineCrosshairParam) => void>;
  appliedOptions: Record<string, unknown>[];
  removed: boolean;
  resized: Array<{ width: number; height: number }>;
  paneHeights: Array<{ index: number; height: number }>;
  projection: FakeProjection;
  scale: FakeTimeScale;
}

export interface FakeMarkersApi extends SeriesMarkersApi {
  markerSets: unknown[][];
  detachCount: number;
}

export interface FakeA11y {
  detachCount: number;
  refreshCount: number;
  options: Record<string, unknown> | null;
  applyOptionsCalls: Record<string, unknown>[];
  detach(): void;
  refresh(): void;
  applyOptions(options: Record<string, unknown>): void;
}

export interface FakeBridge extends EngineBridge {
  chart: FakeChart;
  a11y: FakeA11y;
  markers: FakeMarkersApi;
}

function fakeSeries(kind: string, paneIndex: number, projection: FakeProjection): FakeSeries {
  const series: FakeSeries = {
    kind,
    paneIndex,
    dataSets: [],
    updates: [],
    options: [],
    priceLines: [],
    primitives: [],
    removed: false,
    scaleOptions: [],
    setData(data) {
      series.dataSets.push([...data]);
    },
    update(data) {
      series.updates.push(data);
    },
    applyOptions(options) {
      series.options.push({ ...options });
    },
    createPriceLine(options) {
      const spec = { ...options };
      series.priceLines.push(spec);
      return spec;
    },
    removePriceLine(line) {
      const index = series.priceLines.indexOf(line as Record<string, unknown>);
      if (index >= 0) series.priceLines.splice(index, 1);
    },
    attachPrimitive(primitive) {
      series.primitives.push(primitive);
    },
    detachPrimitive(primitive) {
      const index = series.primitives.indexOf(primitive);
      if (index >= 0) series.primitives.splice(index, 1);
    },
    priceScale() {
      return {
        applyOptions(options) {
          series.scaleOptions.push({ ...options });
        },
      };
    },
    priceToCoordinate(price) {
      return projection.priceToY(price);
    },
    coordinateToPrice(coordinate) {
      return projection.yToPrice(coordinate);
    },
  };
  return series;
}

export const defaultProjection: FakeProjection = {
  timeToX(time) {
    return Number.isFinite(time) ? (time - 1_767_000_000) / 60 : null;
  },
  xToTime(x) {
    return 1_767_000_000 + Math.round(x) * 60;
  },
  priceToY(price) {
    return 400 - price * 2;
  },
  yToPrice(y) {
    return (400 - y) / 2;
  },
};

export function createFakeChart(projection: FakeProjection = defaultProjection): FakeChart {
  const scale: FakeTimeScale = {
    fitCount: 0,
    visibleRanges: [],
    handlers: [],
    unsubscribed: [],
  };

  const chart: FakeChart = {
    series: [],
    crosshairHandlers: [],
    clickHandlers: [],
    appliedOptions: [],
    removed: false,
    resized: [],
    paneHeights: [],
    projection,
    scale,
    addSeries(definition, options, paneIndex = 0) {
      const kind = (definition as { kind?: string }).kind ?? "unknown";
      const series = fakeSeries(kind, paneIndex, projection);
      if (options) series.options.push({ ...options });
      chart.series.push(series);
      return series;
    },
    removeSeries(series) {
      (series as FakeSeries).removed = true;
    },
    applyOptions(options) {
      chart.appliedOptions.push({ ...options });
    },
    resize(width, height) {
      chart.resized.push({ width, height });
    },
    remove() {
      chart.removed = true;
    },
    timeScale() {
      return {
        fitContent() {
          scale.fitCount += 1;
        },
        setVisibleRange(range) {
          scale.visibleRanges.push({ from: range.from, to: range.to });
        },
        getVisibleRange() {
          const last = scale.visibleRanges.at(-1);
          return last ?? null;
        },
        timeToCoordinate(time) {
          return projection.timeToX(time as number);
        },
        coordinateToTime(x) {
          return projection.xToTime(x);
        },
        subscribeVisibleTimeRangeChange(handler) {
          scale.handlers.push(handler);
        },
        unsubscribeVisibleTimeRangeChange(handler) {
          scale.unsubscribed.push(handler);
        },
      };
    },
    subscribeCrosshairMove(handler) {
      chart.crosshairHandlers.push(handler);
    },
    unsubscribeCrosshairMove(handler) {
      chart.crosshairHandlers = chart.crosshairHandlers.filter((item) => item !== handler);
    },
    subscribeClick(handler) {
      chart.clickHandlers.push(handler);
    },
    unsubscribeClick(handler) {
      chart.clickHandlers = chart.clickHandlers.filter((item) => item !== handler);
    },
    panes() {
      return Array.from({ length: 8 }, (_, index) => ({
        setHeight(height: number) {
          chart.paneHeights.push({ index, height });
        },
      }));
    },
    paneSize() {
      return { width: 800, height: 400 };
    },
    takeScreenshot() {
      return { toDataURL: () => "data:image/png;base64,FAKE" };
    },
  };

  return chart;
}

export function createFakeModules(): {
  modules: EngineModules;
  markers: FakeMarkersApi;
  onA11y: (options: Record<string, unknown>) => FakeA11y;
} {
  const markers: FakeMarkersApi = {
    markerSets: [],
    detachCount: 0,
    setMarkers(next) {
      markers.markerSets.push([...next]);
    },
    detach() {
      markers.detachCount += 1;
    },
  };

  let a11y: FakeA11y | null = null;
  const onA11y = (options: Record<string, unknown>): FakeA11y => {
    a11y = {
      detachCount: 0,
      refreshCount: 0,
      options,
      applyOptionsCalls: [],
      detach() {
        a11y!.detachCount += 1;
      },
      refresh() {
        a11y!.refreshCount += 1;
      },
      applyOptions(next) {
        a11y!.applyOptionsCalls.push({ ...next });
      },
    };
    return a11y;
  };

  const modules: EngineModules = {
    createChart: () => createFakeChart(),
    CandlestickSeries: { kind: "candlestick" },
    LineSeries: { kind: "line" },
    HistogramSeries: { kind: "histogram" },
    createSeriesMarkers: (_series, initial = []) => {
      markers.markerSets.push([...initial]);
      return markers;
    },
    addAccessibilityPlugin: (_chart, options) => onA11y(options),
  };

  return { modules, markers, onA11y };
}

export function createFakeBridge(projection: FakeProjection = defaultProjection): FakeBridge {
  const chart = createFakeChart(projection);
  const { modules, markers } = createFakeModules();
  const a11y = {
    detachCount: 0,
    refreshCount: 0,
    options: {} as Record<string, unknown> | null,
    applyOptionsCalls: [] as Record<string, unknown>[],
    detach() {
      a11y.detachCount += 1;
    },
    refresh() {
      a11y.refreshCount += 1;
    },
    applyOptions(options: Record<string, unknown>) {
      a11y.applyOptionsCalls.push({ ...options });
    },
  };
  return { chart, modules, a11y, markers };
}

/** Deterministic bars for unit tests. */
export function financialBars(count = 12): Candle[] {
  return candles(count, Date.UTC(2026, 0, 5, 9, 30) / 1000, 7, 60);
}

const fixtureBars = financialBars(12);

/** Manifest fixture. Shared registry files add this through `fixtures/index.ts`. */
export const financialChartFixture = {
  bars: fixtureBars,
  overlays: [{ id: "sma", kind: "sma", period: 3 }],
  comparisons: [
    {
      id: "benchmark",
      name: "Benchmark",
      data: fixtureBars.map((bar) => ({ time: bar.time, value: bar.close })),
    },
  ],
  panes: [{ id: "rsi", period: 5 }, { id: "macd" }],
  drawings: [
    {
      id: "resistance",
      type: "horizontal",
      points: [{ time: fixtureBars[0].time, price: 101 }],
      label: "Resistance",
    },
  ],
  markers: [
    {
      time: fixtureBars[3].time,
      position: "belowBar",
      shape: "arrowUp",
      text: "Buy",
    },
  ],
  range: "1M",
  label: "Price",
  height: 320,
  locale: "en-US",
  timeZone: "UTC",
  priceFormat: { type: "price", precision: 2 },
  scale: "normal",
  volume: { visible: true, pane: false },
  crosshair: { mode: "normal", vertLine: true, horzLine: true },
  loading: false,
  live: false,
  editable: false,
};
