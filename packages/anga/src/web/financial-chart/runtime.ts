/**
 * Financial chart runtime.
 *
 * Owns the library chart and is deliberately injected with a narrow structural
 * API. The real adapter lives in `engine.ts`; tests supply a fake chart, which
 * is the only way to cover behaviour in a DOM without a canvas.
 */

import type {
  Candle,
  ChartRange,
  ComparisonSpec,
  Drawing,
  DrawingChangeDetail,
  DrawingPoint,
  OverlaySpec,
  PaneSpec,
  SeriesMarkerSpec,
} from "../chart/core/types.ts";
import { normalizeCandles } from "../chart/core/financial.ts";
import type { TimeRange } from "../chart/core/timesync.ts";
import {
  buildComparison,
  buildIndicatorPane,
  buildOverlay,
  lastVolumePoint,
  mapCandle,
  mapCandles,
  mapVolume,
  rangeFor,
  seriesColor,
  themeColors,
  timeToSeconds,
} from "./data.ts";
import type { BuiltPane, IndicatorColors, LinePoint, VolumePoint } from "./data.ts";
import {
  barTimeIndex,
  defaultDrawingPrimitiveFactory,
  horizontalPriceLine,
  hitTestLayouts,
  layoutDrawings,
  normalizeDrawing,
  normalizeDrawingList,
  sameDrawing,
} from "./drawings.ts";
import type {
  DrawingHit,
  DrawingLayout,
  DrawingMappers,
  DrawingOverlayOptions,
  DrawingPrimitiveFactory,
  DrawingPrimitiveLike,
} from "./drawings.ts";
import { chartOptions, priceFormatOptions, priceScaleOptions } from "./options.ts";
import { safeColor } from "./theme.ts";
import type { FinancialTheme } from "./theme.ts";
import type {
  FinancialCrosshairMoveDetail,
  FinancialCrosshairOptions,
  FinancialDrawingTool,
  FinancialPriceFormat,
  FinancialRangeChangeDetail,
  FinancialScaleMode,
  FinancialVisibleRangeDetail,
  FinancialVolumeOptions,
} from "./types.ts";

/* -------------------------------------------------------------------------- */
/* Library-shaped interfaces                                                   */
/* -------------------------------------------------------------------------- */

export interface EngineSeries {
  setData(data: readonly unknown[]): void;
  update(data: unknown): void;
  applyOptions(options: Record<string, unknown>): void;
  createPriceLine?(options: Record<string, unknown>): unknown;
  removePriceLine?(line: unknown): void;
  attachPrimitive?(primitive: unknown): void;
  detachPrimitive?(primitive: unknown): void;
  priceScale?(): { applyOptions(options: Record<string, unknown>): void };
  priceToCoordinate?(price: number): number | null;
  coordinateToPrice?(coordinate: number): number | null;
}

export interface EngineTimeScale {
  fitContent(): void;
  setVisibleRange(range: { from: number; to: number }): void;
  getVisibleRange?(): { from: unknown; to: unknown } | null;
  timeToCoordinate?(time: unknown): number | null;
  coordinateToTime?(coordinate: number): unknown;
  subscribeVisibleTimeRangeChange(
    handler: (range: { from: unknown; to: unknown } | null) => void,
  ): void;
  unsubscribeVisibleTimeRangeChange(
    handler: (range: { from: unknown; to: unknown } | null) => void,
  ): void;
}

export interface EnginePane {
  setHeight?(height: number): void;
  setStretchFactor?(factor: number): void;
}

export interface EngineCrosshairParam {
  time?: unknown;
  logical?: number;
  point?: { x: number; y: number };
  paneIndex?: number;
  seriesData: Map<EngineSeries, unknown>;
}

export interface EngineChart {
  addSeries(
    definition: unknown,
    options?: Record<string, unknown>,
    paneIndex?: number,
  ): EngineSeries;
  removeSeries(series: EngineSeries): void;
  applyOptions(options: Record<string, unknown>): void;
  resize(width: number, height: number): void;
  remove(): void;
  timeScale(): EngineTimeScale;
  subscribeCrosshairMove(handler: (param: EngineCrosshairParam) => void): void;
  unsubscribeCrosshairMove(handler: (param: EngineCrosshairParam) => void): void;
  subscribeClick(handler: (param: EngineCrosshairParam) => void): void;
  unsubscribeClick(handler: (param: EngineCrosshairParam) => void): void;
  /** Optional so a minimal fake can omit the programmatic crosshair. */
  setCrosshairPosition?(price: number, time: unknown, series: EngineSeries): void;
  clearCrosshairPosition?(): void;
  /** Optional so DOM shims and minimal fakes can omit pane geometry. */
  panes?(): EnginePane[];
  paneSize?(paneIndex?: number): { width: number; height: number };
  takeScreenshot?(): { toDataURL(type?: string): string } | null;
}

export interface SeriesMarkersApi {
  setMarkers(markers: readonly unknown[]): void;
  detach?(): void;
}

export interface AccessibilityController {
  detach(): void;
  refresh?(): void;
  applyOptions?(options: Record<string, unknown>): void;
}

export interface EngineModules {
  createChart: (container: HTMLElement, options: Record<string, unknown>) => EngineChart;
  CandlestickSeries: unknown;
  LineSeries: unknown;
  HistogramSeries: unknown;
  createSeriesMarkers?: (series: EngineSeries, markers: readonly unknown[]) => SeriesMarkersApi;
  addAccessibilityPlugin?: (
    chart: EngineChart,
    options: Record<string, unknown>,
  ) => AccessibilityController | null;
}

/* -------------------------------------------------------------------------- */
/* Runtime                                                                     */
/* -------------------------------------------------------------------------- */

export interface FinancialRuntimeConfig {
  label: string;
  locale: string;
  timeZone: string;
  height: number;
  priceFormat?: FinancialPriceFormat;
  scale: FinancialScaleMode;
  volume: FinancialVolumeOptions;
  crosshair: FinancialCrosshairOptions;
  overlays: readonly OverlaySpec[];
  comparisons: readonly ComparisonSpec[];
  panes: readonly PaneSpec[];
  drawings: readonly Drawing[];
  markers: readonly SeriesMarkerSpec[];
  live: boolean;
}

export const defaultRuntimeConfig: FinancialRuntimeConfig = {
  label: "Financial chart",
  locale: "",
  timeZone: "",
  height: 320,
  scale: "normal",
  volume: { visible: true, pane: false },
  crosshair: { mode: "normal" },
  overlays: [],
  comparisons: [],
  panes: [],
  drawings: [],
  markers: [],
  live: false,
};

