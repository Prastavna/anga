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
import { buildFinancialTable, describeDrawing, financialSummary } from "./a11y.ts";
import { buildComparison, buildIndicatorPane, buildOverlay } from "./data.ts";
import type { BuiltComparison, BuiltOverlay, BuiltPane, IndicatorColors } from "./data.ts";
import { normalizeDrawing, normalizeDrawingList } from "./drawings.ts";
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
  FinancialCrosshairOptions,
  FinancialDrawingTool,
  FinancialEngineErrorDetail,
  FinancialPriceFormat,
  FinancialScaleMode,
  FinancialVisibleRangeDetail,
  FinancialVolumeOptions,
  OverlaySpec,
  PaneSpec,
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
  declare overlays: OverlaySpec[];
  declare comparisons: ComparisonSpec[];
  declare panes: PaneSpec[];
  declare drawings: Drawing[];
  declare markers: SeriesMarkerSpec[];
  declare range: ChartRange;
  declare syncGroup: string;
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
  private drawingTool: FinancialDrawingTool = null;
  private lastAppliedTool: FinancialDrawingTool = null;
  private lastAppliedEditable = false;
  private selectedDrawingId: string | null = null;
  private interactionBound = false;
  private keyboardBound = false;
  private activePointer: number | null = null;
  private announcementFrame: unknown = null;
  private pendingAnnouncement = "";
  private syncMembership: { group: ChartSyncGroup; detach: () => void; name: string } | null = null;
  private applyingSync = false;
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
    const next = tool === "trendline" || tool === "fib" || tool === "horizontal" ? tool : null;
    this.drawingTool = next;
    this.runtime?.setDrawingTool(next);
    this.lastAppliedTool = this.runtime?.getDrawingTool() ?? null;
  }

  /** The armed tool, or null when no pointer creation is active. */
  getDrawingTool(): FinancialDrawingTool {
    return this.runtime?.getDrawingTool() ?? this.drawingTool;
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

  /** Escape order: draft, then tool, then selection. Reports whether it acted. */
  cancelDrawing(): boolean {
    if (!this.runtime) return false;
    const acted = this.runtime.cancelDrawing();
    this.drawingTool = this.runtime.getDrawingTool();
    this.lastAppliedTool = this.drawingTool;
    return acted;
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
          <div part="canvas" class="financial-plot"></div>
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
          ${chartInstructions(this.direction === "rtl")} Drawings are listed after the summary.
          Press Delete or Backspace to remove the selected drawing. Press Escape to cancel a drawing
          tool, draft or selection.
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
      overlays: this.overlays,
      comparisons: this.comparisons,
      panes: this.panes,
      drawings: this.drawings,
      markers: this.markers,
      live: this.live,
    };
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
    const description = describeDrawing(detail.drawing, {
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
    const overlays = this.overlays.map((overlay) =>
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
      describeDrawing(drawing, {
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
      if (!this.runtime.pointerDown(x, y)) return;
      event.preventDefault();
      event.stopPropagation();
      this.activePointer = event.pointerId;
      const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
      container?.setPointerCapture?.(event.pointerId);
    } catch {
      this.activePointer = null;
      this.runtime.pointerCancel();
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.runtime) return;
    if (!this.editable && this.activePointer === null) return;
    try {
      const { x, y } = this.localPoint(event);
      const cursor = this.runtime.pointerMove(x, y);
      const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
      if (container) container.style.cursor = cursor;
      if (this.activePointer === event.pointerId) event.preventDefault();
    } catch {
      this.runtime.pointerCancel();
      this.activePointer = null;
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.runtime) return;
    try {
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
      this.runtime.pointerCancel();
    }
  };

  private readonly onPointerCancel = (): void => {
    this.activePointer = null;
    const container = this.renderRoot.querySelector<HTMLElement>('[part="canvas"]');
    if (container) container.style.cursor = "";
    this.runtime?.pointerCancel();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.runtime) return;
    if (event.defaultPrevented || event.isComposing) return;
    // A text field, select, button or any other interactive control keeps its
    // own Delete, Backspace and Escape, even when a drawing is selected.
    if (isInteractiveEvent(event)) return;
    if (event.key === "Escape") {
      if (this.runtime.cancelDrawing()) {
        this.drawingTool = this.runtime.getDrawingTool();
        this.lastAppliedTool = this.drawingTool;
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

defineElement("anga-financial-chart", AngaFinancialChart);
