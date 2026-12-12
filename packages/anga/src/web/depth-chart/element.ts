import { css, html, nothing, svg, type PropertyValues } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  clamp,
  clampTooltip,
  cumulativeAt,
  depthHeatmapModel,
  depthHeatmapSummary,
  depthHeatmapTicks,
  formatDate,
  formatValue,
  mirrorX,
  niceTicks,
  normalizeBookHistory,
  normalizeDepth,
  stepPath,
  type DepthHeatmapCell,
  type DepthHeatmapModel,
  type DepthSnapshot,
} from "../chart/core/index.ts";
import type { DataPoint, DepthLevel, DepthModel } from "../chart/core/types.ts";
import { chartStyles } from "../chart/core/styles.ts";
import { depthChartManifest } from "./manifest.ts";

/** Logical SVG width. The chart stretches to its container. */
export const DEPTH_CHART_WIDTH = 1000;

const DEFAULT_HEIGHT = 220;
const MIN_HEIGHT = 80;

/** Minimum gap between summary and table refreshes during a stream. */
const SUMMARY_REFRESH_MS = 250;

/** The caption id. Shadow roots isolate ids, so a fixed value is safe. */
const CAPTION_ID = "anga-depth-chart-caption";

export interface DepthChartGeometry {
  width: number;
  height: number;
  rtl: boolean;
  priceMin: number;
  priceMax: number;
  cumulativeMax: number;
  bidPoints: DataPoint[];
  askPoints: DataPoint[];
  bidLine: string;
  askLine: string;
  bidArea: string;
  askArea: string;
  midX: number;
  priceTicks: number[];
  quantityTicks: number[];
  priceToX(price: number): number;
  cumulativeToY(cumulative: number): number;
}

export interface DepthTableRow {
  side: "bid" | "ask";
  price: number;
  size: number;
  cumulative: number;
}

export interface DepthHit {
  side: "bid" | "ask";
  price: number;
  size: number;
  cumulative: number;
  /** Cumulative quantity of this level as a share of the side total. */
  share: number;
}

export type { DepthHeatmapCell, DepthHeatmapModel, DepthSnapshot };

export interface DepthHeatmapSelectDetail {
  time: number;
  price: number;
  size: number;
  side: "bid" | "ask";
  cumulative: number;
}

interface DepthHeatmapHit {
  cell: DepthHeatmapCell;
  time: number;
  cumulative: number;
}

function priceToX(price: number, min: number, max: number, width: number): number {
  const span = max - min;
  if (!(span > 0)) return width / 2;
  return ((price - min) / span) * width;
}

function cumulativeToY(cumulative: number, max: number, height: number): number {
  if (!(max > 0)) return height;
  return height - (Math.max(0, cumulative) / max) * height;
}

/** A step area closes a step line to the baseline without smoothing. */
function stepAreaPath(points: readonly DataPoint[], baseline: number): string {
  if (points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  const closed = [...points, { x: last.x, y: baseline }, { x: first.x, y: baseline }];
  return `${stepPath(closed, "hv")}Z`;
}

/**
 * Geometry for one depth model.
 *
 * Bids are reversed to read left to right, because the shared model keeps them
 * from the best bid down. Asks already ascend. `rtl` mirrors every x, so low
 * prices sit on the right and the sides swap without inventing a new axis.
 */
export function depthChartGeometry(
  model: DepthModel,
  width = DEPTH_CHART_WIDTH,
  height = DEFAULT_HEIGHT,
  rtl = false,
): DepthChartGeometry {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const priceMin = model.priceMin;
  const priceMax = model.priceMax;
  const cumulativeMax = Math.max(1, model.cumulativeMax);

  const xFor = (price: number): number => mirrorX(priceToX(price, priceMin, priceMax, w), w, rtl);
  const yFor = (cumulative: number): number => cumulativeToY(cumulative, cumulativeMax, h);

  const bidPoints = [...model.bids].reverse().map((level) => ({
    x: xFor(level.price),
    y: yFor(level.cumulative),
  }));
  const askPoints = model.asks.map((level) => ({
    x: xFor(level.price),
    y: yFor(level.cumulative),
  }));

  return {
    width: w,
    height: h,
    rtl,
    priceMin,
    priceMax,
    cumulativeMax,
    bidPoints,
    askPoints,
    bidLine: stepPath(bidPoints, "hv"),
    askLine: stepPath(askPoints, "hv"),
    bidArea: stepAreaPath(bidPoints, h),
    askArea: stepAreaPath(askPoints, h),
    midX: clamp(xFor(model.mid), 0, w),
    priceTicks: niceTicks(priceMin, priceMax, 5),
    quantityTicks: niceTicks(0, cumulativeMax, 4),
    priceToX: xFor,
    cumulativeToY: yFor,
  };
}

/**
 * Capped rows for the hidden table, interleaved by distance from the mid.
 * A cap of 0 keeps every level.
 */
export function depthTableRows(model: DepthModel, summaryLevels = 5): DepthTableRow[] {
  const cap = levelCap(summaryLevels);
  const bids = cap > 0 ? model.bids.slice(0, cap) : model.bids;
  const asks = cap > 0 ? model.asks.slice(0, cap) : model.asks;
  const rows: DepthTableRow[] = [];
  const count = Math.max(bids.length, asks.length);

  for (let index = 0; index < count; index += 1) {
    const bid = bids[index];
    if (bid) {
      rows.push({
        side: "bid",
        price: bid.price,
        size: bid.size,
        cumulative: bid.cumulative,
      });
    }
    const ask = asks[index];
    if (ask) {
      rows.push({
        side: "ask",
        price: ask.price,
        size: ask.size,
        cumulative: ask.cumulative,
      });
    }
  }

  return rows;
}

/** The level nearest a price. Ties stay with the bid side. */
export function nearestDepthHit(model: DepthModel, price: number): DepthHit | null {
  let best: DepthHit | null = null;
  let distance = Number.POSITIVE_INFINITY;

  for (const level of model.bids) {
    const gap = Math.abs(level.price - price);
    const sameLevel =
      best !== null && gap === distance && best.side === "bid" && best.price === level.price;
    if (gap < distance || sameLevel) {
      distance = gap;
      best = {
        side: "bid",
        price: level.price,
        size: level.size,
        cumulative: level.cumulative,
        share: model.totalBid > 0 ? level.cumulative / model.totalBid : 0,
      };
    }
  }

  for (const level of model.asks) {
    const gap = Math.abs(level.price - price);
    const sameLevel =
      best !== null && gap === distance && best.side === "ask" && best.price === level.price;
    if (gap < distance || sameLevel) {
      distance = gap;
      best = {
        side: "ask",
        price: level.price,
        size: level.size,
        cumulative: level.cumulative,
        share: model.totalAsk > 0 ? level.cumulative / model.totalAsk : 0,
      };
    }
  }

  return best;
}

function precision(value: number, fallback: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(8, Math.trunc(number)));
}