export interface FinancialRuntimeOptions {
  chart: EngineChart;
  modules: EngineModules;
  a11y?: AccessibilityController | null;
  theme: FinancialTheme;
  emit?: (name: string, detail: unknown) => void;
  schedule?: (callback: () => void) => unknown;
  cancelSchedule?: (handle: unknown) => void;
  drawingFactory?: DrawingPrimitiveFactory;
  onStreamed?: (bars: readonly Candle[]) => void;
  onDrawingsChange?: (drawings: Drawing[], selectedId: string | null) => void;
}

interface OverlayEntry {
  series: EngineSeries;
  name: string;
}

interface PaneEntry {
  index: number;
  height?: number;
  series: Map<string, EngineSeries>;
  guides: unknown[];
}

type Pending = "none" | "update" | "reset";

function defaultSchedule(callback: () => void): unknown {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(() => callback());
  }
  return setTimeout(callback, 0);
}

function defaultCancel(handle: unknown): void {
  if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(handle as number);
  else clearTimeout(handle as ReturnType<typeof setTimeout>);
}

export class FinancialChartRuntime {
  readonly chart: EngineChart;

  private readonly modules: EngineModules;
  private readonly a11y: AccessibilityController | null;
  private readonly emit: (name: string, detail: unknown) => void;
  private readonly schedule: (callback: () => void) => unknown;
  private readonly cancelSchedule: (handle: unknown) => void;
  private readonly drawingFactory: DrawingPrimitiveFactory;
  private readonly onStreamed: ((bars: readonly Candle[]) => void) | undefined;
  private readonly onDrawingsChange:
    | ((drawings: Drawing[], selectedId: string | null) => void)
    | undefined;

  private theme: FinancialTheme;
  private config: FinancialRuntimeConfig = defaultRuntimeConfig;
  private colors: IndicatorColors;
  private bars: Candle[] = [];
  private lastBarsInput: readonly Candle[] | null = null;
  private lastOverlays: readonly OverlaySpec[] | null = null;
  private lastComparisons: readonly ComparisonSpec[] | null = null;
  private lastPanes: readonly PaneSpec[] | null = null;
  private lastVolumeKey = "";
  private lastDrawings: readonly Drawing[] | null = null;
  private lastDrawingsInput: readonly Drawing[] | null = null;
  private lastMarkers: readonly SeriesMarkerSpec[] | null = null;
  private lastOptionsKey = "";
  private lastPriceFormatKey = "";

  private started = false;
  private candleSeries: EngineSeries | null = null;
  private volumeSeries: EngineSeries | null = null;
  private volumePaneIndex: number | null = null;
  private volumePaneHeight: number | undefined;
  private overlays = new Map<string, OverlayEntry>();
  private comparisons = new Map<string, OverlayEntry>();
  private panes = new Map<string, PaneEntry>();
  private markersApi: SeriesMarkersApi | null = null;
  private priceLines = new Map<string, unknown[]>();
  private horizontalLineKeys = new Map<string, string>();
  private drawingPrimitive: DrawingPrimitiveLike | null = null;
  private selectedDrawingId: string | null = null;
  private hoveredDrawing: DrawingHit | null = null;
  private drawingTool: FinancialDrawingTool = null;
  private drawingDraft: Drawing | null = null;
  private drawingDrag: {
    id: string;
    part: DrawingHit["part"];
    origin: DrawingPoint;
    original: Drawing;
  } | null = null;
  private drawingEditable = false;
  private drawingSequence = 0;
  private interactionLocked = false;

  private pending: Pending = "none";
  private frame: unknown = null;
  private paneFrame: unknown = null;
  private tailUpdates = new Map<number, Candle>();

  private readonly handleCrosshair = (param: EngineCrosshairParam): void => {
    this.emit("crosshair-move", this.pointDetail(param));
  };

  private readonly handleClick = (param: EngineCrosshairParam): void => {
    this.emit("point-click", this.pointDetail(param));
  };

  private readonly handleVisibleRange = (range: { from: unknown; to: unknown } | null): void => {
    if (!range) return;
    const from = timeToSeconds(range.from);
    const to = timeToSeconds(range.to);
    if (from === null || to === null) return;
    const detail: FinancialVisibleRangeDetail = { from, to };
    this.emit("visible-range-change", detail);
    // Pan and zoom move the time axis, so every drawing coordinate re-resolves.
    this.drawingPrimitive?.refresh?.();
  };

  constructor(options: FinancialRuntimeOptions) {
    this.chart = options.chart;
    this.modules = options.modules;
    this.a11y = options.a11y ?? null;
    this.theme = options.theme;
    this.colors = themeColors(options.theme);
    this.emit = options.emit ?? (() => {});
    this.schedule = options.schedule ?? defaultSchedule;
    this.cancelSchedule = options.cancelSchedule ?? defaultCancel;
    this.drawingFactory = options.drawingFactory ?? defaultDrawingPrimitiveFactory;
    this.onStreamed = options.onStreamed;
    this.onDrawingsChange = options.onDrawingsChange;
  }

  /** Subscribe, apply the first configuration and paint the initial data. */
  start(config: FinancialRuntimeConfig, bars: readonly Candle[], initialRange?: ChartRange): void {
    if (this.started) return;
    this.started = true;
    const drawings = normalizeDrawingList(config.drawings);
    this.config = { ...config, drawings };
    this.lastOverlays = config.overlays;
    this.lastComparisons = config.comparisons;
    this.lastPanes = config.panes;
    this.lastVolumeKey = volumeKey(config.volume);
    this.lastDrawingsInput = config.drawings;
    this.lastDrawings = drawings;
    this.lastMarkers = config.markers;
    this.lastOptionsKey = optionsKey(config);
    this.lastPriceFormatKey = priceFormatKey(config.priceFormat);
    this.setBarsInternal(bars);
    this.rebuildSeries();
    this.chart.subscribeCrosshairMove(this.handleCrosshair);
    this.chart.subscribeClick(this.handleClick);
    this.chart.timeScale().subscribeVisibleTimeRangeChange(this.handleVisibleRange);
    if (initialRange) this.applyRange(initialRange, false);
  }

