import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { baseStyles } from "../../core/styles.ts";
import type { DataTableModel } from "../chart/core/a11y.ts";
import { chartInstructions } from "../chart/core/a11y.ts";
import { normalizeCandles } from "../chart/core/financial.ts";
import { chartStyles } from "../chart/core/styles.ts";
import { getChartSyncGroup } from "../chart/core/timesync.ts";
import type { ChartSyncGroup, TimeRange, TimeScaleMember } from "../chart/core/timesync.ts";
import { formatDate } from "../chart/core/format.ts";
import { buildFinancialTable, financialSummary } from "./a11y.ts";
import {
  buildComparison,
  buildIndicatorPane,
  buildOverlay,
  expandOverlaySpecs,
  timeToSeconds,
} from "./data.ts";
import type { BuiltComparison, BuiltOverlay, BuiltPane, IndicatorColors } from "./data.ts";
import {
  barTimeIndex,
  describeDrawingText,
  drawingPointCount,
  hitTestLayouts,
  layoutDrawings,
  normalizeDrawing,
  normalizeDrawingList,
} from "./drawings.ts";
import type { DrawingMappers } from "./drawings.ts";
import { createFinancialEngine } from "./engine.ts";
import type { EngineCreateOptions, EngineFactory } from "./engine.ts";
import { financialChartManifest } from "./manifest.ts";
import { FinancialChartRuntime } from "./runtime.ts";
import type { EngineChart, FinancialRuntimeConfig } from "./runtime.ts";
import { readTheme } from "./theme.ts";
import type {
  Candle,
  ChartRange,
  ComparisonSpec,
  Drawing,
  DrawingChangeDetail,
  DrawingPoint,
  DrawingType,
  FinancialCrosshairMoveDetail,
  FinancialCrosshairOptions,
  FinancialDrawingTool,
  FinancialEngineErrorDetail,
  FinancialOverlaySpec,
  FinancialPaneSpec,
  FinancialPriceFormat,
  FinancialScaleMode,
  FinancialVisibleRangeDetail,
  FinancialVolumeOptions,
  SeriesMarkerSpec,
} from "./types.ts";

interface FinancialView {
  key: readonly unknown[];
  table: DataTableModel;
  summary: string;
  overlays: BuiltOverlay[];
  drawings: Drawing[];
  drawingDescriptions: string[];
  count: number;
}

/**
 * Controls that own text or arrow-key input. Delete and Escape must stay local
 * to them even when a chart drawing is selected elsewhere on the page.
 */
const INTERACTIVE_SELECTOR = [
  "input",
  "textarea",
  "select",
  "option",
  "button",
  "a[href]",
  "summary",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='textbox']",
  "[role='searchbox']",
  "[role='combobox']",
  "[role='listbox']",
  "[role='option']",
  "[role='slider']",
  "[role='spinbutton']",
  "[role='menu']",
  "[role='menubar']",
  "[role='menuitem']",
  "[role='dialog']",
  "[role='alertdialog']",
  "[role='grid']",
  "[role='tree']",
  "[role='treeitem']",
].join(",");

/** Every type a host may arm as a pointer or keyboard tool. */
const DRAWING_TOOLS: readonly DrawingType[] = [
  "trendline",
  "fib",
  "horizontal",
  "ray",
  "channel",
  "rectangle",
  "ellipse",
  "text",
  "measure",
];

function isDrawingTool(value: unknown): value is DrawingType {
  return typeof value === "string" && (DRAWING_TOOLS as readonly string[]).includes(value);
}

/** The runtime owns the original three tools. The element owns the rest. */
function isRuntimeTool(tool: FinancialDrawingTool): tool is "trendline" | "fib" | "horizontal" {
  return tool === "trendline" || tool === "fib" || tool === "horizontal";
}

/** True when the event started in a control that needs the key for itself. */
export function isInteractiveEvent(event: KeyboardEvent): boolean {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  const candidates: unknown[] = path.length > 0 ? path : [event.target];
  for (const candidate of candidates) {
    if (typeof Element === "undefined" || !(candidate instanceof Element)) continue;
    if (candidate.matches(INTERACTIVE_SELECTOR)) return true;
    if ((candidate as HTMLElement).isContentEditable) return true;
    const contentEditable = candidate.getAttribute("contenteditable");
    if (contentEditable !== null && contentEditable !== "false") return true;
  }
  return false;
}

/** Text models do not need colours; keep them out of the table and summary. */
const TEXT_COLORS: IndicatorColors = {
  accent: "",
  up: "",
  down: "",
  muted: "",
  series: [],
};

/**
 * `anga-financial-chart` wraps TradingView Lightweight Charts in a Lit element.
 *
 * The library is lazy-loaded and owns everything inside `part="canvas"`. ANGA
 * owns the shell, the text alternative and the failure path.
 */
export class AngaFinancialChart extends AngaElement {
  static override manifest = financialChartManifest;

  static override properties = {
    bars: { type: Array, attribute: false },
    overlays: { type: Array, attribute: false },
    comparisons: { type: Array, attribute: false },
    panes: { type: Array, attribute: false },
    drawings: { type: Array, attribute: false },
    markers: { type: Array, attribute: false },
    range: { type: String, reflect: true },
    syncGroup: { type: String, attribute: "sync-group" },
    syncCrosshair: { type: Boolean, attribute: "sync-crosshair", reflect: true },
    label: { type: String },
    height: { type: Number },
    locale: { type: String },
    timeZone: { type: String, attribute: "time-zone" },
    priceFormat: { type: Object, attribute: false },
    scale: { type: String, reflect: true },
    volume: { type: Object, attribute: false },
    crosshair: { type: Object, attribute: false },
    loading: { type: Boolean, reflect: true },
    live: { type: Boolean, reflect: true },
    editable: { type: Boolean, reflect: true },
  };

  declare bars: Candle[];
  declare overlays: FinancialOverlaySpec[];
  declare comparisons: ComparisonSpec[];
  declare panes: FinancialPaneSpec[];
  declare drawings: Drawing[];
  declare markers: SeriesMarkerSpec[];
  declare range: ChartRange;
  declare syncGroup: string;
  declare syncCrosshair: boolean;
  declare label: string;
  declare height: number;
  declare locale: string;
  declare timeZone: string;
  declare priceFormat: FinancialPriceFormat;
  declare scale: FinancialScaleMode;
  declare volume: FinancialVolumeOptions;
  declare crosshair: FinancialCrosshairOptions;
  declare loading: boolean;
  declare live: boolean;
  declare editable: boolean;

  /** Test and host seam. Replaced before the element connects. */
  engineFactory: EngineFactory = createFinancialEngine;