/** A per-side cap. Non-finite, negative and zero values mean every level. */
function levelCap(value: number): number {
  const number = Math.trunc(Number(value));
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function levels(value: unknown): DepthLevel[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (level): level is DepthLevel =>
      typeof level === "object" && level !== null && "price" in level && "size" in level,
  );
}

/**
 * An order-book depth chart.
 *
 * Bids sit left of the mid and asks right, on one shared cumulative quantity
 * axis. The element draws a static image for assistive technology, keeps a
 * hidden table of the nearest levels, and offers an imperative `setBook` path
 * for streaming feeds that coalesces path updates and throttles text refreshes.
 */
export class AngaDepthChart extends AngaElement {
  static override manifest = depthChartManifest;

  static override properties = {
    bids: { type: Array, attribute: false },
    asks: { type: Array, attribute: false },
    midPrice: { type: Number, attribute: "mid-price" },
    pricePrecision: { type: Number, attribute: "price-precision" },
    quantityPrecision: { type: Number, attribute: "quantity-precision" },
    showSpread: { type: Boolean, attribute: "show-spread" },
    maxLevels: { type: Number, attribute: "max-levels" },
    summaryLevels: { type: Number, attribute: "summary-levels" },
    heatmap: { type: Boolean, attribute: "heatmap", reflect: true },
    historyLimit: { type: Number, attribute: "history-limit" },
    heatmapMode: { type: String, attribute: "heatmap-mode" },
    label: { type: String },
    height: { type: Number },
    live: { type: Boolean },
    loading: { type: Boolean },
    error: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare bids: DepthLevel[];
  declare asks: DepthLevel[];
  declare midPrice: number;
  declare pricePrecision: number;
  declare quantityPrecision: number;
  declare showSpread: boolean;
  declare maxLevels: number;
  declare summaryLevels: number;
  declare heatmap: boolean;
  declare historyLimit: number;
  declare heatmapMode: string;
  declare label: string;
  declare height: number;
  declare live: boolean;
  declare loading: boolean;
  declare error: string;
  declare emptyText: string;

  /** Streaming data. Kept out of the reactive props on purpose. */
  private streamed: { bids: DepthLevel[]; asks: DepthLevel[] } | null = null;
  private active: DepthHit | null = null;
  private frame: number | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  /** Cached to keep the streaming frame off `getComputedStyle`. */
  private direction: "ltr" | "rtl" = "ltr";
  /** Newest last, already normalised and capped. */
  private history: DepthSnapshot[] = [];
  private activeCell: DepthHeatmapCell | null = null;
  private heatmapView: DepthHeatmapModel | null = null;
  private measuredWidth = 0;
  private resizeObserver: ResizeObserver | null = null;
  private hoverCache: { time: number; model: DepthModel } | null = null;

  constructor() {
    super();
    this.bids = [];
    this.asks = [];
    this.midPrice = 0;
    this.pricePrecision = 2;
    this.quantityPrecision = 3;
    this.showSpread = true;
    this.maxLevels = 0;
    this.summaryLevels = 5;
    this.heatmap = false;
    this.historyLimit = 120;
    this.heatmapMode = "size";
    this.label = "Order book depth";
    this.height = DEFAULT_HEIGHT;
    this.live = false;
    this.loading = false;
    this.error = "";
    this.emptyText = "No order book data";
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .depth-chart {
        --anga-chart-depth-line-width: 2px;
        --anga-chart-depth-axis-height: 1.25rem;
        --anga-chart-depth-tooltip-gap: var(--anga-space-1, 0.25rem);
        --anga-chart-depth-spread-opacity: 0.12;
        --anga-chart-depth-summary-gap: var(--anga-space-3, 0.75rem);
      }

      .depth-chart .frame {
        grid-template-rows: var(--anga-chart-height, 220px) auto;
      }

      .depth-chart .plot {
        overflow: hidden;
        touch-action: pan-y;
      }

      .depth-svg {
        border-radius: var(--anga-radius-sm, 0);
      }

      .depth-line {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: var(--anga-chart-depth-line-width, 2px);
      }

      .depth-chart .grid line {
        stroke-dasharray: 2 4;
      }

      .spread-band {
        fill: var(--anga-chart-depth-spread-fill, var(--anga-chart-spread, currentColor));
        opacity: var(--anga-chart-depth-spread-opacity, 0.12);
        stroke: none;
      }

      .crosshair-dot {
        fill: var(--anga-chart-crosshair, var(--anga-color-border-strong));
        stroke: none;
      }

      .depth-axis {
        display: block;
        position: relative;
        block-size: var(--anga-chart-depth-axis-height, 1.25rem);
        margin: 0;
        padding: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .depth-axis span {
        position: absolute;
        inset-block-start: 0;
        transform: translateX(-50%);
        font-size: var(--anga-font-size-xs, 0.75rem);
        white-space: nowrap;
      }

      .depth-axis span[data-align="start"] {
        transform: none;
      }

      .depth-axis span[data-align="end"] {
        transform: translateX(-100%);
      }

      .depth-summary {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: var(--anga-chart-depth-summary-gap, 0.75rem);
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .summary-item {
        display: inline-flex;
        align-items: baseline;
        gap: var(--anga-space-1, 0.25rem);
      }

      .summary-label {
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
      }

      .summary-value {
        color: var(--anga-chart-summary-value, inherit);
        font-weight: 600;
      }

      .summary-note {
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
      }

      .depth-tooltip {
        transform: translate(-50%, calc(-100% - var(--anga-chart-depth-tooltip-gap, 0.25rem)));
        white-space: nowrap;
      }

      .depth-tooltip[data-placement="below"] {
        transform: translate(-50%, var(--anga-chart-depth-tooltip-gap, 0.25rem));
      }

      .depth-state {
        position: absolute;
        inset: 0;
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .depth-state.error {
        color: var(--anga-chart-error, var(--anga-color-danger));
      }

      .depth-chart [hidden] {
        display: none !important;
      }

      .depth-chart.heatmap-mode .frame {
        grid-template-columns: auto minmax(0, 1fr);
      }

      .heatmap-y-axis {
        grid-column: 1;
        grid-row: 1;
        display: block;
        position: relative;
        margin: 0;
        padding: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .heatmap-y-axis span {
        position: absolute;
        inset-block-start: 0;
        inset-inline-end: var(--anga-space-1, 0.25rem);
        transform: translateY(-50%);
        font-size: var(--anga-font-size-xs, 0.75rem);
        white-space: nowrap;
      }

      .heatmap-time-axis {
        grid-row: 2;
      }

      .heatmap-cell {
        shape-rendering: crispEdges;
      }

      .heatmap-mid-line {
        stroke: var(--anga-chart-spread, var(--anga-chart-axis, currentColor));
        stroke-width: 1;
        stroke-dasharray: 3 3;
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .heatmap-active {
        fill: none;
        stroke: var(--anga-chart-crosshair, var(--anga-color-border-strong));
        stroke-width: 2;
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .heatmap-tooltip {
        transform: none;
      }

      .heatmap-legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-chart-depth-summary-gap, 0.75rem);
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .heatmap-legend-side {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
      }

      .heatmap-legend-swatch {
        display: inline-block;
        inline-size: 0.75rem;
        block-size: 0.75rem;
        border-radius: var(--anga-radius-sm, 0);
      }

      .heatmap-legend-swatch.bid {
        background: var(--anga-chart-up, var(--anga-color-gain));
      }

      .heatmap-legend-swatch.ask {
        background: var(--anga-chart-down, var(--anga-color-danger));
      }

      .heatmap-legend-ticks {
        display: inline-flex;
        flex-wrap: wrap;
        gap: var(--anga-space-2, 0.5rem);
      }

      @media (forced-colors: active) {
        .spread-band {
          fill: CanvasText;
        }

        .heatmap-cell {
          fill: CanvasText;
          stroke: Canvas;
          stroke-width: 1;
        }

        .heatmap-mid-line {
          stroke: Highlight;
        }
      }
    `,
  ];

  /**
   * Stream new levels.
   *
   * Calls inside one frame collapse into one paint. Path geometry is rewritten
   * immediately; summary, table and axis text refresh on a throttled Lit render
   * so a live region does not announce every frame. Both methods are aliases
   * and never replace Lit's protected `update` lifecycle.
   */
  setBook(bids: readonly DepthLevel[], asks: readonly DepthLevel[]): void {
    this.enqueue(bids, asks);
  }

  /** Alias for `setBook`. */
  setLevels(bids: readonly DepthLevel[], asks: readonly DepthLevel[]): void {
    this.setBook(bids, asks);
  }

  /**
   * Append one book to the heatmap history.
   *
   * `time` defaults to one second after the newest snapshot. When the history
   * is empty, the current epoch second is used.
   */
  appendBook(
    book: { bids: readonly DepthLevel[]; asks: readonly DepthLevel[] },
    time?: number,
  ): void {
    const snapshot = this.recordBook(levels(book?.bids), levels(book?.asks), time);
    if (!snapshot) return;
    this.streamed = { bids: snapshot.bids.slice(), asks: snapshot.asks.slice() };
    this.active = null;
    this.activeCell = null;
    this.hoverCache = null;
    this.requestUpdate();
  }

  /** Replace the heatmap history. The newest snapshot becomes the current book. */
  setBookHistory(snapshots: readonly DepthSnapshot[]): void {
    const normalized = normalizeBookHistory(snapshots);
    const limit = this.historyLimitValue;
    this.history =
      normalized.length > limit ? normalized.slice(normalized.length - limit) : normalized;
    const newest = this.history[this.history.length - 1];
    this.streamed = newest ? { bids: newest.bids.slice(), asks: newest.asks.slice() } : null;
    this.active = null;
    this.activeCell = null;
    this.hoverCache = null;
    this.cancelRefresh();
    this.requestUpdate();
  }

  /** A copy of the retained history. Callers own the result. */
  getBookHistory(): DepthSnapshot[] {
    return this.history.map((snapshot) => ({
      time: snapshot.time,
      bids: snapshot.bids.map((level) => ({ price: level.price, size: level.size })),
      asks: snapshot.asks.map((level) => ({ price: level.price, size: level.size })),
    }));
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.frame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.frame);
    }
    this.frame = null;
    this.cancelRefresh();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.direction = this.isRtl ? "rtl" : "ltr";
    if (this.hasUpdated) this.startObserving();
  }

  override firstUpdated(): void {
    this.startObserving();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("historyLimit")) this.trimHistory();
    if (!this.hasUpdated) return;
    if (changed.has("bids") || changed.has("asks")) {
      this.streamed = null;
      this.active = null;
      this.cancelRefresh();
    }
    if (changed.has("heatmap") || changed.has("heatmapMode")) {
      this.active = null;
      this.activeCell = null;
    }
  }

  private get historyLimitValue(): number {
    const value = Number(this.historyLimit);
    if (!Number.isFinite(value)) return 120;
    return Math.max(1, Math.min(5000, Math.trunc(value)));
  }

  private get heatmapModeValue(): "size" | "cumulative" {
    return this.heatmapMode === "cumulative" ? "cumulative" : "size";
  }

  private trimHistory(): void {
    const limit = this.historyLimitValue;
    if (this.history.length <= limit) return;
    this.history = this.history.slice(this.history.length - limit);
  }

  /**
   * Add one snapshot to the capped history without a render.
   *
   * The last snapshot wins for a repeated time. The history stays sorted by
   * ascending time so the newest snapshot is always the final entry.
   */
  private recordBook(
    bids: readonly DepthLevel[],
    asks: readonly DepthLevel[],
    time?: number,
  ): DepthSnapshot | null {
    const newest = this.history[this.history.length - 1];
    const fallback = newest ? newest.time + 1 : Math.floor(Date.now() / 1000);
    const supplied = time === undefined ? fallback : Number(time);
    const stamp = Number.isFinite(supplied) ? supplied : fallback;
    const normalized = normalizeBookHistory([{ time: stamp, bids, asks }]);
    const snapshot = normalized.length > 0 ? normalized[normalized.length - 1] : null;
    if (!snapshot) return null;

    const next: DepthSnapshot[] = [];
    for (const item of this.history) {
      if (item.time !== snapshot.time) next.push(item);
    }
    next.push(snapshot);
    next.sort((a, b) => a.time - b.time);
    const limit = this.historyLimitValue;
    this.history = next.length > limit ? next.slice(next.length - limit) : next;
    this.hoverCache = null;
    return snapshot;
  }

  private enqueue(bids: readonly DepthLevel[], asks: readonly DepthLevel[]): void {
    this.streamed = { bids: levels(bids), asks: levels(asks) };
    if (this.heatmap) this.recordBook(this.streamed.bids, this.streamed.asks);
    if (this.frame !== null) return;
    if (typeof requestAnimationFrame !== "function") {
      this.paintPaths();
      this.scheduleRefresh();
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.paintPaths();
      this.scheduleRefresh();
    });
  }

  /** A trailing refresh renders the latest model and never queues twice. */
  private scheduleRefresh(): void {
    if (this.refreshTimer !== null) return;
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      this.requestUpdate();
    }, SUMMARY_REFRESH_MS);
  }

  private cancelRefresh(): void {
    if (this.refreshTimer !== null) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
  }

  private get isRtl(): boolean {
    try {
      return getDirection(this) === "rtl";
    } catch {
      return false;
    }
  }

  private paintPaths(): void {
    if (this.heatmap) return;
    const model = this.model;
    const geometry = depthChartGeometry(
      model,
      DEPTH_CHART_WIDTH,
      this.plotHeight,
      this.direction === "rtl",
    );
    const root = this.renderRoot;
    if (!root) return;

    for (const [selector, path] of [
      ['[part~="bid-area"]', geometry.bidArea],
      ['[part~="ask-area"]', geometry.askArea],
      ['[part~="bid-line"]', geometry.bidLine],
      ['[part~="ask-line"]', geometry.askLine],
    ] as const) {
      root.querySelector(selector)?.setAttribute("d", path);
    }

    const midline = root.querySelector('[part~="midline"] line');
    if (midline) {
      midline.setAttribute("x1", String(geometry.midX));
      midline.setAttribute("x2", String(geometry.midX));
    }

    const band = root.querySelector('[part~="midline"] .spread-band');
    if (band && model.bids.length > 0 && model.asks.length > 0 && this.showSpread) {
      const bidX = geometry.priceToX(model.bestBid);
      const askX = geometry.priceToX(model.bestAsk);
      band.setAttribute("x", String(Math.min(bidX, askX)));
      band.setAttribute("width", String(Math.abs(askX - bidX)));
    }
  }

  private get plotHeight(): number {
    const height = Number(this.height);
    if (!Number.isFinite(height)) return DEFAULT_HEIGHT;
    return Math.max(MIN_HEIGHT, Math.round(height));
  }

  private get priceDigits(): number {
    return precision(this.pricePrecision, 2);
  }

  private get quantityDigits(): number {
    return precision(this.quantityPrecision, 3);
  }

  private get model(): DepthModel {
    const mid = Number(this.midPrice);
    return normalizeDepth(
      this.streamed?.bids ?? levels(this.bids),
      this.streamed?.asks ?? levels(this.asks),
      {
        midPrice: Number.isFinite(mid) && mid > 0 ? mid : 0,
        maxLevels: Number(this.maxLevels) || 0,
      },
    );
  }

  private formatPrice(value: number): string {
    return formatValue(value, {
      minimumFractionDigits: this.priceDigits,
      maximumFractionDigits: this.priceDigits,
    });
  }

  private formatQuantity(value: number): string {
    return formatValue(value, {
      minimumFractionDigits: this.quantityDigits,
      maximumFractionDigits: this.quantityDigits,
    });
  }

  private formatShare(value: number): string {
    return formatValue(value, {
      format: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  }

  private formatTime(value: number): string {
    if (!Number.isFinite(value)) return "";
    try {
      return formatDate(value * 1000, "", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "UTC",
      });
    } catch {
      return String(value);
    }
  }

  /**
   * Snapshots for the heatmap.
   *
   * A book set through props has no history, so one synthetic column keeps the
   * heatmap useful until the feed calls `setBookHistory` or `appendBook`.
   */
  private get renderHistory(): DepthSnapshot[] {
    if (this.history.length > 0) return this.history;
    const bids = levels(this.streamed?.bids ?? this.bids);
    const asks = levels(this.streamed?.asks ?? this.asks);
    if (bids.length === 0 && asks.length === 0) return [];
    return [{ time: 0, bids, asks }];
  }

  private heatmapColor(cell: DepthHeatmapCell): string {
    const intensity = clamp(Number.isFinite(cell.intensity) ? cell.intensity : 0, 0, 1);
    const percent = Math.round(10 + intensity * 90);
    const high =
      cell.side === "bid"
        ? "var(--anga-chart-up, var(--anga-color-gain))"
        : "var(--anga-chart-down, var(--anga-color-danger))";
    return `color-mix(in oklab, ${high} ${percent}%, var(--anga-chart-bg, var(--anga-color-bg)))`;
  }

  private startObserving(): void {
    if (this.resizeObserver) {
      this.measure();
      return;
    }
    if (typeof ResizeObserver !== "function") {
      this.measure();
      return;
    }
    const plot = this.renderRoot.querySelector(".plot");
    if (!plot) return;
    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(plot);
    this.measure();
  }

  private measure(): void {
    const plot = this.renderRoot.querySelector<HTMLElement>(".plot");
    if (!plot) return;
    const width = plot.clientWidth || plot.getBoundingClientRect().width;
    if (!(width > 0)) return;
    const rounded = Math.round(width * 100) / 100;
    if (Math.abs(rounded - this.measuredWidth) < 0.5) return;
    this.measuredWidth = rounded;
  }

  private heatmapHitAt(event: MouseEvent): DepthHeatmapHit | null {
    const model = this.heatmapView;
    if (!model || model.cells.length === 0) return null;
    const plot = this.renderRoot.querySelector<HTMLElement>(".plot");
    if (!plot) return null;
    const rect = plot.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const x = clamp(((event.clientX - rect.left) / rect.width) * model.width, 0, model.width);
    const y = clamp(((event.clientY - rect.top) / rect.height) * model.height, 0, model.height);
    let best: DepthHeatmapCell | null = null;
    let distance = Number.POSITIVE_INFINITY;

    for (const cell of model.cells) {
      const dx = x - (cell.x + cell.width / 2);
      const dy = y - (cell.y + cell.height / 2);
      const next = dx * dx + dy * dy;
      if (next < distance) {
        distance = next;
        best = cell;
      }
    }
    if (!best) return null;

    const snapshot = model.snapshots[best.timeIndex];
    return {
      cell: best,
      time: snapshot?.time ?? 0,
      cumulative: this.cumulativeForCell(model, snapshot, best),
    };
  }

  private cumulativeForCell(
    model: DepthHeatmapModel,
    snapshot: DepthSnapshot | undefined,
    cell: DepthHeatmapCell,
  ): number {
    if (!snapshot) return cell.size;
    let depth = this.hoverCache?.time === snapshot.time ? this.hoverCache.model : null;
    if (!depth) {
      depth = normalizeDepth(snapshot.bids, snapshot.asks);
      this.hoverCache = { time: snapshot.time, model: depth };
    }
    const step = (model.priceMax - model.priceMin) / Math.max(1, model.rows);
    const edge = cell.side === "bid" ? cell.price - step / 2 : cell.price + step / 2;
    const sideLevels = cell.side === "bid" ? depth.bids : depth.asks;
    const total = cumulativeAt(sideLevels, edge, cell.side);
    return Number.isFinite(total) ? Math.max(0, total) : cell.size;
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.heatmap) {
      const hit = this.heatmapHitAt(event);
      if (!hit) return;
      const current = this.activeCell;
      if (
        current &&
        current.timeIndex === hit.cell.timeIndex &&
        current.side === hit.cell.side &&
        current.price === hit.cell.price
      ) {
        return;
      }
      this.activeCell = hit.cell;
      this.requestUpdate();
      return;
    }

    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const model = this.model;
    if (model.bids.length === 0 && model.asks.length === 0) return;

    const rect = target.getBoundingClientRect();
    if (!(rect.width > 0)) return;
    const fraction = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const span = model.priceMax - model.priceMin;
    const price =
      span > 0
        ? this.direction === "rtl"
          ? model.priceMax - fraction * span
          : model.priceMin + fraction * span
        : model.mid;
    const hit = nearestDepthHit(model, price);
    if (!hit) return;

    if (
      this.active &&
      this.active.side === hit.side &&
      this.active.price === hit.price &&
      this.active.cumulative === hit.cumulative
    ) {
      return;
    }
    this.active = hit;
    this.requestUpdate();
  };

  private readonly handlePointerLeave = (): void => {
    if (!this.active && !this.activeCell) return;
    this.active = null;
    this.activeCell = null;
    this.requestUpdate();
  };

  private readonly handlePlotClick = (event: MouseEvent): void => {
    if (!this.heatmap) return;
    const hit = this.heatmapHitAt(event);
    if (!hit) return;
    this.activeCell = hit.cell;
    this.emit<DepthHeatmapSelectDetail>("cell-select", {
      time: hit.time,
      price: hit.cell.price,
      size: hit.cell.size,
      side: hit.cell.side,
      cumulative: hit.cumulative,
    });
    this.requestUpdate();
  };

  private tableCaption(state: "ready" | "loading" | "error" | "empty"): string {
    const cap = levelCap(this.summaryLevels);
    const capText =
      cap > 0
        ? `Showing up to ${cap} levels per side, nearest the mid.`
        : "Showing all levels per side.";
    const suffix =
      state === "loading"
        ? " Loading order book."
        : state === "error"
          ? " Order book unavailable."
          : state === "empty"
            ? " No levels."
            : "";
    return `${this.accessibleLabel} order book depth. ${capText}${suffix}`;
  }

  private get accessibleLabel(): string {
    const label = typeof this.label === "string" ? this.label.trim() : "";
    return label || "Order book depth";
  }

  /** Re-snap an active crosshair after the book moved under it. */
  private resolveActive(model: DepthModel, hasChart: boolean): DepthHit | null {
    if (!hasChart || !this.active) return null;
    return nearestDepthHit(model, this.active.price);
  }

  override render() {
    const model = this.model;
    const rtl = this.isRtl;
    this.direction = rtl ? "rtl" : "ltr";
    const height = this.plotHeight;
    const width = DEPTH_CHART_WIDTH;
    const geometry = depthChartGeometry(model, width, height, rtl);
    const heatmapModel = this.heatmap
      ? depthHeatmapModel(this.renderHistory, {
          width,
          height,
          historyLimit: this.historyLimitValue,
          mode: this.heatmapModeValue,
          rtl,
        })
      : null;
    this.heatmapView = heatmapModel;
    const heatmapTicks = heatmapModel
      ? depthHeatmapTicks(heatmapModel)
      : { priceTicks: [], timeTicks: [] };
    const heatmapSummary = heatmapModel
      ? depthHeatmapSummary(heatmapModel, {
          label: this.accessibleLabel,
          formatPrice: (value) => this.formatPrice(value),
          formatSize: (value) => this.formatQuantity(value),
        })
      : "";
    const errorText = typeof this.error === "string" ? this.error.trim() : "";
    const loading = Boolean(this.loading);
    const hasData = heatmapModel
      ? heatmapModel.cells.length > 0
      : model.bids.length > 0 || model.asks.length > 0;
    const hasChart = hasData && !loading && errorText.length === 0;
    const state: "ready" | "loading" | "error" | "empty" = loading
      ? "loading"
      : errorText.length > 0
        ? "error"
        : hasData
          ? "ready"
          : "empty";
    const rows = state === "ready" ? depthTableRows(model, this.summaryLevels) : [];
    const active = this.heatmap ? null : this.resolveActive(model, hasChart);
    const activeCell =
      this.heatmap && heatmapModel && this.activeCell
        ? (heatmapModel.cells.find(
            (cell) =>
              cell.timeIndex === this.activeCell?.timeIndex &&
              cell.side === this.activeCell?.side &&
              cell.price === this.activeCell?.price,
          ) ?? null)
        : null;
    const activeSnapshot =
      activeCell && heatmapModel ? heatmapModel.snapshots[activeCell.timeIndex] : undefined;
    const activeTime = activeSnapshot?.time ?? 0;
    const activeCumulative =
      activeCell && heatmapModel
        ? this.cumulativeForCell(heatmapModel, activeSnapshot, activeCell)
        : 0;
    const spread = Math.max(0, model.spread);
    const spreadPercent = formatValue(Math.max(0, model.spreadPercent), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const crossX = active ? geometry.priceToX(active.price) : 0;
    const crossY = active ? geometry.cumulativeToY(active.cumulative) : 0;
    const tooltipX = active ? clamp((crossX / width) * 100, 0, 100) : 0;
    const tooltipY = active ? clamp((crossY / height) * 100, 0, 100) : 0;

    const bandVisible =
      hasChart && this.showSpread && model.bids.length > 0 && model.asks.length > 0;
    const bidX = bandVisible ? geometry.priceToX(model.bestBid) : 0;
    const askX = bandVisible ? geometry.priceToX(model.bestAsk) : 0;
    const bandX = Math.min(bidX, askX);
    const bandWidth = Math.abs(askX - bidX);

    const columnWidth =
      heatmapModel && heatmapModel.columns > 0 ? width / heatmapModel.columns : width;
    const bidLegendTicks = niceTicks(0, Math.max(1, heatmapModel?.maxBid ?? 0), 3);
    const askLegendTicks = niceTicks(0, Math.max(1, heatmapModel?.maxAsk ?? 0), 3);
    const plotWidthPx = this.measuredWidth > 0 ? this.measuredWidth : width;
    const anchorX = activeCell ? ((activeCell.x + activeCell.width / 2) / width) * plotWidthPx : 0;
    const anchorY = activeCell ? ((activeCell.y + activeCell.height / 2) / height) * height : 0;
    const heatmapPosition = activeCell
      ? clampTooltip(
          anchorX,
          anchorY,
          { x: 0, y: 0, width: 220, height: 132 },
          { x: 0, y: 0, width: plotWidthPx, height },
          10,
        )
      : { x: 0, y: 0 };

    return html`
      <div
        part="root"
        class="chart depth-chart${this.heatmap ? " heatmap-mode" : ""}"
        style="--anga-chart-height:${height}px"
      >
        <div class="frame">
          ${
            heatmapModel
              ? html`
                  <div class="heatmap-y-axis" aria-hidden="true" ?hidden=${!hasChart}>
                    ${heatmapTicks.priceTicks.map((tick) => {
                      const span = heatmapModel.priceMax - heatmapModel.priceMin;
                      const top =
                        span > 0
                          ? clamp(100 - ((tick - heatmapModel.priceMin) / span) * 100, 2, 98)
                          : 50;
                      return html`<span style="top:${top}%">${this.formatPrice(tick)}</span>`;
                    })}
                  </div>
                `
              : nothing
          }
          <div
            class="plot"
            @pointermove=${this.handlePointerMove}
            @pointerleave=${this.handlePointerLeave}
            @click=${this.handlePlotClick}
          >
            <svg
              part="svg"
              class="svg depth-svg"
              role="img"
              aria-label=${this.accessibleLabel}
              aria-describedby=${CAPTION_ID}
              viewBox="0 0 ${width} ${height}"
              preserveAspectRatio="none"
              width="100%"
              height=${height}
              ?hidden=${!hasChart}
            >
              <g part="grid" class="grid" ?hidden=${!hasChart || this.heatmap}>
                ${geometry.quantityTicks.map(
                  (tick) => svg`
                    <line
                      x1="0"
                      y1=${geometry.cumulativeToY(tick)}
                      x2=${width}
                      y2=${geometry.cumulativeToY(tick)}
                    ></line>
                  `,
                )}
                ${geometry.priceTicks.map(
                  (tick) => svg`
                    <line
                      x1=${geometry.priceToX(tick)}
                      y1="0"
                      x2=${geometry.priceToX(tick)}
                      y2=${height}
                    ></line>
                  `,
                )}
              </g>
              <path
                part="bid-area"
                class="bid-area"
                d=${geometry.bidArea}
                ?hidden=${!hasChart || this.heatmap || model.bids.length === 0}
              ></path>
              <path
                part="ask-area"
                class="ask-area"
                d=${geometry.askArea}
                ?hidden=${!hasChart || this.heatmap || model.asks.length === 0}
              ></path>
              <path
                part="bid-line"
                class="bid depth-line"
                d=${geometry.bidLine}
                ?hidden=${!hasChart || this.heatmap || model.bids.length === 0}
              ></path>
              <path
                part="ask-line"
                class="ask depth-line"
                d=${geometry.askLine}
                ?hidden=${!hasChart || this.heatmap || model.asks.length === 0}
              ></path>
              <g part="midline" class="midline-group" ?hidden=${!hasChart || this.heatmap}>
                <rect
                  class="spread-band"
                  x=${bandX}
                  y="0"
                  width=${bandWidth}
                  height=${height}
                  ?hidden=${!bandVisible}
                ></rect>
                <line
                  class="midline"
                  x1=${geometry.midX}
                  x2=${geometry.midX}
                  y1="0"
                  y2=${height}
                ></line>
              </g>
              <g part="crosshair" class="crosshair" ?hidden=${!active}>
                ${
                  active
                    ? svg`
                        <line
                          class="crosshair-line"
                          x1=${crossX}
                          x2=${crossX}
                          y1="0"
                          y2=${height}
                        ></line>
                        <line
                          class="crosshair-line"
                          x1="0"
                          x2=${width}
                          y1=${crossY}
                          y2=${crossY}
                        ></line>
                        <circle class="crosshair-dot" cx=${crossX} cy=${crossY} r="4"></circle>
                      `
                    : nothing
                }
              </g>
              <g part="heatmap" class="heatmap-layer" ?hidden=${!this.heatmap || !hasChart}>
                ${
                  heatmapModel
                    ? heatmapModel.cells.map(
                        (cell) => svg`
                          <rect
                            part="heatmap-cell"
                            class="heatmap-cell"
                            data-side=${cell.side}
                            x=${cell.x}
                            y=${cell.y}
                            width=${cell.width}
                            height=${cell.height}
                            style="fill:${this.heatmapColor(cell)}"
                          ></rect>
                        `,
                      )
                    : nothing
                }
                <g part="heatmap-mid" class="heatmap-mid">
                  ${
                    heatmapModel
                      ? heatmapModel.mids.map(
                          (mid) => svg`
                            <line
                              class="heatmap-mid-line"
                              x1=${clamp(mid.x - columnWidth / 2, 0, width)}
                              x2=${clamp(mid.x + columnWidth / 2, 0, width)}
                              y1=${mid.y}
                              y2=${mid.y}
                            ></line>
                          `,
                        )
                      : nothing
                  }
                </g>
                ${
                  activeCell
                    ? svg`
                        <rect
                          class="heatmap-active"
                          x=${activeCell.x}
                          y=${activeCell.y}
                          width=${activeCell.width}
                          height=${activeCell.height}
                        ></rect>
                      `
                    : nothing
                }
              </g>
              ${
                !this.heatmap || !heatmapModel || heatmapModel.cells.length === 0
                  ? svg`
                      <rect
                        part="heatmap-cell"
                        class="heatmap-cell"
                        x="0"
                        y="0"
                        width="0"
                        height="0"
                        hidden
                      ></rect>
                    `
                  : nothing
              }
            </svg>
            <div
              part="tooltip"
              class=${this.heatmap ? "tooltip heatmap-tooltip" : "tooltip depth-tooltip"}
              data-placement=${this.heatmap ? nothing : tooltipY < 30 ? "below" : "above"}
              style=${
                this.heatmap
                  ? `left:${heatmapPosition.x}px;top:${heatmapPosition.y}px`
                  : `left:${tooltipX}%;top:${tooltipY}%`
              }
              ?hidden=${this.heatmap ? !activeCell : !active}
            >
              ${
                this.heatmap && activeCell
                  ? html`
                      <div class="tooltip-title">${activeCell.side === "bid" ? "Bid" : "Ask"}</div>
                      <div class="tooltip-row">
                        <span>Time</span>
                        <span class="tooltip-value">${this.formatTime(activeTime)}</span>
                      </div>
                      <div class="tooltip-row">
                        <span>Price</span>
                        <span class="tooltip-value">${this.formatPrice(activeCell.price)}</span>
                      </div>
                      <div class="tooltip-row">
                        <span>Size</span>
                        <span class="tooltip-value">${this.formatQuantity(activeCell.size)}</span>
                      </div>
                      <div class="tooltip-row">
                        <span>Cumulative</span>
                        <span class="tooltip-value">${this.formatQuantity(activeCumulative)}</span>
                      </div>
                    `
                  : active
                    ? html`
                        <div class="tooltip-title">${active.side === "bid" ? "Bid" : "Ask"}</div>
                        <div class="tooltip-row">
                          <span>Price</span>
                          <span class="tooltip-value">${this.formatPrice(active.price)}</span>
                        </div>
                        <div class="tooltip-row">
                          <span>Size</span>
                          <span class="tooltip-value">${this.formatQuantity(active.size)}</span>
                        </div>
                        <div class="tooltip-row">
                          <span>Cumulative</span>
                          <span class="tooltip-value"
                            >${this.formatQuantity(active.cumulative)}</span
                          >
                        </div>
                        <div class="tooltip-row">
                          <span>Share</span>
                          <span class="tooltip-value">${this.formatShare(active.share)}</span>
                        </div>
                      `
                    : nothing
              }
            </div>
            <p
              part="empty"
              class="empty depth-state"
              ?hidden=${hasChart || loading || errorText.length > 0}
            >
              ${this.emptyText}
            </p>
            <p part="loading" class="loading depth-state" ?hidden=${!loading}>Loading order book</p>
            <p
              part="error"
              class="error depth-state"
              role="alert"
              ?hidden=${loading || errorText.length === 0}
            >
              ${errorText}
            </p>
          </div>
          <div class="axis depth-axis" aria-hidden="true" ?hidden=${!hasChart || this.heatmap}>
            ${geometry.priceTicks.map((tick) => {
              const left = clamp((geometry.priceToX(tick) / width) * 100, 0, 100);
              const align = left <= 0.5 ? "start" : left >= 99.5 ? "end" : nothing;
              return html`
                <span data-align=${align} style="left:${left}%">${this.formatPrice(tick)}</span>
              `;
            })}
          </div>
          <div
            part="heatmap-time-axis"
            class="axis depth-axis heatmap-time-axis"
            aria-hidden="true"
            ?hidden=${!hasChart || !this.heatmap}
          >
            ${heatmapTicks.timeTicks.map((tick) => {
              const left = clamp((tick.x / width) * 100, 0, 100);
              const align = left <= 0.5 ? "start" : left >= 99.5 ? "end" : nothing;
              return html`
                <span data-align=${align} style="left:${left}%">${this.formatTime(tick.time)}</span>
              `;
            })}
          </div>
        </div>
        <div part="heatmap-legend" class="heatmap-legend" ?hidden=${!this.heatmap || !hasChart}>
          <span class="heatmap-legend-side">
            <span class="heatmap-legend-swatch bid" aria-hidden="true"></span>
            Bid
            <span class="heatmap-legend-ticks">
              ${bidLegendTicks.map((tick) => html`<span>${this.formatQuantity(tick)}</span>`)}
            </span>
          </span>
          <span class="heatmap-legend-side">
            <span class="heatmap-legend-swatch ask" aria-hidden="true"></span>
            Ask
            <span class="heatmap-legend-ticks">
              ${askLegendTicks.map((tick) => html`<span>${this.formatQuantity(tick)}</span>`)}
            </span>
          </span>
          <span class="summary-note"
            >${this.heatmapModeValue === "cumulative" ? "Cumulative" : "Size"}</span
          >
        </div>
        <p
          part="summary"
          class="depth-summary"
          role=${this.live ? "status" : nothing}
          aria-live=${this.live ? "polite" : nothing}
          aria-atomic=${this.live ? "true" : nothing}
          ?hidden=${!hasChart}
        >
          ${
            this.heatmap
              ? html`<span class="summary-note">${heatmapSummary}</span>`
              : html`
                  <span class="summary-item">
                    <span class="summary-label">Mid</span>
                    <span class="summary-value">${this.formatPrice(model.mid)}</span>
                  </span>
                  <span class="summary-item" ?hidden=${!this.showSpread}>
                    <span class="summary-label">Spread</span>
                    <span class="summary-value">${this.formatPrice(spread)}</span>
                    <span class="summary-note">(${spreadPercent}%)</span>
                  </span>
                `
          }
        </p>
        <table part="table" class="table visually-hidden">
          <caption id=${CAPTION_ID}>
            ${this.tableCaption(state)}
          </caption>
          <thead>
            <tr>
              <th scope="col">Side</th>
              <th scope="col">Price</th>
              <th scope="col">Size</th>
              <th scope="col">Cumulative</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(
              (row) => html`
                <tr>
                  <th scope="row">${row.side === "bid" ? "Bid" : "Ask"}</th>
                  <td>${this.formatPrice(row.price)}</td>
                  <td>${this.formatQuantity(row.size)}</td>
                  <td>${this.formatQuantity(row.cumulative)}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }
}

defineElement("anga-depth-chart", AngaDepthChart);