  /**
   * Cheap diff. Rebuilds series only when a structural input changed, and
   * touches chart options only when an option actually changed. A streaming
   * tick must not call `applyOptions` or `setData` for unrelated series.
   */
  sync(config: FinancialRuntimeConfig, bars: readonly Candle[]): void {
    if (!this.started) return;
    const previous = this.config;
    const drawings = this.adoptDrawings(config.drawings);
    const nextConfig: FinancialRuntimeConfig = { ...config, drawings };
    const nextOptionsKey = optionsKey(nextConfig);
    const nextPriceFormatKey = priceFormatKey(config.priceFormat);
    const optionsChanged = nextOptionsKey !== this.lastOptionsKey;
    const priceFormatChanged = nextPriceFormatKey !== this.lastPriceFormatKey;
    const labelChanged = config.label !== previous.label;
    const heightChanged = config.height !== previous.height;
    const structural =
      config.overlays !== this.lastOverlays ||
      config.comparisons !== this.lastComparisons ||
      config.panes !== this.lastPanes ||
      volumeKey(config.volume) !== this.lastVolumeKey;
    const barsChanged = bars !== this.lastBarsInput;

    this.config = nextConfig;

    if (barsChanged) this.setBarsInternal(bars);
    if (labelChanged) {
      this.a11y?.applyOptions?.({ chartTitle: config.label || undefined });
    }

    if (structural || barsChanged) {
      this.lastOverlays = config.overlays;
      this.lastComparisons = config.comparisons;
      this.lastPanes = config.panes;
      this.lastVolumeKey = volumeKey(config.volume);
      this.lastMarkers = config.markers;
      this.lastDrawings = drawings;
      this.lastOptionsKey = nextOptionsKey;
      this.lastPriceFormatKey = nextPriceFormatKey;
      this.rebuildSeries();
      return;
    }

    if (optionsChanged) {
      this.lastOptionsKey = nextOptionsKey;
      this.applyChartOptions();
      if (heightChanged) this.applyPaneHeights();
    }
    if (priceFormatChanged) {
      this.lastPriceFormatKey = nextPriceFormatKey;
      this.candleSeries?.applyOptions({
        priceFormat: priceFormatOptions(config.priceFormat),
      });
    }
    if (config.markers !== this.lastMarkers) {
      this.lastMarkers = config.markers;
      this.applyMarkers();
    }
    if (drawings !== this.lastDrawings) {
      this.lastDrawings = drawings;
      this.syncDrawings();
    }
  }

  /**
   * Normalise a host list once per new array reference. Repeated `sync` calls
   * with the same input reuse the stored drawings, so a streaming tick does no
   * drawing work.
   */
  private adoptDrawings(input: readonly Drawing[]): readonly Drawing[] {
    if (input === this.lastDrawingsInput) return this.config.drawings;
    this.lastDrawingsInput = input;
    return normalizeDrawingList(input);
  }

  /**
   * Replace the whole data set. A full `setData` keeps the table and the chart
   * in step for bulk changes; streaming helpers use `update` instead.
   */
  setBars(bars: readonly Candle[]): void {
    if (bars === this.lastBarsInput) return;
    this.setBarsInternal(bars);
    if (this.started) this.rebuildSeries();
  }

  appendBar(bar: Candle): Candle[] {
    this.bars = normalizeCandles([...this.bars, bar]);
    this.lastBarsInput = this.bars;
    this.queueStreaming(bar);
    return this.bars;
  }

  updateBar(bar: Candle): Candle[] {
    const existing = this.bars.findIndex((item) => item.time === bar.time);
    if (existing >= 0) {
      const next = [...this.bars];
      next[existing] = bar;
      this.bars = normalizeCandles(next);
    } else {
      this.bars = normalizeCandles([...this.bars, bar]);
    }
    this.lastBarsInput = this.bars;
    this.queueStreaming(bar);
    return this.bars;
  }

  popBars(count = 1): Candle[] {
    const remove = Math.max(0, Math.floor(count));
    this.bars = remove > 0 ? this.bars.slice(0, Math.max(0, this.bars.length - remove)) : this.bars;
    this.lastBarsInput = this.bars;
    this.tailUpdates.clear();
    this.pending = "reset";
    this.scheduleFlush();
    return this.bars;
  }

  /**
   * A library `update` may only touch the last bar. Anything earlier, including
   * an out-of-order append, needs the full-reset path.
   */
  private queueStreaming(bar: Candle): void {
    if (this.pending === "reset") return;
    const last = this.bars[this.bars.length - 1];
    if (!last || last.time !== bar.time) {
      this.tailUpdates.clear();
      this.pending = "reset";
      this.scheduleFlush();
      return;
    }
    this.tailUpdates.set(bar.time, bar);
    this.pending = "update";
    this.scheduleFlush();
  }

  private cancelPendingStream(): void {
    if (this.frame !== null) {
      this.cancelSchedule(this.frame);
      this.frame = null;
    }
    this.pending = "none";
    this.tailUpdates.clear();
  }

  /** Apply a range preset and emit `range-change` when it is user driven. */
  applyRange(range: ChartRange, report = true): void {
    if (!this.started) return;
    const window = rangeFor(range, this.bars);
    const timeScale = this.chart.timeScale();
    if (window) {
      timeScale.setVisibleRange({ from: window.from, to: window.to });
      if (report) {
        const detail: FinancialRangeChangeDetail = { range, from: window.from, to: window.to };
        this.emit("range-change", detail);
      }
    } else {
      timeScale.fitContent();
      if (report && this.bars.length > 0) {
        const from = this.bars[0].time;
        const to = this.bars[this.bars.length - 1].time;
        const detail: FinancialRangeChangeDetail = { range, from, to };
        this.emit("range-change", detail);
      }
    }
    this.drawingPrimitive?.refresh?.();
  }

  /**
   * Read the window the library currently shows, or null before mount.
   *
   * A library time value may be a number, a business day or a string, so it is
   * converted through the shared helper. A missing or inverted window is null.
   */
  getVisibleRange(): TimeRange | null {
    if (!this.started) return null;
    try {
      const range = this.chart.timeScale().getVisibleRange?.();
      if (!range) return null;
      const from = timeToSeconds(range.from);
      const to = timeToSeconds(range.to);
      if (from === null || to === null || from >= to) return null;
      return { from, to };
    } catch {
      return null;
    }
  }

