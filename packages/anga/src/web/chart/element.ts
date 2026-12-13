import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { chartInstructions, pointAnnouncement, type DataTableModel } from "./core/a11y.ts";
import { formatTick, formatValue, type ChartFormat } from "./core/format.ts";
import { fallbackWidth, clampTooltip } from "./core/layout.ts";
import { chartStyles } from "./core/styles.ts";
import { tickDecimals } from "./core/ticks.ts";
import type {
  ChartPointDetail,
  ChartSeries,
  ChartSeriesToggleDetail,
  NormalizedSeries,
} from "./core/types.ts";
import { chartManifest } from "./manifest.ts";
import { buildChartModel, type ChartModel } from "./model.ts";

export interface ChartValueContext {
  seriesId: string;
  seriesName: string;
  dataIndex: number;
}

export type ChartValueFormatter = (value: number, context: ChartValueContext) => string;
export type ChartLabelFormatter = (label: string, index: number) => string;
export type ChartTickFormatter = (value: number, index: number) => string;

type ChartState = "ready" | "empty" | "loading" | "error";

/** A native SVG line, area, bar, grouped-bar, stacked-bar, stacked-area or sparkline chart. */
export class AngaChart extends AngaElement {
  static override manifest = chartManifest;

  static override properties = {
    values: { type: Array, attribute: false },
    labels: { type: Array, attribute: false },
    series: { type: Array, attribute: false },
    type: { type: String, reflect: true },
    height: { type: Number },
    aspect: { type: Number },
    label: { type: String },
    min: { type: Number },
    max: { type: Number },
    rightMin: { type: Number, attribute: "right-min" },
    rightMax: { type: Number, attribute: "right-max" },
    tone: { type: String, reflect: true },
    showGrid: { type: Boolean, attribute: "show-grid", reflect: true },
    showLegend: { type: Boolean, attribute: "show-legend", reflect: true },
    maxPoints: { type: Number, attribute: "max-points" },
    interactive: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
    locale: { type: String },
    format: { type: String, reflect: true },
    currency: { type: String },
    valueFormatter: { attribute: false },
    labelFormatter: { attribute: false },
    tickFormatter: { attribute: false },
  };

  declare values: (number | null)[];
  declare labels: string[];
  declare series: ChartSeries[];
  declare type: string;
  declare height: number;
  declare aspect: number;
  declare label: string;
  declare min: number;
  declare max: number;
  declare rightMin: number;
  declare rightMax: number;
  declare tone: string;
  declare showGrid: boolean;
  declare showLegend: boolean;
  declare maxPoints: number;
  declare interactive: boolean;
  declare loading: boolean;
  declare error: string;
  declare emptyText: string;
  declare locale: string;
  declare format: string;
  declare currency: string;
  declare valueFormatter: ChartValueFormatter | undefined;
  declare labelFormatter: ChartLabelFormatter | undefined;
  declare tickFormatter: ChartTickFormatter | undefined;

  private readonly instructionsId: string;
  private readonly hiddenOverrides = new Map<string, boolean>();

  private measuredWidth = 0;
  private resizeObserver: ResizeObserver | null = null;
  private model: ChartModel | null = null;

  private activeIndex: number | null = null;
  private activeSeriesIndex = 0;
  private activeSource: "pointer" | "keyboard" = "keyboard";
  private pinned = false;
  private lastPointKey: string | null = null;