  /** Resolves when the engine has mounted, or rejected cleanly into the fallback. */
  engineReady: Promise<void> = Promise.resolve();

  private runtime: FinancialChartRuntime | null = null;
  private enginePending = false;
  private engineGeneration = 0;
  private errorMessage = "";
  private announcement = "";
  private direction: "ltr" | "rtl" = "ltr";
  private themeObserver: MutationObserver | null = null;
  private mediaQuery: MediaQueryList | null = null;
  private mediaListener: (() => void) | null = null;
  private view: FinancialView | null = null;
  private overlaySpecsInput: readonly FinancialOverlaySpec[] | null = null;
  private overlaySpecs: readonly FinancialOverlaySpec[] = [];
  private drawingTool: FinancialDrawingTool = null;
  private lastAppliedTool: FinancialDrawingTool = null;
  private lastAppliedEditable = false;
  private selectedDrawingId: string | null = null;
  private interactionBound = false;
  private keyboardBound = false;
  private activePointer: number | null = null;
  private keyboardCursor: { time: number; price: number } | null = null;
  private cursorPosition: { x: number; y: number } | null = null;
  private draftPoints: DrawingPoint[] = [];
  private offsetDrag: { id: string } | null = null;
  private elementSequence = 0;
  private announcementFrame: unknown = null;
  private pendingAnnouncement = "";
  private syncMembership: { group: ChartSyncGroup; detach: () => void; name: string } | null = null;
  private applyingSync = false;
  private applyingSyncCrosshair = false;
  private lastPublishedCrosshair: number | null = null;
  private readonly syncMember: TimeScaleMember = {
    id: "anga-financial-chart",
    getVisibleRange: () => this.getVisibleRange(),
    setVisibleRange: (range) => {
      if (this.applyingSync) return;
      this.applyingSync = true;
      try {
        this.setVisibleRange(range);
      } finally {
        this.applyingSync = false;
      }
    },
    setCrosshairTime: (time) => {
      if (this.applyingSyncCrosshair) return;
      this.applyingSyncCrosshair = true;
      try {
        this.applyPeerCrosshair(time);
      } finally {
        this.applyingSyncCrosshair = false;
      }
    },
  };

  constructor() {
    super();
    this.bars = [];
    this.overlays = [];
    this.comparisons = [];
    this.panes = [];
    this.drawings = [];
    this.markers = [];
    this.range = "all";
    this.syncGroup = "";
    this.syncCrosshair = true;
    this.label = "Financial chart";
    this.height = 320;
    this.locale = "";
    this.timeZone = "";
    this.priceFormat = { type: "price", precision: 2 };
    this.scale = "normal";
    this.volume = { visible: true, pane: false };
    this.crosshair = { mode: "normal", vertLine: true, horzLine: true };
    this.loading = false;
    this.live = false;
    this.editable = false;
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
      }

      .plot-wrap {
        position: relative;
        min-inline-size: 0;
      }

      .financial-plot {
        position: relative;
        inline-size: 100%;
        block-size: var(--anga-chart-height, 320px);
        min-inline-size: 0;
      }

      .plot-wrap .error {
        position: absolute;
        inset: 0;
      }

      .financial-plot:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .drawing-cursor {
        position: absolute;
        inline-size: 10px;
        block-size: 10px;
        margin-inline-start: -5px;
        margin-block-start: -5px;
        border: 2px solid var(--anga-chart-level, var(--anga-color-accent));
        border-radius: 50%;
        background: var(--anga-chart-bg, var(--anga-color-bg));
        pointer-events: none;
        z-index: var(--anga-z-raised, 1);
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        line-height: 1.4;
      }

      .attribution-link {
        align-self: flex-end;
        color: var(--anga-chart-muted, var(--anga-color-fg-muted));
        font-family: var(--anga-font-family, inherit);
        font-size: var(--anga-font-size-xs, 0.75rem);
        text-decoration: underline;
        text-decoration-color: var(--anga-chart-border, currentColor);
      }

      .legend-swatch[data-tone="up"] {
        background: var(--anga-chart-up, var(--anga-color-gain));
      }

      .legend-swatch[data-tone="down"] {
        background: var(--anga-chart-down, var(--anga-color-danger));
      }

      .legend-swatch[data-tone="muted"] {
        background: var(--anga-chart-muted, var(--anga-color-fg-muted));
      }