  /**
   * Apply a window from a peer.
   *
   * The range is clamped to the first and last bar, so a peer cannot scroll this
   * chart into empty space. A range with no overlap is ignored. Missing engine,
   * non-finite values and inverted ranges are no-ops.
   */
  setVisibleRange(range: TimeRange): void {
    if (!this.started) return;
    if (!Number.isFinite(range.from) || !Number.isFinite(range.to)) return;
    if (range.from >= range.to) return;

    const first = this.bars[0]?.time;
    const last = this.bars[this.bars.length - 1]?.time;
    if (first === undefined || last === undefined) return;
    if (range.to <= first || range.from >= last) return;

    const from = Math.max(first, range.from);
    const to = Math.min(last, range.to);
    if (from >= to) return;

    try {
      this.chart.timeScale().setVisibleRange({ from, to });
    } catch {
      return;
    }
    this.drawingPrimitive?.refresh?.();
  }

  /**
   * Show or clear a crosshair from a peer chart.
   *
   * The price comes from the nearest bar close, because the library needs both
   * a time and a price. A time outside the local bars clears the crosshair.
   * Missing engine, series or library method is a no-op.
   */
  setCrosshairTime(time: number | null): void {
    if (!this.started) return;
    if (time === null) {
      try {
        this.chart.clearCrosshairPosition?.();
      } catch {
        // The library may already be gone.
      }
      return;
    }
    if (!Number.isFinite(time)) return;
    const first = this.bars[0]?.time;
    const last = this.bars[this.bars.length - 1]?.time;
    if (first === undefined || last === undefined || time < first || time > last) {
      this.setCrosshairTime(null);
      return;
    }
    const series = this.candleSeries;
    if (!series) return;
    if (typeof this.chart.setCrosshairPosition !== "function") return;
    const index = barTimeIndex(this.bars, time);
    const bar = index === null ? undefined : this.bars[index];
    if (!bar) return;
    try {
      this.chart.setCrosshairPosition(bar.close, time, series);
    } catch {
      // A peer crosshair is decorative and must not break this chart.
    }
  }

  fitContent(): void {
    this.chart.timeScale().fitContent();
    this.drawingPrimitive?.refresh?.();
  }

  setTheme(theme: FinancialTheme): void {
    if (theme === this.theme) return;
    this.theme = theme;
    this.colors = themeColors(theme);
    if (!this.started) return;
    this.applyChartOptions();
    this.candleSeries?.applyOptions({
      upColor: theme.upColor,
      downColor: theme.downColor,
      wickUpColor: theme.upColor,
      wickDownColor: theme.downColor,
    });
    this.volumeSeries?.setData(mapVolume(this.bars, this.colors));
    this.applyMarkers();
    this.a11y?.applyOptions?.({ focusIndicatorColor: theme.accentColor });
    this.refreshComputedSeries(true);
    this.refreshPaneGuides();
    this.syncDrawings();
    this.drawingPrimitive?.refresh?.();
  }

  screenshot(): string {
    try {
      const canvas = this.chart.takeScreenshot?.();
      return canvas?.toDataURL("image/png") ?? "";
    } catch {
      return "";
    }
  }

  /**
   * Add a drawing. Invalid data is ignored and the current list is returned.
   * An existing id is replaced, because two drawings with one id would share a
   * price line handle.
   */
  addDrawing(drawing: Drawing): Drawing[] {
    const normalised = normalizeDrawing(drawing);
    if (!normalised) return this.getDrawings();
    const exists = this.config.drawings.some((item) => item.id === normalised.id);
    const drawings = exists
      ? this.config.drawings.map((item) => (item.id === normalised.id ? normalised : item))
      : [...this.config.drawings, normalised];
    this.selectedDrawingId = normalised.id;
    this.commitDrawings(drawings);
    this.emit("drawing-change", {
      action: exists ? "update" : "create",
      drawing: normalised,
    } satisfies DrawingChangeDetail);
    return [...drawings];
  }

  /**
   * Replace a drawing by id. An unknown id or invalid data is a no-op, and an
   * unchanged drawing emits nothing, so repeated calls are idempotent.
   */
  updateDrawing(drawing: Drawing): Drawing[] {
    const normalised = normalizeDrawing(drawing);
    if (!normalised) return this.getDrawings();
    const index = this.config.drawings.findIndex((item) => item.id === normalised.id);
    if (index < 0) return this.getDrawings();
    if (sameDrawing(this.config.drawings[index], normalised)) return this.getDrawings();
    const drawings = [...this.config.drawings];
    drawings[index] = normalised;
    this.commitDrawings(drawings);
    this.emit("drawing-change", {
      action: "update",
      drawing: normalised,
    } satisfies DrawingChangeDetail);
    return drawings;
  }

  /** Remove a drawing by id. A missing id is a no-op and emits nothing. */
  removeDrawing(id: string): Drawing[] {
    const existing = this.config.drawings.find((item) => item.id === id);
    if (!existing) return this.getDrawings();
    const drawings = this.config.drawings.filter((item) => item.id !== id);
    if (this.selectedDrawingId === id) this.selectedDrawingId = null;
    if (this.drawingDrag?.id === id) {
      this.drawingDrag = null;
      this.applyInteractionOptions();
    }
    this.commitDrawings(drawings);
    this.emit("drawing-change", {
      action: "delete",
      drawing: existing,
    } satisfies DrawingChangeDetail);
    return drawings;
  }

  /** A shallow copy. Points are immutable by contract, so they are shared. */
  getDrawings(): Drawing[] {
    return [...this.config.drawings];
  }

  getSelectedDrawingId(): string | null {
    return this.selectedDrawingId;
  }

  getDrawingTool(): FinancialDrawingTool {
    return this.drawingTool;
  }

  /** Enable pointer creation and dragging. Disabling cancels every gesture. */
  setEditable(editable: boolean): void {
    if (this.drawingEditable === editable) return;
    this.drawingEditable = editable;
    const hadSelection = this.selectedDrawingId !== null;
    if (!editable) {
      this.drawingTool = null;
      this.drawingDraft = null;
      this.drawingDrag = null;
      this.setHovered(null);
      this.selectedDrawingId = null;
    }
    this.applyInteractionOptions();
    this.refreshDrawings();
    if (hadSelection) this.notifyDrawings();
  }

  /**
   * Arm pointer creation. The call is ignored when `editable` is false; the
   * element remembers the request and re-applies it when editing is enabled.
   * Disabling editing cancels the tool, draft, drag and selection.
   *
   * Only trendline, fib and horizontal have a runtime draft. The element owns
   * creation for the newer tools and passes null here, so no runtime preview
   * exists for them. Pointer ownership is unchanged.
   */
  setDrawingTool(tool: FinancialDrawingTool): void {
    const next = tool === "trendline" || tool === "fib" || tool === "horizontal" ? tool : null;
    if (next !== null && !this.drawingEditable) return;
    if (this.drawingTool === next) return;
    this.drawingTool = next;
    this.drawingDraft = null;
    this.drawingDrag = null;
    this.setHovered(null);
    this.applyInteractionOptions();
    this.refreshDrawings();
  }