  constructor() {
    super();
    this.instructionsId = `${nextId("anga-chart")}-instructions`;
    this.values = [];
    this.labels = [];
    this.series = [];
    this.type = "line";
    this.height = 160;
    this.aspect = 0;
    this.label = "Chart";
    this.min = 0;
    this.max = 0;
    this.rightMin = 0;
    this.rightMax = 0;
    this.tone = "accent";
    this.showGrid = false;
    this.showLegend = true;
    this.maxPoints = 2000;
    this.interactive = false;
    this.loading = false;
    this.error = "";
    this.emptyText = "No data";
    this.locale = "";
    this.format = "number";
    this.currency = "USD";
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .root {
        position: relative;
        min-inline-size: 0;
      }

      .plot {
        isolation: isolate;
      }

      .line {
        stroke: var(
          --anga-chart-color,
          var(--anga-chart-tone, var(--anga-chart-series-1, var(--anga-color-accent)))
        );
      }

      .bar,
      .area {
        fill: var(
          --anga-chart-color,
          var(--anga-chart-tone, var(--anga-chart-series-1, var(--anga-color-accent)))
        );
      }

      .legend-swatch {
        background: var(
          --anga-chart-color,
          var(--anga-chart-tone, var(--anga-chart-series-1, var(--anga-color-accent)))
        );
      }

      .line[data-tone="gain"],
      .bar[data-tone="gain"],
      .area[data-tone="gain"],
      .legend-swatch[data-tone="gain"] {
        --anga-chart-tone: var(--anga-color-gain);
      }

      .line[data-tone="danger"],
      .bar[data-tone="danger"],
      .area[data-tone="danger"],
      .legend-swatch[data-tone="danger"] {
        --anga-chart-tone: var(--anga-color-danger);
      }

      .line[data-tone="muted"],
      .bar[data-tone="muted"],
      .area[data-tone="muted"],
      .legend-swatch[data-tone="muted"] {
        --anga-chart-tone: var(--anga-color-fg-muted);
      }

      .line[data-tone="pending"],
      .bar[data-tone="pending"],
      .area[data-tone="pending"],
      .legend-swatch[data-tone="pending"] {
        --anga-chart-tone: var(--anga-color-pending);
      }

      .line[data-tone="carbon"],
      .bar[data-tone="carbon"],
      .area[data-tone="carbon"],
      .legend-swatch[data-tone="carbon"] {
        --anga-chart-tone: var(--anga-color-carbon);
      }

      .line[data-tone="series-1"],
      .bar[data-tone="series-1"],
      .area[data-tone="series-1"],
      .legend-swatch[data-tone="series-1"] {
        --anga-chart-tone: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .line[data-tone="series-2"],
      .bar[data-tone="series-2"],
      .area[data-tone="series-2"],
      .legend-swatch[data-tone="series-2"] {
        --anga-chart-tone: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .line[data-tone="series-3"],
      .bar[data-tone="series-3"],
      .area[data-tone="series-3"],
      .legend-swatch[data-tone="series-3"] {
        --anga-chart-tone: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .line[data-tone="series-4"],
      .bar[data-tone="series-4"],
      .area[data-tone="series-4"],
      .legend-swatch[data-tone="series-4"] {
        --anga-chart-tone: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .line[data-tone="series-5"],
      .bar[data-tone="series-5"],
      .area[data-tone="series-5"],
      .legend-swatch[data-tone="series-5"] {
        --anga-chart-tone: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .line[data-tone="series-6"],
      .bar[data-tone="series-6"],
      .area[data-tone="series-6"],
      .legend-swatch[data-tone="series-6"] {
        --anga-chart-tone: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .line[data-dashed="true"] {
        stroke-dasharray: 5 4;
      }

      .y-axis {
        position: relative;
        display: block;
        block-size: 100%;
        padding: 0;
        overflow: visible;
      }

      /* The labels are absolute so they align to tick positions. This in-flow
         copy reserves the widest label in the grid column; without it the auto
         column collapses and the labels paint outside the host box. */
      .y-axis-sizer {
        display: block;
        block-size: 0;
        overflow: hidden;
        visibility: hidden;
        white-space: nowrap;
      }

      .y-axis-sizer > span {
        display: block;
      }

      .y-axis-label {
        position: absolute;
        inset-inline-end: 0;
        inline-size: max-content;
        transform: translateY(-50%);
        text-align: end;
        white-space: nowrap;
      }

      .y-axis--right .y-axis-label {
        text-align: start;
      }

      /* The right value axis owns the third grid column. Grid placement, not
         absolute positioning, reserves its gutter and keeps labels in-host. */
      .right-axis {
        grid-column: 3;
        align-items: flex-start;
      }

      .right-axis .y-axis-label {
        inset-inline-start: 0;
        inset-inline-end: auto;
        text-align: start;
      }

      .axis {
        position: relative;
        display: block;
        min-block-size: 1.35em;
        overflow: visible;
      }

      .axis-label {
        position: absolute;
        top: 0;
        transform: translateX(-50%);
        max-inline-size: 12ch;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .overlay {
        pointer-events: none;
      }

      .active-dot {
        fill: var(
          --anga-chart-point,
          var(--anga-chart-color, var(--anga-chart-focus, currentColor))
        );
        stroke: var(--anga-chart-point-stroke, var(--anga-color-bg));
        stroke-width: 1;
        pointer-events: none;
      }

      .loading,
      .error {
        position: absolute;
        inset: 0;
        z-index: var(--anga-z-raised, 1);
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .legend-item {
        min-inline-size: 0;
      }

      .legend-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .table {
        border-collapse: collapse;
      }

      @media (forced-colors: active) {
        .legend-swatch {
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.startObserving();
  }

  override disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    super.disconnectedCallback();
  }

  override firstUpdated(): void {
    this.startObserving();
  }

  override updated(): void {
    const model = this.model;
    if (!this.interactive) {
      this.activeIndex = null;
      this.pinned = false;
    } else if (this.activeIndex !== null) {
      if (!model || model.isEmpty || this.activeIndex >= model.length) {
        this.activeIndex = null;
        this.pinned = false;
      } else if (this.activeSeriesIndex >= model.visible.length) {
        this.activeSeriesIndex = Math.max(0, model.visible.length - 1);
      }
    }
    this.updateOverlay(false);
  }

  override render() {
    const aspect = this.effectiveAspect;
    const fallback = fallbackWidth(this.effectiveHeight, aspect);
    const width = Math.max(1, this.measuredWidth > 0 ? this.measuredWidth : fallback);
    // A real width / height ratio. The prop height only seeds the server fallback.
    const height = aspect > 0 ? Math.max(40, width / aspect) : this.effectiveHeight;
    const rtl = this.rtl;
    const model = buildChartModel({
      type: this.type,
      values: this.values,
      labels: this.labels,
      series: this.series,
      hidden: this.hiddenOverrides,
      tone: this.tone,
      min: this.min,
      max: this.max,
      rightMin: this.rightMin,
      rightMax: this.rightMax,
      width,
      height,
      rtl,
      maxPoints: this.maxPoints,
    });
    this.model = model;

    const state = this.stateFor(model);
    const ready = state === "ready";
    const sparkline = this.type === "sparkline";
    const showAxes = !sparkline;
    const yLabels = ready && showAxes ? model.yTicks : [];
    const rightLabels = ready && showAxes ? model.rightTicks : [];
    const xLabels = ready && showAxes ? this.xLabels(model) : [];
    const showLeftAxis = showAxes && model.hasLeftAxis && yLabels.length > 0;
    const showRightAxis = showAxes && model.hasRightAxis && rightLabels.length > 0;
    const legendVisible = this.showLegend && !sparkline && model.series.length > 1;
    const decimals = tickDecimals(model.yTicks.map((tick) => tick.value));
    const rightDecimals = tickDecimals(model.rightTicks.map((tick) => tick.value));
    const yTickLabels = yLabels.map((tick, index) => ({
      y: tick.y,
      text: this.tickText(tick.value, decimals, index),
    }));
    const rightTickLabels = rightLabels.map((tick, index) => ({
      y: tick.y,
      text: this.tickText(tick.value, rightDecimals, index),
    }));
    const table = this.tableModel(model);
    const areaMarks = model.lines.filter((mark) => mark.area !== null);
    const lineMarks = model.lines;

    return html`
      <div part="root" class="chart root" dir=${rtl ? "rtl" : "ltr"} data-state=${state}>
        <div part="frame" class="frame" style=${styleMap({ "--anga-chart-height": `${height}px` })}>
          <div
            part="y-axis"
            class="y-axis ${rtl ? "y-axis--right" : ""}"
            aria-hidden="true"
            ?hidden=${!showLeftAxis}
          >
            ${yTickLabels.map(
              (tick) => html`
                <span
                  class="y-axis-label"
                  style=${styleMap({ top: `${(tick.y / model.height) * 100}%` })}
                  >${tick.text}</span
                >
              `,
            )}
            <span class="y-axis-sizer" aria-hidden="true">
              ${yTickLabels.map((tick) => html`<span>${tick.text}</span>`)}
            </span>
          </div>
          <div
            part="right-axis"
            class="y-axis right-axis"
            aria-hidden="true"
            ?hidden=${!showRightAxis}
          >
            ${rightTickLabels.map(
              (tick) => html`
                <span
                  class="y-axis-label"
                  style=${styleMap({ top: `${(tick.y / model.height) * 100}%` })}
                  >${tick.text}</span
                >
              `,
            )}
            <span class="y-axis-sizer" aria-hidden="true">
              ${rightTickLabels.map((tick) => html`<span>${tick.text}</span>`)}
            </span>
          </div>
          <div
            part="plot"
            class="plot"
            role=${this.interactive ? "application" : nothing}
            tabindex=${this.interactive ? 0 : nothing}
            aria-label=${this.interactive ? this.label : nothing}
            aria-describedby=${this.interactive ? this.instructionsId : nothing}
            @keydown=${this.handleKeydown}
            @pointerdown=${this.handlePointerDown}
            @pointermove=${this.handlePointerMove}
            @pointerleave=${this.handlePointerLeave}
            @focus=${this.handleFocus}
            @blur=${this.handleBlur}
          >
            <svg
              part="svg"
              class="svg"
              viewBox="0 0 ${model.width} ${model.height}"
              preserveAspectRatio="none"
              width="100%"
              height="100%"
              role=${this.interactive ? nothing : "img"}
              aria-label=${this.interactive ? nothing : this.label}
              aria-hidden=${this.interactive ? "true" : nothing}
            >
              <g
                part="grid"
                class="grid"
                ?hidden=${!this.showGrid || !showAxes || yLabels.length === 0}
              >
                ${yLabels.map(
                  (tick) => svg`
                    <line
                      x1=${model.plot.x}
                      y1=${tick.y}
                      x2=${model.plot.x + model.plot.width}
                      y2=${tick.y}
                    ></line>
                  `,
                )}
              </g>
              <g part="area" class="areas" ?hidden=${areaMarks.length === 0}>
                ${areaMarks.map(
                  (mark) => svg`
                    <path
                      class="area"
                      data-tone=${mark.tone}
                      style=${this.toneStyle(mark.color)}
                      d=${mark.area ?? ""}
                    ></path>
                  `,
                )}
              </g>
              <g part="line" class="lines" ?hidden=${lineMarks.length === 0}>
                ${lineMarks.map(
                  (mark) => svg`
                    <path
                      part="line"
                      class="line"
                      data-tone=${mark.tone}
                      data-dashed=${mark.dashed ? "true" : "false"}
                      style=${this.toneStyle(mark.color)}
                      d=${mark.path}
                    ></path>
                  `,
                )}
              </g>
              <g part="bars" class="bars" ?hidden=${model.bars.length === 0}>
                ${model.bars.map(
                  (mark) => svg`
                    <path
                      class="bar"
                      data-tone=${mark.tone}
                      style=${this.toneStyle(mark.color)}
                      d=${mark.path}
                    ></path>
                  `,
                )}
              </g>
              <g part="overlay" class="overlay" ?hidden=${!this.interactive}>
                <line part="crosshair" class="crosshair" x1="0" y1="0" x2="0" y2="0" hidden></line>
                <circle part="active-dot" class="active-dot" cx="0" cy="0" r="2.5" hidden></circle>
                <circle part="focus-ring" class="focus-ring" cx="0" cy="0" r="4" hidden></circle>
              </g>
            </svg>
            <div
              part="tooltip"
              class="tooltip"
              aria-hidden="true"
              hidden
              @pointerdown=${this.stopEvent}
            ></div>
            <p part="empty" class="empty" ?hidden=${state !== "empty"}>
              ${this.emptyText || "No data"}
            </p>
            <p part="loading" class="loading" role="status" ?hidden=${state !== "loading"}>
              Loading
            </p>
            <p part="error" class="error" role="alert" ?hidden=${state !== "error"}>
              ${this.error}
            </p>
          </div>
          <div part="axis" class="axis" aria-hidden="true" ?hidden=${xLabels.length === 0}>
            ${xLabels.map(
              (tick) => html`
                <span
                  class="axis-label"
                  style=${styleMap({ left: `${(tick.x / model.width) * 100}%` })}
                  >${tick.label}</span
                >
              `,
            )}
          </div>
        </div>
        <div part="legend" class="legend" ?hidden=${!legendVisible}>
          ${model.series.map(
            (item, index) => html`
              <button
                type="button"
                part="legend-item"
                class="legend-item"
                aria-pressed=${item.hidden ? "false" : "true"}
                title=${`${item.hidden ? "Show" : "Hide"} ${this.seriesName(item, index)}`}
                @click=${() => this.toggleSeries(item)}
              >
                <span
                  part="legend-swatch"
                  class="legend-swatch"
                  data-tone=${item.tone}
                  style=${this.toneStyle(item.color)}
                  aria-hidden="true"
                ></span>
                <span class="legend-name">${this.seriesName(item, index)}</span>
              </button>
            `,
          )}
        </div>
        <p part="instructions" id=${this.instructionsId} class="visually-hidden">
          ${chartInstructions(rtl)} Use Page Up and Page Down to jump a page of points. Press Enter
          or Space to pin the tooltip.
        </p>
        <p part="status" class="visually-hidden" aria-live="polite" aria-atomic="true"></p>
        <table part="table" class="table visually-hidden">
          <caption>
            ${table.caption}
          </caption>
          <thead>
            <tr>
              ${table.columns.map((column) => html`<th scope="col">${column}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${table.rows.map(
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
    `;
  }

  private get effectiveHeight(): number {
    const height = Number(this.height);
    if (!Number.isFinite(height) || height <= 0) return 160;
    return Math.max(40, height);
  }

  private get effectiveAspect(): number {
    const aspect = Number(this.aspect);
    return Number.isFinite(aspect) && aspect > 0 ? aspect : 0;
  }

  private get rtl(): boolean {
    return getDirection(this) === "rtl";
  }

  private stateFor(model: ChartModel): ChartState {
    if (this.error && this.error.length > 0) return "error";
    if (this.loading) return "loading";
    if (model.isEmpty) return "empty";
    return "ready";
  }

  private xLabels(model: ChartModel): { index: number; x: number; label: string }[] {
    const out: { index: number; x: number; label: string }[] = [];
    for (const tick of model.xTicks) {
      const label = this.labelText(model.labels[tick.index] ?? "", tick.index);
      if (label.length > 0) out.push({ index: tick.index, x: tick.x, label });
    }
    return out;
  }

  private seriesName(item: NormalizedSeries, index: number): string {
    return item.name.length > 0 ? item.name : `Series ${index + 1}`;
  }

  private seriesLabel(item: NormalizedSeries): string {
    const index = this.model ? this.model.series.indexOf(item) : -1;
    return this.seriesName(item, index >= 0 ? index : 0);
  }

  /** Name plus the value scale when the chart has two axes. */
  private seriesLabelWithAxis(item: NormalizedSeries): string {
    const label = this.seriesLabel(item);
    if (!this.model?.hasRightAxis) return label;
    return `${label} (${item.axis} axis)`;
  }

  private tableModel(model: ChartModel): DataTableModel {
    const maxRows = 200;
    const length = model.length;
    const start = length > maxRows ? length - maxRows : 0;
    const capped = start > 0;
    const columns = ["Label", ...model.visible.map((item) => this.seriesLabelWithAxis(item))];
    const rows: string[][] = [];

    for (let index = start; index < length; index += 1) {
      const raw = model.labels[index];
      const row = [raw ? this.labelText(raw, index) : String(index + 1)];
      for (const item of model.visible) {
        const value = item.data[index] ?? null;
        row.push(value === null ? "No data" : this.valueText(value, item, index));
      }
      rows.push(row);
    }

    return {
      caption: capped
        ? `${this.label}. Showing the last ${maxRows} of ${length} rows.`
        : this.label,
      columns,
      rows,
    };
  }

  private toneStyle(color: string) {
    return styleMap(color.length > 0 ? { "--anga-chart-color": color } : {});
  }

  private get formatKind(): ChartFormat {
    return this.format === "percent" || this.format === "compact" || this.format === "currency"
      ? this.format
      : "number";
  }

  private valueText(
    value: number | null,
    item: NormalizedSeries | undefined,
    index: number,
  ): string {
    if (value === null || !Number.isFinite(value)) return "";
    if (typeof this.valueFormatter === "function") {
      try {
        return String(
          this.valueFormatter(value, {
            seriesId: item?.id ?? "",
            seriesName: item ? item.name : "",
            dataIndex: index,
          }),
        );
      } catch {
        // Fall back to the locale formatter when an author formatter throws.
      }
    }
    try {
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
      });
    } catch {
      return String(value);
    }
  }

  private labelText(label: string, index: number): string {
    if (label.length === 0) return "";
    if (typeof this.labelFormatter === "function") {
      try {
        return String(this.labelFormatter(label, index));
      } catch {
        return label;
      }
    }
    return label;
  }

  private tickText(value: number, decimals: number, index: number): string {
    if (typeof this.tickFormatter === "function") {
      try {
        return String(this.tickFormatter(value, index));
      } catch {
        // Fall back to the locale formatter when an author formatter throws.
      }
    }
    try {
      if (this.formatKind === "number") {
        return formatTick(value, this.locale, decimals);
      }
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
      });
    } catch {
      return String(value);
    }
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
    this.requestUpdate();
  }

  private toggleSeries(item: NormalizedSeries): void {
    const hidden = !item.hidden;
    this.hiddenOverrides.set(item.id, hidden);
    const detail: ChartSeriesToggleDetail = {
      id: item.id,
      name: item.name,
      hidden,
    };
    this.emit("series-toggle", detail);
    this.requestUpdate();
  }

  private indexFromPointer(event: PointerEvent): number | null {
    const model = this.model;
    const plot = this.renderRoot.querySelector<HTMLElement>(".plot");
    if (!model || !plot || model.isEmpty) return null;
    const rect = plot.getBoundingClientRect();
    const local = event.clientX - rect.left;
    const ratio = rect.width > 0 ? local / rect.width : 0;
    const x = (this.rtl ? 1 - ratio : ratio) * model.width;
    return model.nearestIndex(x);
  }

  private get isBlocked(): boolean {
    return this.loading || (this.error?.length ?? 0) > 0;
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.pinned || this.isBlocked) return;
    const index = this.indexFromPointer(event);
    if (index === null || index === this.activeIndex) return;
    this.activeSource = "pointer";
    this.activeIndex = index;
    this.updateOverlay(false);
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (!this.interactive || this.isBlocked || event.button !== 0) return;
    const index = this.indexFromPointer(event);
    if (index === null) return;
    this.activeSource = "pointer";
    if (this.pinned && this.activeIndex === index) {
      this.pinned = false;
      this.activeIndex = null;
      this.updateOverlay(false);
      return;
    }
    this.activeIndex = index;
    this.pinned = true;
    this.updateOverlay(true);
    this.emitPointSelect("pointer");
  };

  private readonly handlePointerLeave = (): void => {
    if (this.pinned) return;
    this.activeIndex = null;
    this.updateOverlay(false);
  };

  private readonly handleFocus = (): void => {
    if (!this.interactive || this.isBlocked) return;
    const model = this.model;
    if (!model || model.isEmpty) return;
    this.activeSource = "keyboard";
    if (this.activeIndex === null) {
      this.activeIndex = model.rtl ? model.length - 1 : 0;
      this.activeSeriesIndex = 0;
    }
    this.updateOverlay(true);
  };

  private readonly handleBlur = (): void => {
    if (this.pinned) return;
    this.activeIndex = null;
    this.updateOverlay(false);
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (!this.interactive || this.isBlocked) return;
    const model = this.model;
    if (!model || model.isEmpty) return;

    this.activeSource = "keyboard";
    const rtl = model.rtl;
    const visible = model.visible;
    const current = this.activeIndex ?? (rtl ? model.length - 1 : 0);
    const page = Math.max(1, Math.floor(model.length / 10));
    let next = current;
    let handled = true;

    switch (event.key) {
      case "ArrowRight":
        next = current + (rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        next = current + (rtl ? 1 : -1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = model.length - 1;
        break;
      case "PageUp":
        next = current - page;
        break;
      case "PageDown":
        next = current + page;
        break;
      case "ArrowUp":
        this.activeSeriesIndex = Math.max(0, this.activeSeriesIndex - 1);
        this.activeIndex = current;
        this.updateOverlay(true);
        event.preventDefault();
        return;
      case "ArrowDown":
        this.activeSeriesIndex = Math.min(
          Math.max(0, visible.length - 1),
          this.activeSeriesIndex + 1,
        );
        this.activeIndex = current;
        this.updateOverlay(true);
        event.preventDefault();
        return;
      case "Enter":
      case " ":
        this.activeIndex = current;
        this.pinned = !this.pinned;
        this.updateOverlay(true);
        this.emitPointSelect("keyboard");
        event.preventDefault();
        return;
      case "Escape":
        this.activeIndex = null;
        this.pinned = false;
        this.announce("");
        this.updateOverlay(false);
        event.preventDefault();
        return;
      default:
        handled = false;
    }

    if (!handled) return;
    const clamped = Math.max(0, Math.min(model.length - 1, next));
    this.activeIndex = clamped;
    this.updateOverlay(true);
    event.preventDefault();
  };

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private updateOverlay(announce: boolean): void {
    this.renderOverlay(announce);
    this.syncPointEvents();
  }

  private renderOverlay(announce: boolean): void {
    const model = this.model;
    const root = this.renderRoot;
    const overlay = root.querySelector<SVGGElement>('[part="overlay"]');
    const crosshair = root.querySelector<SVGLineElement>('[part="crosshair"]');
    const dot = root.querySelector<SVGCircleElement>('[part="active-dot"]');
    const focus = root.querySelector<SVGCircleElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!model || !overlay || !crosshair || !dot || !focus || !tooltip) return;

    const index = this.activeIndex;
    if (!this.interactive || this.isBlocked || index === null || model.isEmpty) {
      overlay.setAttribute("hidden", "");
      crosshair.setAttribute("hidden", "");
      dot.setAttribute("hidden", "");
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    const visible = model.visible;
    if (visible.length === 0) {
      overlay.setAttribute("hidden", "");
      crosshair.setAttribute("hidden", "");
      dot.setAttribute("hidden", "");
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    this.activeSeriesIndex = Math.max(0, Math.min(visible.length - 1, this.activeSeriesIndex));
    const item = visible[this.activeSeriesIndex];
    const label = model.labels[index] ?? String(index + 1);
    const value = item.data[index] ?? null;
    const x = model.xCenters[index];
    const y =
      value === null ? model.plot.y + model.plot.height / 2 : model.yForAxis(item.axis, value);

    overlay.removeAttribute("hidden");
    crosshair.removeAttribute("hidden");
    crosshair.setAttribute("x1", String(x));
    crosshair.setAttribute("x2", String(x));
    crosshair.setAttribute("y1", String(model.plot.y));
    crosshair.setAttribute("y2", String(model.plot.y + model.plot.height));
    dot.removeAttribute("hidden");
    dot.setAttribute("cx", String(x));
    dot.setAttribute("cy", String(y));
    focus.removeAttribute("hidden");
    focus.setAttribute("cx", String(x));
    focus.setAttribute("cy", String(y));

    const tooltipTitle = this.labelText(label, index);
    tooltip.replaceChildren(this.tooltipContent(tooltipTitle, model, index));
    tooltip.hidden = false;

    const plot = root.querySelector<HTMLElement>(".plot");
    const rect = plot?.getBoundingClientRect();
    const scaleX = rect && rect.width > 0 ? rect.width / model.width : 1;
    const scaleY = rect && rect.height > 0 ? rect.height / model.height : 1;
    const bounds = {
      x: 0,
      y: 0,
      width: rect && rect.width > 0 ? rect.width : model.width,
      height: rect && rect.height > 0 ? rect.height : model.height,
    };
    const size = {
      width: tooltip.offsetWidth || 180,
      height: tooltip.offsetHeight || 64,
    };
    const position = clampTooltip(x * scaleX, y * scaleY, { x: 0, y: 0, ...size }, bounds);
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;

    if (announce) {
      this.announce(
        pointAnnouncement(
          tooltipTitle,
          this.seriesLabelWithAxis(item),
          this.valueText(value, item, index),
          index,
          model.length,
        ),
      );
    }
  }

  private pointDetail(source: "pointer" | "keyboard"): ChartPointDetail | null {
    const model = this.model;
    const index = this.activeIndex;
    if (!model || index === null || model.isEmpty || model.visible.length === 0) return null;
    if (index < 0 || index >= model.length) return null;

    const visibleIndex = Math.max(0, Math.min(model.visible.length - 1, this.activeSeriesIndex));
    const item = model.visible[visibleIndex];
    const value = item.data[index] ?? null;
    const label = this.labelText(model.labels[index] ?? "", index) || String(index + 1);
    const seriesIndex = model.series.indexOf(item);
    return {
      seriesId: item.id,
      seriesIndex: seriesIndex >= 0 ? seriesIndex : visibleIndex,
      dataIndex: index,
      label,
      value,
      x: model.xCenters[index],
      y: value === null ? model.plot.y + model.plot.height / 2 : model.yForAxis(item.axis, value),
      source,
    };
  }

  private syncPointEvents(): void {
    const detail = this.pointDetail(this.activeSource);
    const key = detail ? `${detail.dataIndex}:${detail.seriesIndex}:${detail.seriesId}` : null;
    if (key === this.lastPointKey) return;
    this.lastPointKey = key;
    if (detail) this.emit("point-hover", detail);
    else this.emit("point-leave");
  }

  private emitPointSelect(source: "pointer" | "keyboard"): void {
    const detail = this.pointDetail(source);
    if (detail) this.emit("point-select", detail);
  }

  private tooltipContent(title: string, model: ChartModel, index: number): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const heading = doc.createElement("div");
    heading.className = "tooltip-title";
    heading.textContent = title || String(index + 1);
    fragment.append(heading);

    for (let position = 0; position < model.visible.length; position += 1) {
      const item = model.visible[position];
      const value = item.data[index] ?? null;
      const row = doc.createElement("div");
      row.className = "tooltip-row";
      const name = doc.createElement("span");
      name.textContent = this.seriesLabelWithAxis(item);
      const formatted = doc.createElement("span");
      formatted.className = "tooltip-value";
      formatted.textContent = value === null ? "No data" : this.valueText(value, item, index);
      row.append(name, formatted);
      fragment.append(row);
    }

    return fragment;
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }
}

defineElement("anga-chart", AngaChart);

export type {
  ChartAxis,
  ChartCurve,
  ChartPointDetail,
  ChartRange,
  ChartSeries,
  ChartSeriesToggleDetail,
  ChartTone,
  ChartType,
  SeriesType,
} from "./core/types.ts";
