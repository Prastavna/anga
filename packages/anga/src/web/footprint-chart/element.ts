import { css, html, nothing, svg, type PropertyValues } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { chartStyles, clamp, clampTooltip } from "../chart/core/index.ts";
import {
  clampMaxBars,
  footprintGeometry,
  type FootprintBar,
  type FootprintBarGeometry,
  type FootprintCellGeometry,
  type FootprintGeometry,
} from "../chart/core/footprint.ts";
import { footprintChartManifest } from "./manifest.ts";
import {
  FOOTPRINT_TABLE_ROWS,
  buildFootprintSnapshot,
  footprintCellAnnouncement,
  footprintCellSelection,
  footprintInstructions,
  formatCellVolume,
  formatDelta as formatDeltaValue,
  formatFootprintStamp,
  formatFootprintTime,
  formatPrice as formatPriceValue,
  formatVolume as formatVolumeValue,
  pricePrecision,
  readFootprintBars,
  valueAreaFraction,
  type FootprintCellSelection,
  type FootprintMode,
  type FootprintSnapshot,
} from "./model.ts";

export type { FootprintBar, FootprintLevel } from "../chart/core/footprint.ts";
export type { FootprintMode } from "./model.ts";

/** Logical width used before the first measurement. */
export const FOOTPRINT_CHART_WIDTH = 1000;

const DEFAULT_HEIGHT = 300;
const MIN_HEIGHT = 120;

/** Minimum gap between summary and table refreshes during a stream. */
const SUMMARY_REFRESH_MS = 250;

/** The caption id. Shadow roots isolate ids, so a fixed value is safe. */
const CAPTION_ID = "anga-footprint-chart-caption";

interface ActiveCell {
  time: number;
  price: number;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * A trading footprint (cluster) chart.
 *
 * Each bar is a column of price levels. Bid and ask volume sit side by side in
 * `bid-ask` mode; `delta` and `total` modes summarise each cell. The point of
 * control is outlined, the value area is shaded and the total volume profile
 * sits in a side gutter. A hidden table carries the same numbers for assistive
 * technology, and interactive mode adds a crosshair, a tooltip and keyboard
 * navigation.
 */
export class AngaFootprintChart extends AngaElement {
  static override manifest = footprintChartManifest;

  static override properties = {
    bars: { type: Array, attribute: false },
    label: { type: String },
    height: { type: Number },
    pricePrecision: { type: Number, attribute: "price-precision" },
    mode: { type: String, reflect: true },
    valueArea: { type: Number, attribute: "value-area" },
    showPoc: { type: Boolean, attribute: "show-poc", reflect: true },
    showValueArea: { type: Boolean, attribute: "show-value-area", reflect: true },
    showProfile: { type: Boolean, attribute: "show-profile", reflect: true },
    locale: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
    loading: { type: Boolean, reflect: true },
    maxBars: { type: Number, attribute: "max-bars" },
    interactive: { type: Boolean, reflect: true },
  };

  declare bars: FootprintBar[];
  declare label: string;
  declare height: number;
  declare pricePrecision: number;
  declare mode: FootprintMode;
  declare valueArea: number;
  declare showPoc: boolean;
  declare showValueArea: boolean;
  declare showProfile: boolean;
  declare locale: string;
  declare emptyText: string;
  declare loading: boolean;
  declare maxBars: number;
  declare interactive: boolean;

  private readonly helpId = nextId("anga-footprint-help");
  /** Streaming data. Kept out of the reactive props on purpose. */
  private streamed: FootprintBar[] | null = null;
  /** Throttled summary and table snapshot. */
  private snapshot: FootprintSnapshot | null = null;
  private summaryTimer: ReturnType<typeof setTimeout> | null = null;
  private active: ActiveCell | null = null;
  private activeSource: "pointer" | "keyboard" = "keyboard";
  private announcement = "";
  /** Cached to keep the streaming frame off `getComputedStyle`. */
  private direction: "ltr" | "rtl" = "ltr";
  private viewWidth = FOOTPRINT_CHART_WIDTH;
  private resizeObserver: ResizeObserver | null = null;
  /** Render results, used by pointer hit testing and tooltip placement. */
  private layout: FootprintGeometry | null = null;
  private activeCell: FootprintCellGeometry | null = null;