  selectDrawing(id: string | null): boolean {
    const drawing = id ? this.config.drawings.find((item) => item.id === id) : undefined;
    if (id && !drawing) return false;
    const nextId = drawing?.id ?? null;
    if (this.selectedDrawingId === nextId) return true;
    this.selectedDrawingId = nextId;
    this.refreshDrawings();
    this.notifyDrawings();
    if (drawing) {
      this.emit("drawing-change", { action: "select", drawing } satisfies DrawingChangeDetail);
    }
    return true;
  }

  deleteSelectedDrawing(): boolean {
    if (!this.selectedDrawingId) return false;
    this.removeDrawing(this.selectedDrawingId);
    return true;
  }

  /** Escape cancels a draft, then the armed tool, then the selection. */
  cancelDrawing(): boolean {
    if (this.drawingDraft) {
      this.drawingDraft = null;
      this.refreshDrawings();
      this.notifyDrawings();
      return true;
    }
    if (this.drawingTool) {
      this.setDrawingTool(null);
      return true;
    }
    if (this.selectedDrawingId) {
      this.selectDrawing(null);
      return true;
    }
    return false;
  }

  /**
   * Start creation or a drag at pane coordinates. Returns true when the pointer
   * event belongs to a drawing; the caller then suppresses chart panning.
   *
   * A thrown mapper must not leave panning locked, so a failed gesture rolls
   * back the draft and the drag before it reports that it consumed nothing.
   */
  pointerDown(x: number, y: number): boolean {
    if (!this.started || !this.drawingEditable) return false;
    try {
      return this.pointerDownUnsafe(x, y);
    } catch {
      this.abandonPointerGesture();
      return false;
    }
  }

  private pointerDownUnsafe(x: number, y: number): boolean {
    const point = this.pointAt(x, y);

    if (this.drawingTool) {
      if (!point) return false;
      if (this.drawingTool === "horizontal") {
        this.addDrawing({
          id: this.nextDrawingId(),
          type: "horizontal",
          points: [point],
        });
        return true;
      }
      if (!this.drawingDraft) {
        this.drawingDraft = {
          id: this.nextDrawingId(),
          type: this.drawingTool,
          points: [point, point],
        };
        this.applyInteractionOptions();
        this.refreshDrawings();
        this.notifyDrawings();
        return true;
      }
      const first = this.drawingDraft.points[0] ?? point;
      const drawing: Drawing = {
        ...this.drawingDraft,
        points: [first, point],
      };
      this.drawingDraft = null;
      this.addDrawing(drawing);
      return true;
    }

    const hit = this.hitTest(x, y);
    if (!hit) {
      if (this.selectedDrawingId) this.selectDrawing(null);
      return false;
    }
    const drawing = this.config.drawings.find((item) => item.id === hit.id);
    if (!drawing || !point) return false;
    this.selectDrawing(hit.id);
    this.drawingDrag = {
      id: hit.id,
      part: hit.part,
      origin: point,
      original: cloneDrawing(drawing),
    };
    this.applyInteractionOptions();
    return true;
  }

  /** Move a drag or draft. Returns the cursor the host should show. */
  pointerMove(x: number, y: number): string {
    if (!this.started) return "";
    try {
      return this.pointerMoveUnsafe(x, y);
    } catch {
      this.abandonPointerGesture();
      return "";
    }
  }

  private pointerMoveUnsafe(x: number, y: number): string {
    if (this.drawingDrag) {
      const point = this.pointAt(x, y);
      if (!point) return "grabbing";
      const drawing = this.config.drawings.find((item) => item.id === this.drawingDrag?.id);
      if (!drawing) {
        this.drawingDrag = null;
        this.applyInteractionOptions();
        return "";
      }
      const next =
        this.drawingDrag.part === "body"
          ? moveDrawing(drawing, this.drawingDrag.original, this.drawingDrag.origin, point)
          : moveEndpoint(drawing, this.drawingDrag.part, point);
      this.updateDrawing(next);
      return "grabbing";
    }

    if (this.drawingDraft) {
      const point = this.pointAt(x, y);
      if (point) {
        this.drawingDraft = {
          ...this.drawingDraft,
          points: [this.drawingDraft.points[0] ?? point, point],
        };
        this.refreshDrawings();
        this.notifyDrawings();
      }
      return "crosshair";
    }

    if (this.drawingTool) return "crosshair";
    if (!this.drawingEditable) return "";
    const hit = this.hitTest(x, y);
    this.setHovered(hit);
    return hit?.cursorStyle ?? "";
  }

  pointerUp(): boolean {
    if (!this.drawingDrag) return false;
    this.drawingDrag = null;
    this.applyInteractionOptions();
    return true;
  }

  /** A cancelled pointer ends the drag and restores panning when no tool is armed. */
  pointerCancel(): void {
    this.drawingDrag = null;
    this.applyInteractionOptions();
  }

  private abandonPointerGesture(): void {
    this.drawingDraft = null;
    this.drawingDrag = null;
    this.applyInteractionOptions();
  }

  /** Detach the plugin, unsubscribe and remove the chart. Safe to call twice. */
  dispose(): void {
    if (!this.started) {
      this.a11y?.detach();
      return;
    }
    if (this.frame !== null) {
      this.cancelSchedule(this.frame);
      this.frame = null;
    }
    if (this.paneFrame !== null) {
      this.cancelSchedule(this.paneFrame);
      this.paneFrame = null;
    }
    this.pending = "none";
    this.tailUpdates.clear();
    this.drawingTool = null;
    this.drawingDraft = null;
    this.drawingDrag = null;
    this.hoveredDrawing = null;
    this.selectedDrawingId = null;
    this.drawingEditable = false;
    this.interactionLocked = false;
    this.a11y?.detach();
    this.chart.unsubscribeCrosshairMove(this.handleCrosshair);
    this.chart.unsubscribeClick(this.handleClick);
    this.chart.timeScale().unsubscribeVisibleTimeRangeChange(this.handleVisibleRange);
    this.teardownSeries();
    this.chart.remove();
    this.started = false;
    this.lastBarsInput = null;
    this.lastDrawingsInput = null;
  }