      #anga-financial-chart-drawings li::marker {
        color: var(--anga-chart-level, var(--anga-color-accent));
      }
    `,
  ];

  /* ---------------------------------------------------------------------- */
  /* Lifecycle                                                               */
  /* ---------------------------------------------------------------------- */

  override connectedCallback(): void {
    super.connectedCallback();
    this.applySyncGroup();
    if (this.hasUpdated && !this.runtime && !this.enginePending && typeof window !== "undefined") {
      this.bindInteraction();
      this.startEngine();
    }
  }

  protected override firstUpdated(): void {
    if (typeof window === "undefined") return;
    this.direction = getDirection(this);
    this.observeTheme();
    this.bindInteraction();
    this.startEngine();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.leaveSyncGroup();
    this.disconnectThemeWatchers();
    this.unbindInteraction();
    this.activePointer = null;
    if (this.announcementFrame !== null) {
      if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(this.announcementFrame as number);
      }
      clearTimeout(this.announcementFrame as ReturnType<typeof setTimeout>);
      this.announcementFrame = null;
    }
    this.pendingAnnouncement = "";
    this.selectedDrawingId = null;
    this.drawingTool = null;
    this.keyboardCursor = null;
    this.cursorPosition = null;
    this.draftPoints = [];
    this.offsetDrag = null;
    this.lastAppliedEditable = false;
    this.lastAppliedTool = null;
    this.runtime?.dispose();
    this.runtime = null;
    this.enginePending = false;
    this.engineGeneration += 1;
    this.engineReady = Promise.resolve();
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("syncGroup")) this.applySyncGroup();
    if (!this.runtime) return;
    this.runtime.sync(this.runtimeConfig(), this.bars);
    if (changed.has("editable") && !this.editable) {
      this.drawingTool = null;
      this.lastAppliedTool = null;
      this.activePointer = null;
      this.offsetDrag = null;
      this.draftPoints = [];
      this.clearKeyboardCursor(false);
      const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
      if (container) container.style.cursor = "";
    }
    if (this.lastAppliedEditable !== this.editable) {
      this.lastAppliedEditable = this.editable;
      this.runtime.setEditable(this.editable);
      this.runtime.setDrawingTool(this.drawingTool);
      this.lastAppliedTool = this.runtime.getDrawingTool();
    } else if (this.lastAppliedTool !== this.drawingTool) {
      this.runtime.setDrawingTool(this.drawingTool);
      this.lastAppliedTool = this.runtime.getDrawingTool();
    }
    if (changed.has("range")) this.runtime.applyRange(this.range, true);
  }

  /* ---------------------------------------------------------------------- */
  /* Public API                                                              */
  /* ---------------------------------------------------------------------- */

  /** Underlying chart instance, or null before hydration and after failure. */
  get chart(): EngineChart | null {
    return this.runtime?.chart ?? null;
  }

  setBars(bars: readonly Candle[]): void {
    this.bars = normalizeCandles(bars);
    this.requestUpdate();
  }

  appendBar(bar: Candle): void {
    this.bars = this.runtime ? this.runtime.appendBar(bar) : [...this.bars, bar];
    this.afterStream();
  }

  updateBar(bar: Candle): void {
    this.bars = this.runtime ? this.runtime.updateBar(bar) : upsert(this.bars, bar);
    this.afterStream();
  }

  popBars(count = 1): void {
    this.bars = this.runtime
      ? this.runtime.popBars(count)
      : this.bars.slice(0, Math.max(0, this.bars.length - count));
    this.afterStream();
  }

  setRange(range: ChartRange): void {
    this.range = range;
    this.requestUpdate();
  }

  fitContent(): void {
    this.runtime?.fitContent();
  }

  /** The visible time window, or null before the engine mounts. */
  getVisibleRange(): TimeRange | null {
    return this.runtime?.getVisibleRange() ?? null;
  }

  /** Apply a visible window. Clamped to the data and ignored without an engine. */
  setVisibleRange(range: TimeRange): void {
    this.runtime?.setVisibleRange(range);
  }

  screenshot(): string {
    return this.runtime?.screenshot() ?? "";
  }

  addDrawing(drawing: Drawing): void {
    if (this.runtime) {
      this.drawings = this.runtime.addDrawing(drawing);
    } else {
      const normalised = normalizeDrawing(drawing);
      if (!normalised) return;
      this.drawings = [...this.drawings.filter((item) => item.id !== normalised.id), normalised];
    }
    this.requestUpdate();
  }

  updateDrawing(drawing: Drawing): void {
    if (this.runtime) {
      this.drawings = this.runtime.updateDrawing(drawing);
    } else {
      const normalised = normalizeDrawing(drawing);
      if (!normalised) return;
      this.drawings = this.drawings.map((item) => (item.id === normalised.id ? normalised : item));
    }
    this.requestUpdate();
  }

  removeDrawing(id: string): void {
    if (this.runtime) {
      this.drawings = this.runtime.removeDrawing(id);
    } else {
      this.drawings = this.drawings.filter((item) => item.id !== id);
    }
    if (this.selectedDrawingId === id) this.selectedDrawingId = null;
    this.requestUpdate();
  }

  /**
   * Request a tool. The call is remembered while `editable` is false; the tool
   * arms when editing is enabled and disarms when it is disabled.
   */
  setDrawingTool(tool: FinancialDrawingTool): void {
    const next = isDrawingTool(tool) ? tool : null;
    this.drawingTool = next;
    this.clearKeyboardCursor(false);
    this.draftPoints = [];
    // The runtime only accepts its original three tools. The element creates
    // the newer types itself, so a null runtime tool is correct here.
    this.runtime?.setDrawingTool(isRuntimeTool(next) ? next : null);
    this.lastAppliedTool = this.runtime?.getDrawingTool() ?? null;
    this.requestUpdate();
  }

  /** The armed tool, or null when no pointer or keyboard creation is active. */
  getDrawingTool(): FinancialDrawingTool {
    if (this.drawingTool && !isRuntimeTool(this.drawingTool)) return this.drawingTool;
    return this.runtime?.getDrawingTool() ?? this.drawingTool;
  }

  /** The keyboard drawing cursor, or null when it is not shown. */
  getKeyboardCursor(): { time: number; price: number } | null {
    return this.keyboardCursor ? { ...this.keyboardCursor } : null;
  }

  /** Select a drawing by id, or clear the selection with null. */
  selectDrawing(id: string | null): boolean {
    if (this.runtime) {
      const changed = this.runtime.selectDrawing(id);
      this.selectedDrawingId = this.runtime.getSelectedDrawingId();
      this.requestUpdate();
      return changed;
    }
    if (id === null) {
      this.selectedDrawingId = null;
      this.requestUpdate();
      return true;
    }
    if (!this.drawings.some((drawing) => drawing.id === id)) return false;
    this.selectedDrawingId = id;
    this.requestUpdate();
    return true;
  }

  getSelectedDrawingId(): string | null {
    return this.runtime?.getSelectedDrawingId() ?? this.selectedDrawingId;
  }

  /** Delete the selected drawing. Returns false when nothing is selected. */
  deleteSelectedDrawing(): boolean {
    return this.runtime?.deleteSelectedDrawing() ?? false;
  }

  /**
   * Escape order: keyboard cursor, draft, tool, then selection. Reports
   * whether it acted.
   */
  cancelDrawing(): boolean {
    if (this.clearKeyboardCursor(true)) return true;
    if (this.draftPoints.length > 0) {
      this.draftPoints = [];
      this.requestUpdate();
      return true;
    }
    if (this.drawingTool && !isRuntimeTool(this.drawingTool)) {
      this.setDrawingTool(null);
      return true;
    }
    if (this.runtime) {
      const acted = this.runtime.cancelDrawing();
      this.drawingTool = this.runtime.getDrawingTool();
      this.lastAppliedTool = this.drawingTool;
      return acted;
    }
    if (this.drawingTool) {
      this.setDrawingTool(null);
      return true;
    }
    return false;
  }

  getDrawings(): Drawing[] {
    return [...this.drawings];
  }

  /** Re-read `--anga-*` tokens and repaint the library chart. */
  refreshTheme(): void {
    if (!this.runtime) {
      this.requestUpdate();
      return;
    }
    this.runtime.setTheme(readTheme(this));
  }

  /* ---------------------------------------------------------------------- */
  /* Render                                                                  */
  /* ---------------------------------------------------------------------- */

  override render() {
    const view = this.derived();
    const busy = this.loading;
    const showFallback = busy || (view.count === 0 && this.errorMessage.length === 0);
    const focusable = this.editable && this.drawingTool !== null;
    const cursor = this.keyboardCursor
      ? (this.cursorPositionFor(this.keyboardCursor) ?? this.cursorPosition)
      : null;

    return html`
      <div
        part="root"
        class="chart"
        role="group"
        aria-label=${this.label}
        aria-describedby="anga-financial-chart-instructions"
        aria-busy=${busy ? "true" : nothing}
        style=${`--anga-chart-height: ${this.height}px`}
      >
        <div part="legend" class="legend">
          <span class="legend-item">
            <span class="legend-value">${this.label}</span>
          </span>
          ${view.overlays.map(
            (overlay, index) => html`
              <span class="legend-item">
                <span
                  class="legend-swatch"
                  data-tone=${toneFor(index)}
                  style=${overlay.color ? `--anga-chart-color: ${overlay.color}` : ""}
                ></span>
                <span class="legend-value">${overlay.name}</span>
              </span>
            `,
          )}
          ${this.comparisons.map(
            (comparison, index) => html`
              <span class="legend-item">
                <span class="legend-swatch" data-tone=${toneFor(index + 1)}></span>
                <span class="legend-value">${comparison.name ?? "Comparison"}</span>
              </span>
            `,
          )}
        </div>

        <div class="plot-wrap">
          <div
            part="canvas"
            class="financial-plot"
            tabindex=${focusable ? "0" : nothing}
            aria-label=${focusable ? `${this.label} drawing plot` : nothing}
          ></div>
          <div
            part="drawing-cursor"
            class="drawing-cursor"
            aria-hidden="true"
            ?hidden=${!cursor}
            style=${cursor ? `left: ${cursor.x}px; top: ${cursor.y}px;` : ""}
          ></div>
          <p part="fallback" class="empty state" ?hidden=${!showFallback}>
            ${busy ? "Loading chart" : "No data"}
          </p>
          <p part="error" class="error state" role="alert" ?hidden=${!this.errorMessage}>
            ${this.errorMessage}
          </p>
        </div>

        <p part="summary" class="summary">${view.summary}</p>
        <p
          part="instructions"
          id="anga-financial-chart-instructions"
          aria-describedby="anga-financial-chart-drawings"
          class="visually-hidden"
        >
          ${chartInstructions(this.direction === "rtl")} Drawings are listed after the summary. With
          a drawing tool armed, use the arrow keys to move the drawing cursor and Enter to add a
          point. Press Delete or Backspace to remove the selected drawing. Press Escape to cancel
          the drawing cursor, draft, tool or selection.
        </p>
        <div part="drawing-list" id="anga-financial-chart-drawings" class="visually-hidden">
          <h3>Drawings</h3>
          <ol>
            ${
              view.drawingDescriptions.length > 0
                ? view.drawingDescriptions.map(
                    (description, index) => html`
                      <li
                        aria-current=${
                          this.selectedDrawingId === view.drawings[index]?.id ? "true" : nothing
                        }
                      >
                        ${description}
                      </li>
                    `,
                  )
                : html`<li>No drawings.</li>`
            }
          </ol>
        </div>
        <p part="live" class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          ${this.announcement}
        </p>

        <a
          part="attribution"
          class="attribution-link"
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noopener noreferrer"
          >TradingView chart attribution</a
        >

        <div part="data-table" class="visually-hidden">
          <table class="table">
            <caption>
              ${view.table.caption}
            </caption>
            <thead>
              <tr>
                ${view.table.columns.map((column) => html`<th scope="col">${column}</th>`)}
              </tr>
            </thead>
            <tbody>
              ${view.table.rows.map(
                (row) => html`
                  <tr>
                    ${row.map((cell, index) =>
                      index === 0 ? html`<th scope="row">${cell}</th>` : html`<td>${cell}</td>`,
                    )}
                  </tr>
                `,
              )}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ---------------------------------------------------------------------- */
  /* Engine                                                                  */
  /* ---------------------------------------------------------------------- */

  private startEngine(): void {
    if (this.enginePending || this.runtime) return;
    this.enginePending = true;
    this.errorMessage = "";
    const generation = ++this.engineGeneration;
    this.engineReady = this.runEngine(generation).finally(() => {
      if (generation === this.engineGeneration) this.enginePending = false;
    });
  }

  private async runEngine(generation: number): Promise<void> {
    let bridge: Awaited<ReturnType<EngineFactory>> | null = null;
    try {
      const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
      if (!container) throw new Error("Chart container is missing");

      const theme = readTheme(this);
      const options: EngineCreateOptions = {
        theme,
        label: this.label,
        locale: this.locale,
        timeZone: this.timeZone,
        height: this.height,
        scale: this.scale,
        crosshair: this.crosshairOptions(),
        onAnnounce: (message) => this.announce(message),
      };

      bridge = await this.engineFactory(container, options);
      if (generation !== this.engineGeneration || !this.isConnected) {
        bridge.a11y?.detach();
        bridge.chart.remove();
        return;
      }
      const runtime = new FinancialChartRuntime({
        chart: bridge.chart,
        modules: bridge.modules,
        a11y: bridge.a11y,
        theme,
        emit: (name, detail) => {
          this.emit(name, detail);
          if (name === "visible-range-change") {
            this.publishVisibleRange(detail as FinancialVisibleRangeDetail);
          }
          if (name === "crosshair-move") {
            this.publishCrosshairTime((detail as FinancialCrosshairMoveDetail).time);
          }
          if (name === "drawing-change") {
            this.queueDrawingAnnouncement(detail as DrawingChangeDetail);
          }
        },
        onStreamed: () => this.handleStreamed(),
        onDrawingsChange: (drawings, selectedId) => {
          this.drawings = drawings;
          this.selectedDrawingId = selectedId;
          queueMicrotask(() => this.requestUpdate());
        },
      });
      this.runtime = runtime;
      runtime.start(this.runtimeConfig(), this.bars, this.range || undefined);
      runtime.setEditable(this.editable);
      runtime.setDrawingTool(this.drawingTool);
      this.lastAppliedEditable = this.editable;
      this.lastAppliedTool = runtime.getDrawingTool();
      this.emit("ready", { chart: runtime.chart });
      this.requestUpdate();
    } catch (error) {
      if (generation !== this.engineGeneration) return;
      this.runtime = null;
      bridge?.a11y?.detach();
      try {
        bridge?.chart.remove();
      } catch {
        // The chart was never fully created.
      }
      this.failEngine(error);
    }
  }

  private failEngine(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    this.errorMessage = message;
    const detail: FinancialEngineErrorDetail = { message };
    this.emit("engine-error", detail);
    this.requestUpdate();
  }

  private runtimeConfig(): FinancialRuntimeConfig {
    return {
      label: this.label,
      locale: this.locale,
      timeZone: this.timeZone,
      height: this.height,
      priceFormat: this.priceFormat,
      scale: this.scale,
      volume: this.volumeOptions(),
      crosshair: this.crosshairOptions(),
      overlays: this.expandedOverlays() as unknown as FinancialRuntimeConfig["overlays"],
      comparisons: this.comparisons,
      panes: this.panes,
      drawings: this.drawings,
      markers: this.markers,
      live: this.live,
    };
  }

  /**
   * Cache the expanded overlay specs by input reference.
   *
   * The runtime rebuilds its series when the array reference changes, so a
   * stable array keeps a streamed bar from rebuilding every overlay.
   */
  private expandedOverlays(): readonly FinancialOverlaySpec[] {
    if (this.overlaySpecsInput === this.overlays) return this.overlaySpecs;
    this.overlaySpecsInput = this.overlays;
    this.overlaySpecs = expandOverlaySpecs(this.overlays);
    return this.overlaySpecs;
  }

  private volumeOptions(): FinancialVolumeOptions {
    const value = this.volume;
    if (!value || typeof value !== "object") return { visible: true, pane: false };
    return {
      visible: value.visible !== false,
      pane: value.pane === true,
      height: value.height,
    };
  }

  private crosshairOptions(): FinancialCrosshairOptions {
    const value = this.crosshair;
    if (!value || typeof value !== "object") return { mode: "normal" };
    return {
      mode: value.mode ?? "normal",
      vertLine: value.vertLine !== false,
      horzLine: value.horzLine !== false,
    };
  }

  /**
   * Join the group named by `syncGroup`, or leave then join the new name.
   *
   * A blank name means no membership. The call is idempotent, so the connect
   * path and the property update path can both call it.
   */
  private applySyncGroup(): void {
    if (!this.isConnected) {
      this.leaveSyncGroup();
      return;
    }
    const name = this.syncGroup.trim();
    const desired = name.length > 0 ? name : null;
    if ((this.syncMembership?.name ?? null) === desired) return;
    this.leaveSyncGroup();
    if (desired === null) return;
    const group = getChartSyncGroup(desired);
    this.syncMembership = { group, detach: group.add(this.syncMember), name: desired };
  }

  private leaveSyncGroup(): void {
    this.lastPublishedCrosshair = null;
    if (!this.syncMembership) return;
    this.syncMembership.detach();
    this.syncMembership = null;
  }

  /** Forward a user pan or zoom. An applied peer range must not echo back. */
  private publishVisibleRange(detail: FinancialVisibleRangeDetail): void {
    if (this.applyingSync || !this.syncMembership) return;
    if (!detail || !Number.isFinite(detail.from) || !Number.isFinite(detail.to)) return;
    if (detail.from >= detail.to) return;
    this.syncMembership.group.publish(this.syncMember, { from: detail.from, to: detail.to });
  }

  /**
   * Forward a user crosshair. A peer-applied time must not echo back.
   * A missing group or `syncCrosshair: false` turns the feature off.
   */
  private publishCrosshairTime(time: number | null): void {
    if (!this.syncCrosshair || this.applyingSyncCrosshair || !this.syncMembership) return;
    if (time !== null && !Number.isFinite(time)) return;
    if (this.lastPublishedCrosshair === time) return;
    this.lastPublishedCrosshair = time;
    this.syncMembership.group.publishCrosshair(this.syncMember, time);
  }

  /**
   * Apply a time from a peer. A time outside the local bars clears the local
   * crosshair, because a chart cannot show a crosshair without data there.
   */
  private applyPeerCrosshair(time: number | null): void {
    if (!this.syncCrosshair || !this.runtime) return;
    // Remember the applied time so a later local hover of the same time is not
    // treated as a duplicate, and an asynchronous library echo is swallowed.
    this.lastPublishedCrosshair = time;
    if (time === null) {
      this.runtime.setCrosshairTime(null);
      return;
    }
    if (!Number.isFinite(time)) return;
    const bars = normalizeCandles(this.bars);
    const first = bars[0]?.time;
    const last = bars[bars.length - 1]?.time;
    if (first === undefined || last === undefined || time < first || time > last) {
      this.runtime.setCrosshairTime(null);
      return;
    }
    this.runtime.setCrosshairTime(time);
  }

  /** Redraw the table immediately. Announcement waits for the flushed frame. */
  private afterStream(): void {
    this.requestUpdate();
  }

  private handleStreamed(): void {
    if (this.live) this.announce(this.derived().summary);
    this.requestUpdate();
  }

  private announce(message: string): void {
    if (!message) return;
    this.announcement = message;
    this.requestUpdate();
  }

  /** Coalesce create/update/delete chatter into one announcement per frame. */
  private queueDrawingAnnouncement(detail: DrawingChangeDetail): void {
    if (detail.action === "select") return;
    const description = describeDrawingText(detail.drawing, {
      locale: this.locale,
      timeZone: this.timeZone,
      priceFormat: this.priceFormat,
    });
    const prefix =
      detail.action === "create"
        ? "Drawing created."
        : detail.action === "update"
          ? "Drawing updated."
          : "Drawing deleted.";
    this.pendingAnnouncement = `${prefix} ${description}`;
    if (this.announcementFrame !== null) return;
    const run = (): void => {
      this.announcementFrame = null;
      const message = this.pendingAnnouncement;
      this.pendingAnnouncement = "";
      this.announce(message);
    };
    if (typeof requestAnimationFrame === "function") {
      this.announcementFrame = requestAnimationFrame(run);
    } else {
      this.announcementFrame = setTimeout(run, 50);
    }
  }

  private derived(): FinancialView {
    const key = [
      this.bars,
      this.overlays,
      this.comparisons,
      this.panes,
      this.drawings,
      this.label,
      this.locale,
      this.timeZone,
      this.priceFormat,
    ] as const;
    if (this.view && sameKey(this.view.key, key)) return this.view;

    const bars = normalizeCandles(this.bars);
    const overlays = this.expandedOverlays().map((overlay) =>
      buildOverlay(overlay, bars, { color: "", width: overlay.width ?? 2 }),
    );
    const comparisons: BuiltComparison[] = this.comparisons.map((comparison) =>
      buildComparison(comparison, { color: "" }),
    );
    const panes: BuiltPane[] = this.panes
      .filter((pane) => pane.visible !== false)
      .map((pane) => buildIndicatorPane(pane, bars, TEXT_COLORS))
      .filter((pane): pane is BuiltPane => pane !== null);
    const options = {
      locale: this.locale,
      timeZone: this.timeZone,
      priceFormat: this.priceFormat,
      overlays,
      comparisons,
      panes,
    };
    const drawingList = normalizeDrawingList(this.drawings);
    const drawingDescriptions = drawingList.map((drawing) =>
      describeDrawingText(drawing, {
        locale: this.locale,
        timeZone: this.timeZone,
        priceFormat: this.priceFormat,
      }),
    );
    const view: FinancialView = {
      key,
      overlays,
      drawings: drawingList,
      drawingDescriptions,
      count: bars.length,
      table: buildFinancialTable(this.label, bars, { ...options, maxRows: 30 }),
      summary: financialSummary(this.label, bars, options),
    };
    this.view = view;
    return view;
  }

  /* ---------------------------------------------------------------------- */
  /* Pointer and keyboard interaction                                        */
  /* ---------------------------------------------------------------------- */

  private bindInteraction(): void {
    const container = this.renderRoot?.querySelector<HTMLElement>('[part="canvas"]');
    if (container && !this.interactionBound) {
      // Capture so a drawing gesture never starts the library's own pan or zoom.
      // The listeners pass every event through unless the runtime consumed it,
      // so pan, wheel, zoom and crosshair behaviour are unchanged.
      const capture = { capture: true };
      container.addEventListener("pointerdown", this.onPointerDown, capture);
      container.addEventListener("pointermove", this.onPointerMove, capture);
      container.addEventListener("pointerup", this.onPointerUp, capture);
      container.addEventListener("pointercancel", this.onPointerCancel, capture);
      this.interactionBound = true;
    }
    if (!this.keyboardBound && typeof document !== "undefined") {
      // The plugin's application layer owns keyboard focus, so listen at document
      // level. The handler ignores controls that own Delete, Backspace or Escape.
      document.addEventListener("keydown", this.onKeyDown);
      this.keyboardBound = true;
    }
  }

  private unbindInteraction(): void {
    const container = this.renderRoot?.querySelector<HTMLElement>('[part="canvas"]');
    if (container && this.interactionBound) {
      const capture = { capture: true };
      container.removeEventListener("pointerdown", this.onPointerDown, capture);
      container.removeEventListener("pointermove", this.onPointerMove, capture);
      container.removeEventListener("pointerup", this.onPointerUp, capture);
      container.removeEventListener("pointercancel", this.onPointerCancel, capture);
      this.interactionBound = false;
    }
    if (this.keyboardBound && typeof document !== "undefined") {
      document.removeEventListener("keydown", this.onKeyDown);
      this.keyboardBound = false;
    }
  }

  private localPoint(event: PointerEvent): { x: number; y: number } {
    const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
    const rect = container?.getBoundingClientRect();
    return {
      x: event.clientX - (rect?.left ?? 0),
      y: event.clientY - (rect?.top ?? 0),
    };
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.runtime || !this.editable) return;
    if (event.button !== 0) return;
    // Ignore extra fingers; mouse input is always the primary pointer.
    if (event.pointerType === "touch" && event.isPrimary === false) return;
    try {
      const { x, y } = this.localPoint(event);
      if (this.drawingTool && !isRuntimeTool(this.drawingTool)) {
        if (this.startOwnedDrawing(x, y)) this.capturePointer(event);
        return;
      }
      if (!this.drawingTool) {
        const offset = this.hitOffsetHandle(x, y);
        const drawing = offset
          ? this.runtime.getDrawings().find((item) => item.id === offset.id)
          : undefined;
        if (drawing) {
          this.runtime.selectDrawing(drawing.id);
          this.offsetDrag = { id: drawing.id };
          this.capturePointer(event);
          return;
        }
      }
      if (!this.runtime.pointerDown(x, y)) return;
      this.capturePointer(event);
    } catch {
      this.activePointer = null;
      this.offsetDrag = null;
      this.runtime.pointerCancel();
    }
  };

  private capturePointer(event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.activePointer = event.pointerId;
    const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
    container?.setPointerCapture?.(event.pointerId);
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.runtime) return;
    if (!this.editable && this.activePointer === null) return;
    try {
      const { x, y } = this.localPoint(event);
      if (this.offsetDrag) {
        this.updateOffsetDrag(x, y);
        if (this.activePointer === event.pointerId) event.preventDefault();
        return;
      }
      const cursor = this.runtime.pointerMove(x, y);
      const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
      if (container) container.style.cursor = cursor;
      if (this.activePointer === event.pointerId) event.preventDefault();
    } catch {
      this.runtime.pointerCancel();
      this.activePointer = null;
      this.offsetDrag = null;
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.runtime) return;
    try {
      if (this.offsetDrag) {
        this.offsetDrag = null;
        this.releasePointer(event);
        return;
      }
      const consumed = this.runtime.pointerUp();
      if (this.activePointer === event.pointerId) {
        this.activePointer = null;
        const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
        container?.releasePointerCapture?.(event.pointerId);
        if (consumed) {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    } catch {
      this.activePointer = null;
      this.offsetDrag = null;
      this.runtime.pointerCancel();
    }
  };

  private releasePointer(event: PointerEvent): void {
    if (this.activePointer !== event.pointerId) return;
    this.activePointer = null;
    const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
    container?.releasePointerCapture?.(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  }

  private readonly onPointerCancel = (): void => {
    this.activePointer = null;
    this.offsetDrag = null;
    const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
    if (container) container.style.cursor = "";
    this.runtime?.pointerCancel();
  };

  /* ---------------------------------------------------------------------- */
  /* Element-owned drawing tools                                             */
  /* ---------------------------------------------------------------------- */

  /** Add one point for a tool the runtime does not implement. */
  private startOwnedDrawing(x: number, y: number): boolean {
    const type = this.drawingTool;
    if (!type || isRuntimeTool(type)) return false;
    const point = this.dataPointAt(x, y);
    if (!point) return false;
    const total = drawingPointCount(type);
    this.draftPoints = [...this.draftPoints, point].slice(0, total);
    if (this.draftPoints.length >= total) {
      this.commitDraft(type);
    } else {
      this.cursorPosition = { x, y };
      this.requestUpdate();
    }
    return true;
  }

  private commitDraft(type: DrawingType): void {
    const total = drawingPointCount(type);
    const points = this.draftPoints.slice(0, total);
    this.draftPoints = [];
    if (points.length !== total) {
      this.requestUpdate();
      return;
    }
    this.addDrawing({ id: this.nextElementDrawingId(), type, points });
  }

  private nextElementDrawingId(): string {
    let id: string;
    do {
      this.elementSequence += 1;
      id = `drawing-tool-${this.elementSequence}`;
    } while (this.drawings.some((drawing) => drawing.id === id));
    return id;
  }

  /** Move only the third point of a channel. */
  private updateOffsetDrag(x: number, y: number): void {
    if (!this.runtime || !this.offsetDrag) return;
    const point = this.dataPointAt(x, y);
    if (!point) return;
    const drawing = this.runtime.getDrawings().find((item) => item.id === this.offsetDrag?.id);
    if (!drawing || drawing.type !== "channel") {
      this.offsetDrag = null;
      return;
    }
    const points = drawing.points.map((item, index) =>
      index === 2 ? { time: item.time, price: point.price } : item,
    );
    this.runtime.updateDrawing({ ...drawing, points });
  }

  private hitOffsetHandle(x: number, y: number) {
    if (!this.runtime) return null;
    const bars = normalizeCandles(this.bars);
    const layouts = layoutDrawings(
      this.runtime.getDrawings(),
      this.drawingMappers(),
      this.paneWidth(),
      {
        selected: this.runtime.getSelectedDrawingId(),
        timeIndex: (time) => barTimeIndex(bars, time),
      },
    );
    const hit = hitTestLayouts(layouts, x, y);
    return hit?.handle === "offset" ? hit : null;
  }

  private paneWidth(): number {
    return this.chart?.paneSize?.(0)?.width ?? 0;
  }

  private drawingMappers(): DrawingMappers {
    return {
      timeToX: (time) => {
        try {
          return this.chart?.timeScale().timeToCoordinate?.(time) ?? null;
        } catch {
          return null;
        }
      },
      priceToY: (price) => this.priceToY(price),
    };
  }

  /** Convert pane coordinates to a data point for element-owned creation. */
  private dataPointAt(x: number, y: number): DrawingPoint | null {
    const chart = this.chart;
    if (!chart) return null;
    const size = chart.paneSize?.(0);
    if (size && (x < 0 || y < 0 || x > size.width || y > size.height)) return null;
    try {
      const time = timeToSeconds(chart.timeScale().coordinateToTime?.(x));
      const price = this.priceAtY(y);
      if (time === null || price === null || !Number.isFinite(price)) return null;
      return { time, price };
    } catch {
      return null;
    }
  }

  private priceSeries(): {
    priceToCoordinate?(price: number): number | null;
    coordinateToPrice?(y: number): number | null;
  } | null {
    const chart = this.chart as unknown as {
      panes?(): Array<{
        getSeries?(): Array<{
          priceToCoordinate?(price: number): number | null;
          coordinateToPrice?(y: number): number | null;
        }>;
      }>;
    };
    try {
      const series = chart.panes?.()[0]?.getSeries?.() ?? [];
      for (const item of series) {
        if (
          typeof item.priceToCoordinate === "function" ||
          typeof item.coordinateToPrice === "function"
        ) {
          return item;
        }
      }
    } catch {
      // Panes may not exist yet.
    }
    return null;
  }

  /** Visible price span from the right price scale, or the bar extremes. */
  private visiblePriceRange(): { from: number; to: number } | null {
    const chart = this.chart as unknown as {
      priceScale?(id: string): { getVisibleRange?(): { from: number; to: number } | null };
    };
    try {
      const range = chart?.priceScale?.("right")?.getVisibleRange?.();
      if (
        range &&
        Number.isFinite(range.from) &&
        Number.isFinite(range.to) &&
        range.to > range.from
      ) {
        return { from: range.from, to: range.to };
      }
    } catch {
      // The scale may not be ready.
    }
    const bars = normalizeCandles(this.bars);
    if (bars.length === 0) return null;
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const bar of bars) {
      min = Math.min(min, bar.low);
      max = Math.max(max, bar.high);
    }
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null;
    return { from: min, to: max };
  }

  private priceToY(price: number): number | null {
    const series = this.priceSeries();
    if (series?.priceToCoordinate) {
      try {
        const y = series.priceToCoordinate(price);
        if (typeof y === "number" && Number.isFinite(y)) return y;
      } catch {
        // Fall through to the visible range estimate.
      }
    }
    const range = this.visiblePriceRange();
    const size = this.chart?.paneSize?.(0);
    if (!range || !size || size.height <= 0) return null;
    const margin = 0.08;
    const top = size.height * margin;
    const height = size.height * (1 - margin * 2);
    if (height <= 0) return null;
    if (this.scale === "log" && range.from > 0 && range.to > 0 && price > 0) {
      const span = Math.log(range.to) - Math.log(range.from);
      if (span === 0) return null;
      return top + ((Math.log(range.to) - Math.log(price)) / span) * height;
    }
    if (range.to === range.from) return null;
    return top + ((range.to - price) / (range.to - range.from)) * height;
  }

  private priceAtY(y: number): number | null {
    const series = this.priceSeries();
    if (series?.coordinateToPrice) {
      try {
        const price = series.coordinateToPrice(y);
        if (typeof price === "number" && Number.isFinite(price)) return price;
      } catch {
        // Fall through to the visible range estimate.
      }
    }
    const range = this.visiblePriceRange();
    const size = this.chart?.paneSize?.(0);
    if (!range || !size || size.height <= 0) return null;
    const margin = 0.08;
    const top = size.height * margin;
    const height = size.height * (1 - margin * 2);
    if (height <= 0) return null;
    const fraction = (y - top) / height;
    if (this.scale === "log" && range.from > 0 && range.to > 0) {
      const span = Math.log(range.to) - Math.log(range.from);
      if (span === 0) return null;
      return Math.exp(Math.log(range.to) - fraction * span);
    }
    return range.to - fraction * (range.to - range.from);
  }

  /* ---------------------------------------------------------------------- */
  /* Keyboard drawing                                                        */
  /* ---------------------------------------------------------------------- */

  private priceDigits(): number {
    const format = this.priceFormat;
    if (format && typeof format.precision === "number" && Number.isFinite(format.precision)) {
      return Math.max(0, Math.min(20, Math.trunc(format.precision)));
    }
    if (format && typeof format.minMove === "number" && Number.isFinite(format.minMove)) {
      const text = String(format.minMove);
      const dot = text.indexOf(".");
      if (dot >= 0) return Math.min(20, text.length - dot - 1);
      return 0;
    }
    return 2;
  }

  private priceStep(): number | null {
    const range = this.visiblePriceRange();
    if (!range) return null;
    const span = range.to - range.from;
    if (!Number.isFinite(span) || span <= 0) return null;
    const digits = this.priceDigits();
    const minimum = Number((10 ** -digits).toFixed(digits));
    const rounded = Number((span / 40).toFixed(digits));
    if (!Number.isFinite(rounded) || rounded <= 0) return minimum;
    return Math.max(rounded, minimum);
  }

  private quantizePrice(price: number, step: number): number {
    const snapped = Math.round(price / step) * step;
    return Number(snapped.toFixed(this.priceDigits()));
  }

  private ensureKeyboardCursor(): boolean {
    if (this.keyboardCursor) return true;
    const bars = normalizeCandles(this.bars);
    if (bars.length === 0) return false;
    const index = Math.floor((bars.length - 1) / 2);
    const range = this.visiblePriceRange();
    const step = this.priceStep();
    const raw = range ? (range.from + range.to) / 2 : bars[index].close;
    const price = step ? this.quantizePrice(raw, step) : Number(raw.toFixed(this.priceDigits()));
    this.keyboardCursor = { time: bars[index].time, price };
    return true;
  }

  private cursorPositionFor(point: {
    time: number;
    price: number;
  }): { x: number; y: number } | null {
    try {
      const x = this.chart?.timeScale().timeToCoordinate?.(point.time);
      const y = this.priceToY(point.price);
      if (x === null || x === undefined || y === null) return null;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return { x, y };
    } catch {
      return null;
    }
  }

  private moveKeyboardCursor(key: string): boolean {
    const previous = this.keyboardCursor;
    const previousPosition = this.cursorPosition;
    const bars = normalizeCandles(this.bars);
    if (bars.length === 0 || !this.ensureKeyboardCursor()) {
      this.keyboardCursor = previous;
      this.cursorPosition = previousPosition;
      this.announceCursorUnavailable();
      return true;
    }
    const current = this.keyboardCursor;
    if (!current) return true;
    let next: { time: number; price: number };
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const index = nearestBarIndex(bars, current.time);
      const delta = key === "ArrowLeft" ? -1 : 1;
      const target = Math.max(0, Math.min(bars.length - 1, index + delta));
      next = { time: bars[target].time, price: current.price };
    } else {
      const step = this.priceStep();
      if (!step) {
        this.announceCursorUnavailable();
        return true;
      }
      const delta = key === "ArrowUp" ? step : -step;
      next = { time: current.time, price: this.quantizePrice(current.price + delta, step) };
    }
    const position = this.cursorPositionFor(next);
    if (!position) {
      this.keyboardCursor = previous;
      this.cursorPosition = previousPosition;
      this.announceCursorUnavailable();
      return true;
    }
    this.keyboardCursor = next;
    this.cursorPosition = position;
    this.requestUpdate();
    this.announceCursor();
    return true;
  }

  private addKeyboardPoint(): boolean {
    if (!this.ensureKeyboardCursor()) {
      this.announceCursorUnavailable();
      return true;
    }
    const type = this.drawingTool;
    const cursor = this.keyboardCursor;
    if (!type || !cursor) return false;
    const total = drawingPointCount(type);
    this.draftPoints = [...this.draftPoints, { time: cursor.time, price: cursor.price }];
    if (this.draftPoints.length >= total) {
      this.commitDraft(type);
    } else {
      this.announceCursor();
      this.requestUpdate();
    }
    return true;
  }

  /** Clear the cursor. Returns true when one was visible. */
  private clearKeyboardCursor(render: boolean): boolean {
    const had = this.keyboardCursor !== null;
    this.keyboardCursor = null;
    this.cursorPosition = null;
    if (had && render) {
      this.requestUpdate();
      this.announce("Cursor cancelled.");
    }
    return had;
  }

  private announceCursor(): void {
    const cursor = this.keyboardCursor;
    if (!cursor) return;
    const total = this.drawingTool ? drawingPointCount(this.drawingTool) : 0;
    const remaining = Math.max(0, total - this.draftPoints.length);
    const digits = this.priceDigits();
    const time = formatDate(cursor.time * 1000, this.locale || "", {
      timeZone: this.timeZone || undefined,
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const price = new Intl.NumberFormat(this.locale || undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(cursor.price);
    this.announce(
      `Cursor ${time} at ${price}. ${remaining} ${remaining === 1 ? "point" : "points"} remaining.`,
    );
  }

  private announceCursorUnavailable(): void {
    this.announce("Cursor unavailable");
  }

  private isDrawingKey(key: string): boolean {
    return (
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "Enter"
    );
  }

  private handleDrawingKey(key: string): boolean {
    if (!this.editable || !this.drawingTool) return false;
    if (key === "Enter") return this.addKeyboardPoint();
    return this.moveKeyboardCursor(key);
  }

  private eventInsideHost(event: KeyboardEvent): boolean {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    return path.includes(this as unknown as EventTarget);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.runtime) return;
    if (event.defaultPrevented || event.isComposing) return;
    // A text field, select, button or any other interactive control keeps its
    // own Delete, Backspace and Escape, even when a drawing is selected.
    if (isInteractiveEvent(event)) return;
    if (event.key === "Escape") {
      if (this.cancelDrawing()) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (this.isDrawingKey(event.key) && this.eventInsideHost(event)) {
      if (this.handleDrawingKey(event.key)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      if (!this.runtime.getSelectedDrawingId()) return;
      if (this.runtime.deleteSelectedDrawing()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  };

  /* ---------------------------------------------------------------------- */
  /* Theme watchers                                                          */
  /* ---------------------------------------------------------------------- */

  private observeTheme(): void {
    if (this.themeObserver) return;
    if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
      this.themeObserver = new MutationObserver(() => this.refreshTheme());
      const filter = { attributes: true, attributeFilter: ["class", "style", "data-theme"] };
      this.themeObserver.observe(document.documentElement, filter);
      this.themeObserver.observe(this, filter);
      if (document.body) this.themeObserver.observe(document.body, filter);
    }
    if (typeof matchMedia === "function") {
      this.mediaQuery = matchMedia("(prefers-color-scheme: dark)");
      this.mediaListener = () => this.refreshTheme();
      this.mediaQuery.addEventListener?.("change", this.mediaListener);
    }
  }

  private disconnectThemeWatchers(): void {
    this.themeObserver?.disconnect();
    this.themeObserver = null;
    if (this.mediaQuery && this.mediaListener) {
      this.mediaQuery.removeEventListener?.("change", this.mediaListener);
    }
    this.mediaQuery = null;
    this.mediaListener = null;
  }
}

function sameKey(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return false;
  }
  return true;
}

function toneFor(index: number): string {
  if (index === 0) return "series-1";
  if (index === 1) return "up";
  if (index === 2) return "down";
  return "muted";
}

function upsert(bars: readonly Candle[], bar: Candle): Candle[] {
  return normalizeCandles([...bars.filter((item) => item.time !== bar.time), bar]);
}

/** Index of the bar whose time is closest to `time`. Bars are sorted. */
function nearestBarIndex(bars: readonly Candle[], time: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < bars.length; index += 1) {
    const distance = Math.abs(bars[index].time - time);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  }
  return best;
}

defineElement("anga-financial-chart", AngaFinancialChart);