  constructor() {
    super();
    this.bars = [];
    this.label = "Footprint chart";
    this.height = DEFAULT_HEIGHT;
    this.pricePrecision = 2;
    this.mode = "bid-ask";
    this.valueArea = 0.7;
    this.showPoc = true;
    this.showValueArea = true;
    this.showProfile = true;
    this.locale = "";
    this.emptyText = "No data";
    this.loading = false;
    this.maxBars = 120;
    this.interactive = false;
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .footprint-chart {
        --anga-chart-footprint-axis-height: 1.25rem;
        --anga-chart-footprint-tooltip-gap: var(--anga-space-1, 0.25rem);
        --anga-chart-footprint-summary-gap: var(--anga-space-3, 0.75rem);
      }

      .plot {
        position: relative;
        block-size: var(--anga-chart-height, 300px);
        touch-action: pan-y;
      }

      .footprint-svg {
        block-size: 100%;
        overflow: hidden;
        border-radius: var(--anga-radius-sm, 0);
      }

      .cell-bid {
        fill: var(--anga-chart-up, var(--anga-color-gain));
        stroke: none;
      }

      .cell-ask {
        fill: var(--anga-chart-down, var(--anga-color-danger));
        stroke: none;
      }

      .cell-delta[data-sign="gain"] {
        fill: var(--anga-color-gain);
      }

      .cell-delta[data-sign="danger"] {
        fill: var(--anga-color-danger);
      }

      .cell-delta[data-sign="flat"] {
        fill: var(--anga-chart-grid, var(--anga-color-border));
      }

      .cell-total {
        fill: var(--anga-chart-total-fill, var(--anga-chart-level, var(--anga-color-accent)));
      }

      .value-area {
        fill: var(--anga-chart-value-area, var(--anga-chart-grid, var(--anga-color-border)));
        fill-opacity: var(--anga-chart-value-area-opacity, 0.16);
        stroke: none;
      }

      .profile-bar {
        fill: var(--anga-chart-profile, var(--anga-chart-level, var(--anga-color-accent)));
        fill-opacity: var(--anga-chart-profile-opacity, 0.32);
        stroke: none;
      }

      .poc-cell {
        fill: none;
        stroke: var(--anga-chart-level, var(--anga-color-accent));
        stroke-width: var(--anga-chart-poc-width, 1.5px);
        vector-effect: non-scaling-stroke;
      }

      .cell-value {
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }

      .footprint-dense .cell-value {
        font-size: var(--anga-chart-footprint-dense-font, 0.625rem);
      }

      /* Numeric runs keep their sign on the left in a right-to-left subtree. */
      .cell-value,
      .axis-text,
      .footprint-axis span,
      .summary-value,
      .footprint-tooltip .tooltip-value,
      .footprint-tooltip .tooltip-title {
        direction: ltr;
        unicode-bidi: isolate;
      }

      .bid-value {
        fill: var(--anga-chart-up, var(--anga-color-gain));
      }

      .ask-value {
        fill: var(--anga-chart-down, var(--anga-color-danger));
      }

      .delta-value[data-sign="gain"] {
        fill: var(--anga-color-gain);
      }

      .delta-value[data-sign="danger"] {
        fill: var(--anga-color-danger);
      }

      .delta-value[data-sign="flat"] {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
      }

      .total-value {
        fill: var(--anga-chart-cell-fg, var(--anga-color-fg));
      }

      .axis-text {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }

      .axis-line {
        stroke: var(--anga-chart-grid, var(--anga-color-border));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        stroke-dasharray: 2 4;
      }

      .cell-highlight {
        fill: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
        vector-effect: non-scaling-stroke;
      }

      .footprint-tooltip {
        white-space: nowrap;
      }

      .footprint-tooltip-note {
        color: var(--anga-chart-level, var(--anga-color-accent));
        font-weight: 600;
      }

      .footprint-axis {
        position: relative;
        display: block;
        block-size: var(--anga-chart-footprint-axis-height, 1.25rem);
        margin: 0;
        padding: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .footprint-axis span {
        position: absolute;
        inset-block-start: 0;
        transform: translateX(-50%);
        font-size: var(--anga-font-size-xs, 0.75rem);
        white-space: nowrap;
      }

      .footprint-axis span[data-align="start"] {
        transform: none;
      }

      .footprint-axis span[data-align="end"] {
        transform: translateX(-100%);
      }

      .footprint-summary {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: var(--anga-chart-footprint-summary-gap, 0.75rem);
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

      .footprint-legend-item {
        cursor: default;
      }

      .legend-swatch.bid {
        background: var(--anga-chart-up, var(--anga-color-gain));
      }

      .legend-swatch.ask {
        background: var(--anga-chart-down, var(--anga-color-danger));
      }

      .legend-swatch.gain {
        background: var(--anga-color-gain);
      }

      .legend-swatch.danger {
        background: var(--anga-color-danger);
      }

      .legend-swatch.total {
        background: var(--anga-chart-level, var(--anga-color-accent));
      }

      .legend-swatch.level {
        background: var(--anga-chart-level, var(--anga-color-accent));
      }

      .legend-swatch.value-area {
        background: var(--anga-chart-value-area, var(--anga-chart-grid, var(--anga-color-border)));
        opacity: 0.6;
      }

      .legend-swatch.profile {
        background: var(--anga-chart-profile, var(--anga-chart-level, var(--anga-color-accent)));
        opacity: 0.5;
      }

      .plot .loading {
        position: absolute;
        inset: 0;
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .footprint-chart [hidden] {
        display: none !important;
      }

      @media (forced-colors: active) {
        .cell-bid,
        .cell-ask,
        .cell-delta,
        .cell-total,
        .value-area,
        .profile-bar {
          fill: CanvasText;
        }

        .poc-cell,
        .cell-highlight {
          stroke: Highlight;
        }

        .cell-value,
        .axis-text {
          fill: CanvasText;
        }
      }
    `,
  ];

  /**
   * Replace the bars.
   *
   * The SVG repaints on the next Lit update. The summary and the table use a
   * snapshot that refreshes at most every 250 ms, so a live region never
   * announces every streamed frame.
   */
  setBars(bars: readonly FootprintBar[]): void {
    this.streamed = readFootprintBars(bars);
    this.trimStreamed();
    this.paint();
  }

  /** Append one bar, or merge it by time when the time repeats. */
  appendBar(bar: FootprintBar): void {
    const clean = readFootprintBars([bar])[0];
    if (!clean) return;
    const next = this.streamed ?? readFootprintBars(this.bars).slice();
    const last = next[next.length - 1];
    next.push(clean);
    if (last && clean.time < last.time) next.sort((a, b) => a.time - b.time);
    this.streamed = next;
    this.trimStreamed();
    this.paint();
  }

  /** Replace the bar with the same time, or append it when the time is new. */
  updateBar(bar: FootprintBar): void {
    const clean = readFootprintBars([bar])[0];
    if (!clean) return;
    const next = this.streamed ?? readFootprintBars(this.bars).slice();
    let replaced = false;
    for (let index = next.length - 1; index >= 0; index -= 1) {
      if (next[index].time === clean.time) {
        next[index] = clean;
        replaced = true;
        break;
      }
    }
    if (!replaced) next.push(clean);
    next.sort((a, b) => a.time - b.time);
    this.streamed = next;
    this.trimStreamed();
    this.paint();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.direction = this.isRtl ? "rtl" : "ltr";
    if (this.streamed) {
      this.snapshot = this.buildSnapshot();
      this.requestUpdate();
    }
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        this.applyWidth(width);
      });
      this.resizeObserver.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.cancelSummary();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this.hasUpdated) return;
    if (changed.has("bars")) {
      this.streamed = null;
      this.snapshot = null;
      this.active = null;
      this.announcement = "";
      this.cancelSummary();
    }
    if (changed.has("maxBars") || changed.has("valueArea")) {
      this.snapshot = null;
    }
    if (changed.has("interactive") && !this.interactive) {
      this.active = null;
      this.announcement = "";
    }
  }

  protected override updated(): void {
    if (this.snapshot === null) this.snapshot = this.buildSnapshot();
    this.positionTooltip();
  }

  private paint(): void {
    this.requestUpdate();
    if (this.snapshot === null || this.snapshot.summary === null) {
      this.snapshot = this.buildSnapshot();
      return;
    }
    this.scheduleSummary();
  }

  private buildSnapshot(): FootprintSnapshot {
    return buildFootprintSnapshot(this.source, {
      maxBars: this.barLimit,
      valueArea: this.valueAreaFraction,
    });
  }

  /** A trailing refresh renders the latest snapshot and never queues twice. */
  private scheduleSummary(): void {
    if (this.summaryTimer !== null) return;
    this.summaryTimer = setTimeout(() => {
      this.summaryTimer = null;
      this.snapshot = this.buildSnapshot();
      this.requestUpdate();
    }, SUMMARY_REFRESH_MS);
  }

  private cancelSummary(): void {
    if (this.summaryTimer !== null) clearTimeout(this.summaryTimer);
    this.summaryTimer = null;
  }

  private trimStreamed(): void {
    const limit = Math.max(FOOTPRINT_TABLE_ROWS, this.barLimit);
    const data = this.streamed;
    if (data && data.length > limit) {
      this.streamed = data.slice(data.length - limit);
    }
  }

  private applyWidth(width: number): void {
    if (!(width > 0)) return;
    const next = Math.max(1, Math.round(width));
    if (Math.abs(next - this.viewWidth) < 1) return;
    this.viewWidth = next;
    this.requestUpdate();
  }

  private get isRtl(): boolean {
    try {
      return getDirection(this) === "rtl";
    } catch {
      return false;
    }
  }

  private get source(): readonly FootprintBar[] {
    if (this.streamed) return this.streamed;
    return Array.isArray(this.bars) ? this.bars : [];
  }

  private get barLimit(): number {
    return clampMaxBars(this.maxBars);
  }

  private get valueAreaFraction(): number {
    return valueAreaFraction(this.valueArea);
  }

  private get plotHeight(): number {
    const height = Number(this.height);
    if (!Number.isFinite(height)) return DEFAULT_HEIGHT;
    return Math.max(MIN_HEIGHT, Math.round(height));
  }

  private get priceDigits(): number {
    return pricePrecision(this.pricePrecision);
  }

  private get viewMode(): FootprintMode {
    return this.mode === "delta" || this.mode === "total" ? this.mode : "bid-ask";
  }

  private get accessibleLabel(): string {
    const label = typeof this.label === "string" ? this.label.trim() : "";
    return label || "Footprint chart";
  }

  private formatPrice(value: number): string {
    return formatPriceValue(value, this.priceDigits, this.locale);
  }

  private formatVolume(value: number): string {
    return formatVolumeValue(value, this.locale);
  }

  private formatDelta(value: number): string {
    return formatDeltaValue(value, this.locale);
  }

  override render() {
    const rtl = this.isRtl;
    this.direction = rtl ? "rtl" : "ltr";
    const height = this.plotHeight;
    const geometry = footprintGeometry(this.source, this.viewWidth, height, {
      rtl,
      valueArea: this.valueAreaFraction,
      maxBars: this.barLimit,
      showProfile: this.showProfile,
    });
    this.layout = geometry;
    const mode = this.viewMode;
    const loading = Boolean(this.loading);
    const hasData = geometry.levelCount > 0;
    const state: "ready" | "loading" | "empty" = loading ? "loading" : hasData ? "ready" : "empty";
    const snapshot = this.snapshot ?? this.buildSnapshot();
    const summary = snapshot.summary;
    const available = hasData && !loading;
    const active = available ? this.resolveActive(geometry) : null;
    this.activeCell = active;
    const compactCells = geometry.slotWidth < 64;
    const showValues = geometry.rowHeight >= 10 && geometry.slotWidth >= 28;
    const sideMax = geometry.maxSideVolume > 0 ? geometry.maxSideVolume : 1;
    const deltaMax = geometry.maxAbsDelta > 0 ? geometry.maxAbsDelta : 1;
    const heat = (value: number): number => {
      if (!(value > 0)) return 0;
      if (!Number.isFinite(value) || !Number.isFinite(sideMax)) return 0.55;
      return round3(Math.min(0.55, 0.08 + 0.47 * (value / sideMax)));
    };
    const deltaHeat = (value: number): number => {
      const magnitude = Math.abs(value);
      if (!(magnitude > 0)) return 0;
      if (!Number.isFinite(magnitude) || !Number.isFinite(deltaMax)) return 0.55;
      return round3(Math.min(0.55, 0.08 + 0.47 * (magnitude / deltaMax)));
    };
    const span = summary ? summary.to - summary.from : 0;
    const priceTickX = rtl ? geometry.plot.x + geometry.plot.width + 6 : geometry.plot.x - 6;
    const priceTickAnchor = rtl ? "start" : "end";

    const bars = geometry.bars.map((bar) =>
      this.renderBar(bar, geometry, mode, showValues, compactCells, heat, deltaHeat),
    );
    const valueAreas =
      this.showValueArea && hasData
        ? geometry.bars.map((bar) =>
            bar.stats.valueAreaPrices.map((price) => {
              const row = geometry.rowIndex(price);
              if (row < 0) return nothing;
              return svg`
                <rect
                  part="value-area"
                  class="value-area"
                  x=${bar.x}
                  y=${geometry.plot.y + row * geometry.rowHeight}
                  width=${bar.width}
                  height=${geometry.rowHeight}
                ></rect>
              `;
            }),
          )
        : [];

    const profile =
      hasData && this.showProfile
        ? geometry.profile.map(
            (entry) => svg`
            <rect
              part="profile"
              class="profile-bar"
              x=${entry.x}
              y=${entry.y}
              width=${entry.width}
              height=${entry.height}
            >
              <title>${this.formatPrice(entry.price)}: ${this.formatVolume(entry.total)}</title>
            </rect>
          `,
          )
        : [];

    // The layer stays in the DOM so documented parts exist before the first
    // pointer or keyboard move. Only its content tracks the active cell.
    const crosshair = svg`
      <g part="crosshair" class="crosshair-layer" aria-hidden="true">
        ${
          active
            ? svg`
                <rect
                  class="cell-highlight"
                  x=${active.x}
                  y=${active.y}
                  width=${active.width}
                  height=${active.height}
                ></rect>
                <line
                  class="crosshair"
                  x1=${active.x + active.width / 2}
                  x2=${active.x + active.width / 2}
                  y1=${geometry.plot.y}
                  y2=${geometry.plot.y + geometry.plot.height}
                ></line>
                <line
                  class="crosshair"
                  x1=${geometry.plot.x}
                  x2=${geometry.plot.x + geometry.plot.width}
                  y1=${active.y + active.height / 2}
                  y2=${active.y + active.height / 2}
                ></line>
              `
            : nothing
        }
      </g>
    `;

    const legend: Array<{ tone: string; label: string }> = [];
    if (mode === "bid-ask") {
      legend.push({ tone: "bid", label: "Bid" }, { tone: "ask", label: "Ask" });
    } else if (mode === "delta") {
      legend.push(
        { tone: "gain", label: "Positive delta" },
        { tone: "danger", label: "Negative delta" },
      );
    } else {
      legend.push({ tone: "total", label: "Volume" });
    }
    if (this.showPoc) legend.push({ tone: "level", label: "Point of control" });
    if (this.showValueArea) legend.push({ tone: "value-area", label: "Value area" });
    if (this.showProfile && geometry.profileWidth > 0) {
      legend.push({ tone: "profile", label: "Volume profile" });
    }

    const tableRows = snapshot.rows;

    return html`
      <div part="root" class="chart footprint-chart" style="--anga-chart-height:${height}px">
        <div
          part="plot"
          class="plot"
          tabindex=${this.interactive ? "0" : nothing}
          role=${this.interactive ? "application" : nothing}
          aria-label=${this.interactive ? `${this.accessibleLabel}. Interactive chart.` : nothing}
          aria-describedby=${this.interactive ? `${this.helpId} ${CAPTION_ID}` : nothing}
          @pointermove=${this.handlePointerMove}
          @pointerleave=${this.handlePointerLeave}
          @click=${this.handleClick}
          @keydown=${this.handleKeydown}
          @focus=${this.handleFocus}
          @blur=${this.handleBlur}
        >
          <svg
            part="svg"
            class="svg footprint-svg${compactCells ? " footprint-dense" : ""}"
            role=${this.interactive ? nothing : "img"}
            aria-label=${this.interactive ? nothing : this.accessibleLabel}
            aria-describedby=${this.interactive ? nothing : CAPTION_ID}
            aria-hidden=${this.interactive ? "true" : nothing}
            viewBox="0 0 ${geometry.width} ${height}"
            preserveAspectRatio="none"
            width="100%"
            height=${height}
          >
            <g part="plot" class="plot-layer" ?hidden=${!available}>
              <g class="value-area-layer">${valueAreas}</g>
              <g part="bars" class="bars-layer">${bars}</g>
              <g part="profile" class="profile-layer">${profile}</g>
              <g part="axis" class="axis-layer" aria-hidden="true">
                ${geometry.priceTicks.map(
                  (tick) => svg`
                    <line
                      class="axis-line"
                      x1=${geometry.plot.x}
                      x2=${geometry.plot.x + geometry.plot.width}
                      y1=${tick.y}
                      y2=${tick.y}
                    ></line>
                    <text
                      class="axis-text"
                      x=${priceTickX}
                      y=${tick.y}
                      text-anchor=${priceTickAnchor}
                      dominant-baseline="middle"
                    >
                      ${this.formatPrice(tick.value)}
                    </text>
                  `,
                )}
              </g>
              ${crosshair}
            </g>
          </svg>
          <div part="tooltip" class="tooltip footprint-tooltip" ?hidden=${!active}>
            ${
              active
                ? html`
                    <div class="tooltip-title">
                      ${formatFootprintStamp(active.time, this.locale)}
                    </div>
                    <div class="tooltip-row">
                      <span>Price</span>
                      <span class="tooltip-value">${this.formatPrice(active.price)}</span>
                    </div>
                    <div class="tooltip-row">
                      <span>Bid</span>
                      <span class="tooltip-value">${this.formatVolume(active.bid)}</span>
                    </div>
                    <div class="tooltip-row">
                      <span>Ask</span>
                      <span class="tooltip-value">${this.formatVolume(active.ask)}</span>
                    </div>
                    <div class="tooltip-row">
                      <span>Total</span>
                      <span class="tooltip-value">${this.formatVolume(active.total)}</span>
                    </div>
                    <div class="tooltip-row">
                      <span>Delta</span>
                      <span class="tooltip-value">${this.formatDelta(active.delta)}</span>
                    </div>
                    ${
                      this.isPoc(geometry, active)
                        ? html`<div class="footprint-tooltip-note">Point of control</div>`
                        : nothing
                    }
                  `
                : nothing
            }
          </div>
          <p part="empty" class="empty" ?hidden=${hasData || loading}>${this.emptyText}</p>
          <p part="loading" class="loading" ?hidden=${!loading}>Loading footprint data</p>
        </div>
        <div part="axis" class="footprint-axis" aria-hidden="true" ?hidden=${!available}>
          ${geometry.timeTicks.map((tick) => {
            const left = clamp((tick.x / geometry.width) * 100, 0, 100);
            const align = left <= 0.5 ? "start" : left >= 99.5 ? "end" : nothing;
            return html`
              <span data-align=${align} style="left:${left}%">
                ${formatFootprintTime(tick.value, this.locale, span)}
              </span>
            `;
          })}
        </div>
        <div part="legend" class="legend" ?hidden=${!available}>
          ${legend.map(
            (item) => html`
              <span class="legend-item footprint-legend-item">
                <span
                  part="legend-swatch"
                  class="legend-swatch ${item.tone}"
                  aria-hidden="true"
                ></span>
                <span class="legend-label">${item.label}</span>
              </span>
            `,
          )}
        </div>
        <p part="summary" class="footprint-summary" ?hidden=${!available || !summary}>
          ${
            summary
              ? html`
                  <span class="summary-item">
                    <span class="summary-label">Last</span>
                    <span class="summary-value"
                      >${formatFootprintStamp(summary.to, this.locale)}</span
                    >
                  </span>
                  <span class="summary-item">
                    <span class="summary-label">POC</span>
                    <span class="summary-value">${this.formatPrice(summary.pocPrice)}</span>
                  </span>
                  <span class="summary-item">
                    <span class="summary-label">Delta</span>
                    <span part="delta" class="summary-value"
                      >${this.formatDelta(summary.delta)}</span
                    >
                  </span>
                  <span class="summary-item">
                    <span class="summary-label">Total</span>
                    <span class="summary-value">${this.formatVolume(summary.total)}</span>
                  </span>
                  <span class="summary-item">
                    <span class="summary-label">Value area</span>
                    <span class="summary-value">${summary.valueAreaLevels} levels</span>
                  </span>
                  <span class="summary-item">
                    <span class="summary-label">Window</span>
                    <span class="summary-value">
                      ${summary.bars} bars, ${summary.levels} levels
                    </span>
                  </span>
                `
              : nothing
          }
        </p>
        <p part="instructions" class="visually-hidden" id=${this.helpId}>
          ${footprintInstructions(rtl)}
        </p>
        <p
          part="status"
          class="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          ${this.announcement}
        </p>
        <table part="table" class="table visually-hidden">
          <caption id=${CAPTION_ID}>
            ${this.tableCaption(state, snapshot)}
          </caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Price</th>
              <th scope="col">Bid</th>
              <th scope="col">Ask</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.map(
              (row) => html`
                <tr>
                  <th scope="row">${formatFootprintStamp(row.time, this.locale)}</th>
                  <td>${this.formatPrice(row.price)}</td>
                  <td>${this.formatVolume(row.bid)}</td>
                  <td>${this.formatVolume(row.ask)}</td>
                  <td>${this.formatVolume(row.total)}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderBar(
    bar: FootprintBarGeometry,
    geometry: FootprintGeometry,
    mode: FootprintMode,
    showValues: boolean,
    compactCells: boolean,
    heat: (value: number) => number,
    deltaHeat: (value: number) => number,
  ) {
    const poc = bar.stats.pocPrice;
    const cells = bar.cells.map((cell) => {
      const deltaSign = cell.delta > 0 ? "gain" : cell.delta < 0 ? "danger" : "flat";
      const isPoc = cell.price === poc;
      return svg`
        <g part="cell" class="footprint-cell" data-time=${cell.time} data-price=${cell.price}>
          ${
            mode === "bid-ask"
              ? svg`
                  <rect
                    class="cell-bid"
                    x=${cell.bidRect.x}
                    y=${cell.bidRect.y}
                    width=${cell.bidRect.width}
                    height=${cell.bidRect.height}
                    fill-opacity=${heat(cell.bid)}
                  ></rect>
                  <rect
                    class="cell-ask"
                    x=${cell.askRect.x}
                    y=${cell.askRect.y}
                    width=${cell.askRect.width}
                    height=${cell.askRect.height}
                    fill-opacity=${heat(cell.ask)}
                  ></rect>
                `
              : svg`
                  <rect
                    class=${mode === "delta" ? "cell-delta" : "cell-total"}
                    data-sign=${mode === "delta" ? deltaSign : nothing}
                    x=${cell.x}
                    y=${cell.y}
                    width=${cell.width}
                    height=${cell.height}
                    fill-opacity=${mode === "delta" ? deltaHeat(cell.delta) : heat(cell.total)}
                  ></rect>
                `
          }
          ${
            isPoc
              ? svg`
                  <rect
                    part="poc"
                    class="poc-cell"
                    x=${cell.x}
                    y=${cell.y}
                    width=${cell.width}
                    height=${cell.height}
                  ></rect>
                `
              : nothing
          }
          ${
            showValues
              ? mode === "bid-ask"
                ? svg`
                    ${
                      cell.bid > 0
                        ? svg`
                            <text
                              part="bid"
                              class="cell-value bid-value"
                              x=${cell.bidLabel.x}
                              y=${cell.bidLabel.y}
                              text-anchor=${cell.bidLabel.anchor}
                              dominant-baseline="middle"
                            >
                              ${formatCellVolume(cell.bid, this.locale, compactCells)}
                            </text>
                          `
                        : nothing
                    }
                    ${
                      cell.ask > 0
                        ? svg`
                            <text
                              part="ask"
                              class="cell-value ask-value"
                              x=${cell.askLabel.x}
                              y=${cell.askLabel.y}
                              text-anchor=${cell.askLabel.anchor}
                              dominant-baseline="middle"
                            >
                              ${formatCellVolume(cell.ask, this.locale, compactCells)}
                            </text>
                          `
                        : nothing
                    }
                  `
                : svg`
                    <text
                      part=${mode === "delta" ? "delta" : nothing}
                      class="cell-value ${mode === "delta" ? "delta-value" : "total-value"}"
                      data-sign=${deltaSign}
                      x=${cell.label.x}
                      y=${cell.label.y}
                      text-anchor=${cell.label.anchor}
                      dominant-baseline="middle"
                    >
                      ${
                        mode === "delta"
                          ? this.formatDelta(cell.delta)
                          : this.formatVolume(cell.total)
                      }
                    </text>
                  `
              : nothing
          }
        </g>
      `;
    });

    return svg`
      <g part="bar" class="footprint-bar" data-time=${bar.time} data-index=${bar.index}>
        ${cells}
      </g>
    `;
  }

  private isPoc(geometry: FootprintGeometry, cell: FootprintCellGeometry): boolean {
    const bar = geometry.bars.find((entry) => entry.time === cell.time);
    return bar ? bar.stats.pocPrice === cell.price : false;
  }

  private resolveActive(geometry: FootprintGeometry): FootprintCellGeometry | null {
    if (!this.interactive || !this.active) return null;
    const bar = geometry.bars.find((entry) => entry.time === this.active?.time);
    if (!bar) return null;
    return bar.cells.find((cell) => cell.price === this.active?.price) ?? null;
  }

  private activeIndices(geometry: FootprintGeometry): { bar: number; cell: number } | null {
    if (!this.active) return null;
    for (let barIndex = 0; barIndex < geometry.bars.length; barIndex += 1) {
      const bar = geometry.bars[barIndex];
      if (bar.time !== this.active.time) continue;
      for (let cellIndex = 0; cellIndex < bar.cells.length; cellIndex += 1) {
        if (bar.cells[cellIndex].price === this.active.price) {
          return { bar: barIndex, cell: cellIndex };
        }
      }
    }
    return null;
  }

  private hitTest(event: { clientX: number; clientY: number }): FootprintCellGeometry | null {
    const geometry = this.layout;
    if (!geometry || geometry.bars.length === 0) return null;
    const svgElement = this.renderRoot.querySelector<SVGSVGElement>('[part="svg"]');
    if (!svgElement) return null;
    const rect = svgElement.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const x = ((event.clientX - rect.left) / rect.width) * geometry.width;
    const y = ((event.clientY - rect.top) / rect.height) * geometry.height;
    if (x < geometry.plot.x || x > geometry.plot.x + geometry.plot.width) return null;
    if (y < geometry.plot.y || y > geometry.plot.y + geometry.plot.height) return null;

    const visual = clamp(
      Math.floor((x - geometry.plot.x) / Math.max(1e-9, geometry.slotWidth)),
      0,
      geometry.bars.length - 1,
    );
    const barIndex = geometry.rtl ? geometry.bars.length - 1 - visual : visual;
    const row = clamp(
      Math.floor((y - geometry.plot.y) / Math.max(1e-9, geometry.rowHeight)),
      0,
      Math.max(0, geometry.priceRows.length - 1),
    );
    const bar = geometry.bars[barIndex];
    let best: FootprintCellGeometry | null = null;
    let distance = Number.POSITIVE_INFINITY;
    for (const cell of bar.cells) {
      const gap = Math.abs(cell.row - row);
      if (gap < distance) {
        distance = gap;
        best = cell;
      }
    }
    return best;
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.loading) return;
    const cell = this.hitTest(event);
    if (!cell) {
      if (this.activeSource === "pointer" && this.active) {
        this.active = null;
        this.announcement = "";
        this.requestUpdate();
      }
      return;
    }
    if (
      this.activeSource === "pointer" &&
      this.active &&
      this.active.time === cell.time &&
      this.active.price === cell.price
    ) {
      return;
    }
    this.active = { time: cell.time, price: cell.price };
    this.activeSource = "pointer";
    this.announcement = "";
    this.requestUpdate();
  };

  private readonly handlePointerLeave = (): void => {
    if (this.activeSource !== "pointer" || !this.active) return;
    this.active = null;
    this.announcement = "";
    this.requestUpdate();
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (!this.interactive || this.loading) return;
    const cell = this.hitTest(event);
    if (!cell) return;
    this.active = { time: cell.time, price: cell.price };
    this.activeSource = "pointer";
    this.announcement = "";
    const bar = this.layout?.bars.find((entry) => entry.time === cell.time);
    if (bar) {
      this.emit<FootprintCellSelection>(
        "cell-select",
        footprintCellSelection(cell, bar.stats.pocPrice === cell.price),
      );
    }
    this.requestUpdate();
  };

  private readonly handleFocus = (): void => {
    if (!this.interactive || this.loading || this.active) return;
    const geometry = this.layout;
    if (!geometry || geometry.bars.length === 0) return;
    const bar = geometry.bars[0];
    const cell = bar.cells[0];
    if (!cell) return;
    this.active = { time: bar.time, price: cell.price };
    this.activeSource = "keyboard";
    this.announcement = "";
    this.requestUpdate();
  };

  private readonly handleBlur = (): void => {
    if (!this.active) return;
    this.active = null;
    this.announcement = "";
    this.requestUpdate();
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (!this.interactive || this.loading) return;
    const geometry = this.layout;
    if (!geometry || geometry.bars.length === 0) return;
    const keys = [
      "ArrowRight",
      "ArrowLeft",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "Escape",
      "Enter",
      " ",
    ];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    if (event.key === "Escape") {
      this.active = null;
      this.announcement = "";
      this.requestUpdate();
      return;
    }

    const current = this.activeIndices(geometry) ?? { bar: 0, cell: 0 };
    const currentBar = geometry.bars[current.bar];
    if (currentBar.cells.length === 0) return;

    if (event.key === "Home") {
      const bar = geometry.bars[0];
      this.activate(geometry, 0, bar, bar.cells[0]);
      return;
    }

    if (event.key === "End") {
      const barIndex = geometry.bars.length - 1;
      const bar = geometry.bars[barIndex];
      this.activate(geometry, barIndex, bar, bar.cells[bar.cells.length - 1]);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      const cell = currentBar.cells[current.cell];
      this.activate(geometry, current.bar, currentBar, cell);
      this.emit<FootprintCellSelection>(
        "cell-select",
        footprintCellSelection(cell, currentBar.stats.pocPrice === cell.price),
      );
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const visual = event.key === "ArrowRight" ? 1 : -1;
      const step = geometry.rtl ? -visual : visual;
      const barIndex = clamp(current.bar + step, 0, geometry.bars.length - 1);
      const bar = geometry.bars[barIndex];
      if (bar.cells.length === 0) return;
      const row = currentBar.cells[current.cell].row;
      let target = bar.cells[0];
      let distance = Math.abs(target.row - row);
      for (const cell of bar.cells) {
        const gap = Math.abs(cell.row - row);
        if (gap < distance) {
          distance = gap;
          target = cell;
        }
      }
      this.activate(geometry, barIndex, bar, target);
      return;
    }

    const direction = event.key === "ArrowDown" ? 1 : -1;
    const cellIndex = clamp(current.cell + direction, 0, currentBar.cells.length - 1);
    this.activate(geometry, current.bar, currentBar, currentBar.cells[cellIndex]);
  };

  private activate(
    geometry: FootprintGeometry,
    barIndex: number,
    bar: FootprintBarGeometry,
    cell: FootprintCellGeometry,
  ): void {
    this.active = { time: bar.time, price: cell.price };
    this.activeSource = "keyboard";
    const levelIndex = bar.cells.indexOf(cell);
    this.announcement = footprintCellAnnouncement({
      label: this.accessibleLabel,
      time: formatFootprintStamp(cell.time, this.locale),
      price: this.formatPrice(cell.price),
      bid: this.formatVolume(cell.bid),
      ask: this.formatVolume(cell.ask),
      total: this.formatVolume(cell.total),
      delta: this.formatDelta(cell.delta),
      poc: bar.stats.pocPrice === cell.price,
      bar: barIndex + 1,
      bars: geometry.bars.length,
      level: levelIndex + 1,
      levels: bar.cells.length,
    });
    this.requestUpdate();
  }

  private tableCaption(state: "ready" | "loading" | "empty", snapshot: FootprintSnapshot): string {
    const base = `${this.accessibleLabel} footprint chart.`;
    if (state === "loading") return `${base} Loading footprint data.`;
    if (state === "empty") return `${base} No price levels.`;
    const total = snapshot.rowTotal;
    const shown = snapshot.rows.length;
    const bars = snapshot.summary?.bars ?? 0;
    const levelText =
      total > shown
        ? `Showing the last ${shown} of ${total} price levels.`
        : `Showing ${total} price levels.`;
    return `${base} ${bars} bars. ${levelText}`;
  }

  private positionTooltip(): void {
    const tooltip = this.renderRoot.querySelector<HTMLElement>('[part="tooltip"]');
    const svgElement = this.renderRoot.querySelector<SVGSVGElement>('[part="svg"]');
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    const cell = this.activeCell;
    const geometry = this.layout;
    if (!tooltip || tooltip.hidden || !cell || !svgElement || !plot || !geometry) return;

    const svgRect = svgElement.getBoundingClientRect();
    const plotRect = plot.getBoundingClientRect();
    if (!(svgRect.width > 0) || !(svgRect.height > 0)) return;

    const anchorX =
      svgRect.left - plotRect.left + ((cell.x + cell.width / 2) / geometry.width) * svgRect.width;
    const anchorY =
      svgRect.top - plotRect.top + ((cell.y + cell.height / 2) / geometry.height) * svgRect.height;
    const position = clampTooltip(
      anchorX,
      anchorY,
      {
        x: 0,
        y: 0,
        width: tooltip.offsetWidth || 190,
        height: tooltip.offsetHeight || 96,
      },
      {
        x: 0,
        y: 0,
        width: plotRect.width || geometry.width,
        height: plotRect.height || geometry.height,
      },
      10,
    );
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;
  }
}

defineElement("anga-footprint-chart", AngaFootprintChart);