  /* ---------------------------------------------------------------------- */
  /* Internals                                                              */
  /* ---------------------------------------------------------------------- */

  private setBarsInternal(bars: readonly Candle[]): void {
    this.cancelPendingStream();
    this.bars = normalizeCandles(bars);
    this.lastBarsInput = bars;
  }

  private applyChartOptions(): void {
    const base = chartOptions({
      theme: this.theme,
      locale: this.config.locale,
      timeZone: this.config.timeZone,
      height: this.config.height,
      crosshair: this.config.crosshair,
    });
    const rightPriceScale = {
      ...(base.rightPriceScale as Record<string, unknown>),
      ...priceScaleOptions(this.config.scale),
    };
    this.chart.applyOptions({ ...base, rightPriceScale });
  }

  private rebuildSeries(): void {
    this.teardownSeries();

    const candle = this.chart.addSeries(
      this.modules.CandlestickSeries,
      {
        upColor: this.theme.upColor,
        downColor: this.theme.downColor,
        borderVisible: false,
        wickUpColor: this.theme.upColor,
        wickDownColor: this.theme.downColor,
        priceLineVisible: false,
        lastValueVisible: false,
        priceScaleId: "right",
        priceFormat: priceFormatOptions(this.config.priceFormat),
      },
      0,
    );
    this.candleSeries = candle;
    candle.setData(mapCandles(this.bars));

    this.createVolumeSeries();
    this.createOverlaySeries();
    this.createComparisonSeries();
    this.createIndicatorPanes();

    this.applyMarkers();
    this.syncDrawings();
    this.applyChartOptions();
    this.applyPaneHeights();
    this.schedulePaneHeights();
  }

  private createVolumeSeries(): void {
    const volume = this.config.volume;
    if (volume.visible === false) return;
    const pane = volume.pane === true;
    const options: Record<string, unknown> = {
      priceScaleId: pane ? "right" : "volume",
      priceFormat: { type: "volume" },
      priceLineVisible: false,
      lastValueVisible: false,
    };
    const series = this.chart.addSeries(this.modules.HistogramSeries, options, pane ? 1 : 0);
    this.volumeSeries = series;
    if (!pane) {
      series.priceScale?.().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    }
    series.setData(mapVolume(this.bars, this.colors));
    this.volumePaneIndex = pane ? 1 : null;
    this.volumePaneHeight = volume.height;
  }

  private createOverlaySeries(): void {
    this.config.overlays.forEach((overlay, index) => {
      const built = buildOverlay(overlay, this.bars, {
        color: seriesColor(this.colors, index),
        width: overlay.width ?? 2,
      });
      const series = this.chart.addSeries(this.modules.LineSeries, {
        color: built.color,
        lineWidth: built.width,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      series.setData(built.data);
      this.overlays.set(built.id, { series, name: built.name });
    });
  }

  private createComparisonSeries(): void {
    this.config.comparisons.forEach((comparison, index) => {
      const built = buildComparison(comparison, {
        color: seriesColor(this.colors, index + 1),
      });
      const series = this.chart.addSeries(this.modules.LineSeries, {
        color: built.color,
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        priceScaleId: "left",
      });
      series.setData(built.data);
      this.comparisons.set(built.id, { series, name: built.name });
    });
  }

  private createIndicatorPanes(): void {
    let nextPane = this.volumePaneIndex === null ? 1 : 2;
    for (const spec of this.config.panes) {
      if (spec.visible === false) continue;
      const built = buildIndicatorPane(spec, this.bars, this.colors);
      if (!built) continue;
      const index = nextPane;
      nextPane += 1;
      const entry: PaneEntry = { index, height: built.height, series: new Map(), guides: [] };
      for (const seriesSpec of built.series) {
        const definition =
          seriesSpec.kind === "line" ? this.modules.LineSeries : this.modules.HistogramSeries;
        const series = this.chart.addSeries(
          definition,
          {
            ...seriesSpec.options,
            priceScaleId: "right",
          },
          index,
        );
        series.setData(seriesSpec.data);
        entry.series.set(seriesSpec.id, series);
      }
      this.createPaneGuides(built, entry);
      this.panes.set(built.id, entry);
    }
  }

  private createPaneGuides(built: BuiltPane, entry: PaneEntry): void {
    const first = entry.series.values().next();
    if (first.done) return;
    const series = first.value;
    for (const guide of built.guides) {
      try {
        const handle = series.createPriceLine?.({
          price: guide.price,
          color: guide.color,
          lineWidth: 1,
          lineStyle: 2,
          axisLabelVisible: false,
          title: guide.title,
        });
        if (handle !== undefined) entry.guides.push(handle);
      } catch {
        // A guide line is decorative; never fail the chart for it.
      }
    }
  }

  /** Recreate pane guides after a theme change, because price lines keep their colour. */
  private refreshPaneGuides(): void {
    for (const [id, entry] of this.panes) {
      const spec = this.config.panes.find((pane) => pane.id === id);
      if (!spec) continue;
      const built = buildIndicatorPane(spec, this.bars, this.colors);
      if (!built) continue;
      const first = entry.series.values().next();
      if (first.done) continue;
      const series = first.value;
      for (const handle of entry.guides) {
        try {
          series.removePriceLine?.(handle);
        } catch {
          // The series may already be gone.
        }
      }
      entry.guides = [];
      this.createPaneGuides(built, entry);
    }
  }

  private applyMarkers(): void {
    this.markersApi?.detach?.();
    this.markersApi = null;
    if (!this.candleSeries || this.config.markers.length === 0) return;
    if (!this.modules.createSeriesMarkers) return;
    const markers = this.config.markers.map((marker) => ({
      time: marker.time,
      position: marker.position,
      shape: marker.shape,
      color: marker.color
        ? safeColor(marker.color, this.theme.accentColor)
        : this.theme.accentColor,
      text: marker.text,
      size: marker.size,
    }));
    this.markersApi = this.modules.createSeriesMarkers(this.candleSeries, markers);
  }

  private commitDrawings(drawings: Drawing[]): void {
    this.config = { ...this.config, drawings };
    this.lastDrawings = drawings;
    this.lastDrawingsInput = drawings;
    this.refreshDrawings();
    this.notifyDrawings();
  }

  private notifyDrawings(): void {
    this.onDrawingsChange?.([...this.config.drawings], this.selectedDrawingId);
  }

  private refreshDrawings(): void {
    this.syncDrawings();
    this.drawingPrimitive?.refresh?.();
  }

  private syncDrawings(): void {
    if (!this.candleSeries) return;
    const current = new Map<string, string>();
    for (const drawing of this.config.drawings) {
      if (drawing.type !== "horizontal") continue;
      const line = horizontalPriceLine(drawing, this.theme.levelColor);
      if (!line) continue;
      current.set(drawing.id, JSON.stringify(line));
    }
    for (const id of Array.from(this.priceLines.keys())) {
      if (!current.has(id)) {
        this.removeDrawingHandles(id);
        this.horizontalLineKeys.delete(id);
      }
    }
    for (const drawing of this.config.drawings) {
      if (drawing.type !== "horizontal") continue;
      const line = horizontalPriceLine(drawing, this.theme.levelColor);
      if (!line) continue;
      const key = current.get(drawing.id) as string;
      if (this.horizontalLineKeys.get(drawing.id) === key && this.priceLines.has(drawing.id)) {
        continue;
      }
      this.removeDrawingHandles(drawing.id);
      try {
        const handle = this.candleSeries.createPriceLine?.(
          line as unknown as Record<string, unknown>,
        );
        if (handle !== undefined) {
          this.priceLines.set(drawing.id, [handle]);
          this.horizontalLineKeys.set(drawing.id, key);
        }
      } catch {
        // Drawings must not take the chart down.
      }
    }
    if (
      this.selectedDrawingId &&
      !this.config.drawings.some((drawing) => drawing.id === this.selectedDrawingId)
    ) {
      this.selectedDrawingId = null;
      this.onDrawingsChange?.([...this.config.drawings], null);
    }
    this.ensureDrawingPrimitive();
  }

  private ensureDrawingPrimitive(): void {
    if (!this.candleSeries?.attachPrimitive) return;
    if (this.drawingPrimitive) return;
    const options: DrawingOverlayOptions = {
      getDrawings: () => this.config.drawings,
      getSelected: () => this.selectedDrawingId,
      getDraft: () => this.drawingDraft,
      getColor: () => this.theme.levelColor,
      timeIndex: (time) => barTimeIndex(this.bars, time),
    };
    try {
      const primitive = this.drawingFactory(options);
      this.drawingPrimitive = primitive;
      this.candleSeries.attachPrimitive(primitive);
    } catch {
      this.drawingPrimitive = null;
    }
  }

  private detachDrawingPrimitive(): void {
    if (!this.drawingPrimitive) return;
    try {
      this.candleSeries?.detachPrimitive?.(this.drawingPrimitive);
    } catch {
      // The series may already be gone.
    }
    this.drawingPrimitive = null;
  }

  private removeDrawingHandles(id: string): void {
    const lines = this.priceLines.get(id) ?? [];
    for (const line of lines) {
      try {
        this.candleSeries?.removePriceLine?.(line);
      } catch {
        // The series may already be gone.
      }
    }
    this.priceLines.delete(id);
  }

  private drawingMappers(): DrawingMappers {
    return {
      timeToX: (time) => this.chart.timeScale().timeToCoordinate?.(time) ?? null,
      priceToY: (price) => this.candleSeries?.priceToCoordinate?.(price) ?? null,
    };
  }

  private drawingPaneWidth(): number {
    return this.chart.paneSize?.(0)?.width ?? 0;
  }

  private drawingLayouts(): DrawingLayout[] {
    return layoutDrawings(this.config.drawings, this.drawingMappers(), this.drawingPaneWidth());
  }

  private hitTest(x: number, y: number): DrawingHit | null {
    return hitTestLayouts(this.drawingLayouts(), x, y);
  }

  private setHovered(hit: DrawingHit | null): void {
    const before = this.hoveredDrawing;
    if (before?.id === hit?.id && before?.part === hit?.part) return;
    this.hoveredDrawing = hit;
    this.drawingPrimitive?.setHovered?.(hit);
  }

  private pointAt(x: number, y: number): DrawingPoint | null {
    const size = this.chart.paneSize?.(0);
    if (size && (x < 0 || y < 0 || x > size.width || y > size.height)) return null;
    const time = this.chart.timeScale().coordinateToTime?.(x);
    const price = this.candleSeries?.coordinateToPrice?.(y);
    const seconds = timeToSeconds(time);
    if (seconds === null || price === null || price === undefined || !Number.isFinite(price)) {
      return null;
    }
    return { time: seconds, price };
  }

  private nextDrawingId(): string {
    let id: string;
    do {
      this.drawingSequence += 1;
      id = `drawing-${this.drawingSequence}`;
    } while (this.config.drawings.some((drawing) => drawing.id === id));
    return id;
  }

  private applyInteractionOptions(): void {
    const locked =
      this.drawingEditable &&
      (this.drawingTool !== null || this.drawingDrag !== null || this.drawingDraft !== null);
    if (locked === this.interactionLocked) return;
    const previous = this.interactionLocked;
    this.interactionLocked = locked;
    try {
      this.chart.applyOptions({ handleScroll: !locked, handleScale: !locked });
    } catch {
      // Retry the transition on the next gesture rather than reporting a lock
      // the chart never received.
      this.interactionLocked = previous;
    }
  }

  /** Refresh data. Styles are only touched on a theme change. */
  private refreshComputedSeries(applyStyles = false): void {
    if (!this.started) return;

    this.config.overlays.forEach((overlay, index) => {
      const built = buildOverlay(overlay, this.bars, {
        color: seriesColor(this.colors, index),
        width: overlay.width ?? 2,
      });
      const entry = this.overlays.get(built.id);
      if (!entry) return;
      entry.series.setData(built.data);
      if (applyStyles) entry.series.applyOptions({ color: built.color, lineWidth: built.width });
    });

    this.config.comparisons.forEach((comparison, index) => {
      const built = buildComparison(comparison, {
        color: seriesColor(this.colors, index + 1),
      });
      const entry = this.comparisons.get(built.id);
      if (!entry) return;
      entry.series.setData(built.data);
      if (applyStyles) entry.series.applyOptions({ color: built.color });
    });

    for (const spec of this.config.panes) {
      if (spec.visible === false) continue;
      const built = buildIndicatorPane(spec, this.bars, this.colors);
      if (!built) continue;
      const entry = this.panes.get(built.id);
      if (!entry) continue;
      for (const seriesSpec of built.series) {
        const series = entry.series.get(seriesSpec.id);
        if (!series) continue;
        series.setData(seriesSpec.data);
        if (applyStyles) series.applyOptions(seriesSpec.options);
      }
    }
  }

  private applyPaneHeights(): void {
    let panes: EnginePane[] = [];
    try {
      panes = this.chart.panes?.() ?? [];
    } catch {
      return;
    }
    if (this.volumePaneIndex !== null && this.volumePaneHeight) {
      try {
        panes[this.volumePaneIndex]?.setHeight?.(this.volumePaneHeight);
      } catch {
        // Pane geometry is cosmetic.
      }
    }
    for (const entry of this.panes.values()) {
      if (!entry.height) continue;
      try {
        panes[entry.index]?.setHeight?.(entry.height);
      } catch {
        // Pane geometry is cosmetic.
      }
    }
  }

  private hasPaneHeights(): boolean {
    if (this.volumePaneIndex !== null && this.volumePaneHeight) return true;
    for (const entry of this.panes.values()) {
      if (entry.height) return true;
    }
    return false;
  }

  /**
   * Panes may be created by the library on the next draw. Measure once now and
   * again on the next frame, when pane widgets exist.
   */
  private schedulePaneHeights(): void {
    if (!this.hasPaneHeights() || this.paneFrame !== null) return;
    this.paneFrame = this.schedule(() => {
      this.paneFrame = null;
      this.applyPaneHeights();
    });
  }

  private scheduleFlush(): void {
    if (!this.started || this.frame !== null) return;
    this.frame = this.schedule(() => {
      this.frame = null;
      this.flush();
    });
  }

  private flush(): void {
    if (!this.started || this.pending === "none") return;
    const reset = this.pending === "reset";
    this.pending = "none";

    if (reset || !this.candleSeries) {
      this.tailUpdates.clear();
      this.rebuildSeries();
      this.onStreamed?.(this.bars);
      return;
    }

    const updates = [...this.tailUpdates.values()].sort((a, b) => a.time - b.time);
    this.tailUpdates.clear();
    if (updates.length === 0) return;

    try {
      for (const bar of updates) {
        this.candleSeries.update(mapCandle(bar));
        const volume = lastVolumePoint(bar, this.colors);
        if (volume && this.volumeSeries) this.volumeSeries.update(volume);
      }
    } catch {
      this.rebuildSeries();
    }
    this.refreshComputedSeries();
    this.drawingPrimitive?.refresh?.();
    this.onStreamed?.(this.bars);
  }

  private pointDetail(param: EngineCrosshairParam): FinancialCrosshairMoveDetail {
    const series: FinancialCrosshairMoveDetail["series"] = [];
    if (this.candleSeries && param.seriesData.has(this.candleSeries)) {
      const point = param.seriesData.get(this.candleSeries) as { close?: number } | undefined;
      series.push({
        id: "price",
        name: this.config.label,
        kind: "candle",
        value: Number.isFinite(point?.close) ? (point?.close as number) : null,
      });
    }
    for (const [id, entry] of this.overlays) {
      if (!param.seriesData.has(entry.series)) continue;
      const point = param.seriesData.get(entry.series) as { value?: number } | undefined;
      series.push({
        id,
        name: entry.name,
        kind: "line",
        value: Number.isFinite(point?.value) ? (point?.value as number) : null,
      });
    }
    for (const [id, entry] of this.comparisons) {
      if (!param.seriesData.has(entry.series)) continue;
      const point = param.seriesData.get(entry.series) as { value?: number } | undefined;
      series.push({
        id,
        name: entry.name,
        kind: "comparison",
        value: Number.isFinite(point?.value) ? (point?.value as number) : null,
      });
    }

    return {
      time: timeToSeconds(param.time),
      logical: Number.isFinite(param.logical) ? (param.logical as number) : null,
      point: param.point ? { x: param.point.x, y: param.point.y } : null,
      paneIndex: param.paneIndex ?? 0,
      series,
    };
  }

  private teardownSeries(): void {
    this.markersApi?.detach?.();
    this.markersApi = null;

    for (const id of Array.from(this.priceLines.keys())) this.removeDrawingHandles(id);
    this.detachDrawingPrimitive();

    const all: EngineSeries[] = [];
    if (this.candleSeries) all.push(this.candleSeries);
    if (this.volumeSeries) all.push(this.volumeSeries);
    for (const entry of this.overlays.values()) all.push(entry.series);
    for (const entry of this.comparisons.values()) all.push(entry.series);
    for (const entry of this.panes.values()) all.push(...entry.series.values());

    for (const series of all) {
      try {
        this.chart.removeSeries(series);
      } catch {
        // The chart may already have removed it (for example on remove()).
      }
    }

    this.candleSeries = null;
    this.volumeSeries = null;
    this.volumePaneIndex = null;
    this.horizontalLineKeys.clear();
    this.overlays.clear();
    this.comparisons.clear();
    this.panes.clear();
  }
}

function volumeKey(volume: FinancialVolumeOptions): string {
  return `${volume.visible !== false}|${volume.pane === true}|${volume.height ?? ""}`;
}

function optionsKey(config: FinancialRuntimeConfig): string {
  return [
    config.locale,
    config.timeZone,
    config.height,
    config.scale,
    config.crosshair.mode ?? "normal",
    config.crosshair.vertLine !== false,
    config.crosshair.horzLine !== false,
  ].join("|");
}

function priceFormatKey(format: FinancialPriceFormat | undefined): string {
  return `${format?.type ?? ""}|${format?.precision ?? ""}|${format?.minMove ?? ""}`;
}

function cloneDrawing(drawing: Drawing): Drawing {
  return {
    ...drawing,
    points: drawing.points.map((point) => ({ time: point.time, price: point.price })),
  };
}

/** Move every point by the delta between the drag origin and the pointer. */
function moveDrawing(
  drawing: Drawing,
  original: Drawing,
  origin: DrawingPoint,
  pointer: DrawingPoint,
): Drawing {
  const deltaTime = pointer.time - origin.time;
  const deltaPrice = pointer.price - origin.price;
  return {
    ...drawing,
    points: original.points.map((point) => ({
      time: drawing.type === "horizontal" ? point.time : point.time + deltaTime,
      price: point.price + deltaPrice,
    })),
  };
}

function moveEndpoint(drawing: Drawing, part: "start" | "end", point: DrawingPoint): Drawing {
  const index = part === "start" ? 0 : 1;
  return {
    ...drawing,
    points: drawing.points.map((item, position) =>
      position === index ? { time: point.time, price: point.price } : item,
    ),
  };
}

// Kept local so the module has no library import, even type-only.
export type { LinePoint, VolumePoint };
