import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  chartStyles,
  clamp,
  clampTooltip,
  formatTick,
  formatValue,
  tickDecimals,
  type ChartFormat,
} from "../chart/core/index.ts";
import {
  heatmapCells,
  heatmapDomain,
  heatmapPivot,
  heatmapPreview,
  heatmapTable,
  heatmapTicks,
  type HeatmapCell,
  type HeatmapDomain,
  type HeatmapPreviewModel,
  type HeatmapScale,
  type HeatmapTableModel,
} from "../chart/core/heatmap.ts";
import { heatmapChartManifest } from "./manifest.ts";

/** Fixed view box. Only the plot stretches; text is HTML at a fixed scale. */
const VIEW = 1000;
/** Largest matrix drawn without sampling. */
export const HEATMAP_MAX_CELLS = 40000;
/** Largest matrix that can show a value in each cell. */
const VALUE_CELL_LIMIT = 900;
/** Smallest cell, in CSS pixels, that can hold a legible value. */
const VALUE_MIN_WIDTH = 30;
const VALUE_MIN_HEIGHT = 18;
const MAX_ROW_LABELS = 24;

export interface HeatmapCellSelectDetail {
  row: number;
  column: number;
  rowLabel: string;
  columnLabel: string;
  value: number | null;
}

interface HeatmapView {
  preview: HeatmapPreviewModel;
  scale: HeatmapScale;
  cells: HeatmapCell[];
  table: HeatmapTableModel;
  ticks: number[];
  tickDecimals: number;
  rtl: boolean;
  height: number;
  empty: boolean;
  summary: string;
  valuesVisible: boolean;
  showGrid: boolean;
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function hasFiniteValues(values: readonly (readonly unknown[])[] | undefined): boolean {
  if (!Array.isArray(values)) return false;
  for (const row of values) {
    if (!Array.isArray(row)) continue;
    for (const value of row) {
      if (value === null || value === undefined) continue;
      if (Number.isFinite(Number(value))) return true;
    }
  }
  return false;
}

/**
 * Label indexes for a dense axis.
 *
 * The first and last labels always stay. If the last label would collide with
 * the previous stride label, the previous one is dropped so no two labels share
 * a band.
 */
export function heatmapLabelIndexes(count: number, stride: number): number[] {
  if (!(count > 0)) return [];
  const step = Math.max(1, Math.floor(Number.isFinite(stride) ? stride : 1));
  const indexes = new Set<number>();
  indexes.add(0);
  for (let index = step; index < count - 1; index += step) indexes.add(index);
  if (count > 1) {
    const last = count - 1;
    const previous = [...indexes].filter((index) => index < last).sort((a, b) => b - a)[0];
    if (previous !== undefined && previous > 0 && last - previous < step) {
      indexes.delete(previous);
    }
    indexes.add(last);
  }
  return [...indexes].sort((a, b) => a - b);
}

/**
 * Resolve the visible domain from data and the explicit min/max props.
 *
 * The shared chart contract applies: 0 means auto on that side. A single
 * explicit side is honoured and the other side comes from the data.
 */
export function resolveHeatmapDomain(
  values: readonly (readonly (number | null | undefined)[])[] | undefined,
  min = 0,
  max = 0,
): HeatmapDomain {
  const auto = heatmapDomain(values);
  let lo = Number.isFinite(min) && min !== 0 ? min : auto.min;
  let hi = Number.isFinite(max) && max !== 0 ? max : auto.max;
  if (!Number.isFinite(lo)) lo = 0;
  if (!Number.isFinite(hi)) hi = 0;
  if (lo > hi) [lo, hi] = [hi, lo];
  return { min: lo, max: hi };
}

/**
 * A general matrix heatmap.
 *
 * The SVG holds the coloured cells only. Row and column labels are HTML at a
 * fixed size, so a narrow host never shrinks text below 9 CSS pixels. The plot
 * uses a fixed view box and `preserveAspectRatio="none"`; no text shares it.
 */
export class AngaHeatmapChart extends AngaElement {
  static override manifest = heatmapChartManifest;

  static override properties = {
    rows: { type: Array, attribute: false },
    columns: { type: Array, attribute: false },
    values: { type: Array, attribute: false },
    label: { type: String },
    height: { type: Number },
    colorScale: { type: String, attribute: "color-scale", reflect: true },
    min: { type: Number },
    max: { type: Number },
    format: { type: String, reflect: true },
    currency: { type: String },
    showValues: { type: Boolean, attribute: "show-values", reflect: true },
    showLegend: { type: Boolean, attribute: "show-legend", reflect: true },
    locale: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
    loading: { type: Boolean, reflect: true },
    interactive: { type: Boolean, reflect: true },
  };

  declare rows: string[];
  declare columns: string[];
  declare values: (number | null)[][];
  declare label: string;
  declare height: number;
  declare colorScale: string;
  declare min: number;
  declare max: number;
  declare format: string;
  declare currency: string;
  declare showValues: boolean;
  declare showLegend: boolean;
  declare locale: string;
  declare emptyText: string;
  declare loading: boolean;
  declare interactive: boolean;

  private readonly helpId = nextId("anga-heatmap-help");
  private readonly summaryId = nextId("anga-heatmap-summary");
  private model: HeatmapView | null = null;
  private measuredWidth = 0;
  private resizeObserver: ResizeObserver | null = null;
  private activeIndex: number | null = null;
  private activeSource: "pointer" | "keyboard" = "keyboard";
  private lastEmitKey: string | null = null;

  constructor() {
    super();
    this.rows = [];
    this.columns = [];
    this.values = [];
    this.label = "Heatmap";
    this.height = 260;
    this.colorScale = "sequential";
    this.min = 0;
    this.max = 0;
    this.format = "number";
    this.currency = "USD";
    this.showValues = false;
    this.showLegend = true;
    this.locale = "";
    this.emptyText = "No data";
    this.loading = false;
    this.interactive = false;
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .heatmap {
        position: relative;
        min-inline-size: 0;
        --anga-heat-low: var(--anga-chart-heat-low, var(--anga-chart-bg, var(--anga-color-bg)));
        --anga-heat-high: var(
          --anga-chart-heat-high,
          var(--anga-chart-series-1, var(--anga-color-accent))
        );
        --anga-heat-zero: var(--anga-chart-heat-zero, var(--anga-chart-bg, var(--anga-color-bg)));
        --anga-heat-down: var(
          --anga-chart-heat-down,
          var(--anga-chart-down, var(--anga-color-danger))
        );
        --anga-heat-up: var(--anga-chart-heat-up, var(--anga-chart-up, var(--anga-color-gain)));
      }

      .frame {
        display: grid;
        grid-template-columns: minmax(0, 30%) minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr);
        column-gap: var(--anga-space-1, 0.25rem);
        row-gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      .column-axis {
        position: relative;
        grid-column: 2;
        grid-row: 1;
        block-size: 1.5em;
        overflow: hidden;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        line-height: 1.2;
      }

      .row-axis {
        position: relative;
        grid-column: 1;
        grid-row: 2;
        overflow: hidden;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        line-height: 1.2;
      }

      .column-label,
      .row-label {
        position: absolute;
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }

      .column-label {
        top: 50%;
      }

      .row-label {
        inset-inline: 0;
        padding-inline-end: var(--anga-space-1, 0.25rem);
        text-align: end;
        line-height: 1;
      }

      .plot {
        position: relative;
        grid-column: 2;
        grid-row: 2;
        min-inline-size: 0;
        block-size: var(--anga-chart-height, 260px);
        touch-action: manipulation;
      }

      .plot:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .svg {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        overflow: hidden;
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .cell {
        shape-rendering: crispEdges;
        fill: var(--anga-cell-color, var(--anga-heat-low));
      }

      .cell[data-null="true"] {
        fill: none;
        stroke: var(--anga-chart-grid, var(--anga-color-border));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .grid-line line {
        stroke: var(--anga-chart-grid, var(--anga-color-border));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        opacity: 0.5;
      }

      .cell-focus {
        fill: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
        vector-effect: non-scaling-stroke;
        pointer-events: none;
      }

      .cell-values {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      .cell-value {
        position: absolute;
        transform: translate(-50%, -50%);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: center;
        color: var(--anga-color-fg);
        font-size: max(9px, 0.625rem);
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }

      .cell-value[data-level="contrast"] {
        color: var(--anga-color-bg);
      }

      .plot > .empty,
      .plot > .loading {
        position: absolute;
        inset: 0;
        z-index: var(--anga-z-raised, 1);
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .legend {
        display: grid;
        direction: ltr;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
      }

      .legend-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
      }

      .legend-swatch {
        display: block;
        block-size: 0.5rem;
        border: 1px solid var(--anga-color-border);
        border-radius: var(--anga-radius-sm, 0);
      }

      .legend-ticks {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-variant-numeric: tabular-nums;
      }

      .legend-null {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
      }

      .legend-null-swatch {
        display: inline-block;
        inline-size: 0.75rem;
        block-size: 0.75rem;
        border: 1px solid var(--anga-color-border);
        border-radius: var(--anga-radius-sm, 0);
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        line-height: 1.35;
      }

      .tooltip {
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
      }

      .table {
        border-collapse: collapse;
      }

      @media (forced-colors: active) {
        .cell {
          fill: CanvasText;
          stroke: Canvas;
          stroke-width: 1;
        }

        .cell[data-null="true"] {
          fill: none;
          stroke: GrayText;
        }

        .legend-swatch,
        .legend-null-swatch {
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
    if (!this.interactive || !model || model.empty || model.cells.length === 0) {
      this.activeIndex = null;
      this.activeSource = "keyboard";
      this.lastEmitKey = null;
    } else if (this.activeIndex !== null) {
      this.activeIndex = clamp(this.activeIndex, 0, model.cells.length - 1);
    }
    this.syncOverlay(false);
    this.restoreStatus();
  }

  override render() {
    const rtl = this.rtl;
    const model = this.view(rtl);
    this.model = model;
    const state = this.loading ? "loading" : model.empty ? "empty" : "ready";
    const bodyHidden = state !== "ready";
    const legendVisible = this.showLegend && !bodyHidden;
    const { preview, cells, scale } = model;
    const columnCount = preview.columns.length;
    const rowCount = preview.rows.length;
    const columnStride = Math.max(1, Math.ceil(columnCount / 12));
    const rowCapacity = Math.max(2, Math.min(MAX_ROW_LABELS, Math.floor(model.height / 18)));
    const rowStride = Math.max(1, Math.ceil(rowCount / rowCapacity));
    const columnBand = columnCount > 0 ? Math.min(100, (columnStride / columnCount) * 100) : 0;
    const columnLabelIndexes = new Set(heatmapLabelIndexes(columnCount, columnStride));
    const rowLabelIndexes = new Set(heatmapLabelIndexes(rowCount, rowStride));
    const description = this.interactive ? this.helpId : this.summaryId;
    const gradient = this.legendGradient(scale);

    return html`
      <div part="root" class="chart heatmap" dir=${rtl ? "rtl" : "ltr"} data-state=${state}>
        <div class="frame" style=${styleMap({ "--anga-chart-height": `${model.height}px` })}>
          <div part="axis" class="column-axis" aria-hidden="true">
            ${preview.columns.map((label, index) => {
              if (!columnLabelIndexes.has(index)) return nothing;
              const physical = rtl ? columnCount - 1 - index : index;
              const centered = physical > 0 && physical < columnCount - 1;
              const position = centered
                ? `${((physical + 0.5) / columnCount) * 100}%`
                : physical === 0
                  ? "0%"
                  : "100%";
              const transform = centered
                ? "translate(-50%, -50%)"
                : physical === 0
                  ? "translateY(-50%)"
                  : "translate(-100%, -50%)";
              return html`
                <span
                  part="column-label"
                  class="column-label"
                  style=${styleMap({
                    left: position,
                    transform,
                    "max-inline-size": `${columnBand}%`,
                    "text-align": centered ? "center" : physical === 0 ? "left" : "right",
                  })}
                  >${label}</span
                >
              `;
            })}
          </div>
          <div part="axis" class="row-axis" aria-hidden="true">
            ${preview.rows.map((label, index) => {
              if (!rowLabelIndexes.has(index)) return nothing;
              const top = ((index + 0.5) / rowCount) * 100;
              return html`
                <span
                  part="row-label"
                  class="row-label"
                  style=${styleMap({
                    top: `clamp(0.65em, ${top}%, calc(100% - 0.65em))`,
                    transform: "translateY(-50%)",
                  })}
                  >${label}</span
                >
              `;
            })}
          </div>
          <div
            part="plot"
            class="plot"
            role=${this.interactive ? "application" : "img"}
            aria-label=${this.label}
            aria-describedby=${description}
            tabindex=${this.interactive ? 0 : nothing}
            @keydown=${this.handleKeydown}
            @focus=${this.handleFocus}
            @blur=${this.handleBlur}
            @pointermove=${this.handlePointerMove}
            @pointerleave=${this.handlePointerLeave}
            @click=${this.handleClick}
          >
            <svg
              part="svg"
              class="svg"
              viewBox="0 0 ${VIEW} ${VIEW}"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <g part="grid-line" class="grid-line" ?hidden=${!model.showGrid || bodyHidden}>
                ${
                  model.showGrid && !bodyHidden
                    ? svg`
                      ${Array.from({ length: Math.max(0, columnCount - 1) }, (_, index) => {
                        const x = ((index + 1) / columnCount) * VIEW;
                        return svg`<line x1=${x} y1="0" x2=${x} y2=${VIEW}></line>`;
                      })}
                      ${Array.from({ length: Math.max(0, rowCount - 1) }, (_, index) => {
                        const y = ((index + 1) / rowCount) * VIEW;
                        return svg`<line x1="0" y1=${y} x2=${VIEW} y2=${y}></line>`;
                      })}
                    `
                    : nothing
                }
              </g>
              <g class="cells" ?hidden=${bodyHidden}>
                ${cells.map(
                  (cell) => svg`
                    <rect
                      part="cell"
                      class="cell"
                      data-row=${cell.row}
                      data-column=${cell.column}
                      data-null=${cell.value === null ? "true" : "false"}
                      x=${cell.x}
                      y=${cell.y}
                      width=${cell.width}
                      height=${cell.height}
                      style=${styleMap({ "--anga-cell-color": this.cellColor(cell, scale) })}
                    ></rect>
                  `,
                )}
              </g>
              <rect
                part="cell-focus"
                class="cell-focus"
                x="0"
                y="0"
                width="0"
                height="0"
                hidden
              ></rect>
            </svg>
            ${
              model.valuesVisible && !bodyHidden
                ? html`
                    <div class="cell-values" aria-hidden="true">
                      ${cells
                        .filter(
                          (cell): cell is HeatmapCell & { value: number } => cell.value !== null,
                        )
                        .map((cell) => {
                          const physical = rtl ? columnCount - 1 - cell.column : cell.column;
                          return html`
                            <span
                              part="cell-value"
                              class="cell-value"
                              data-level=${
                                cell.intensity !== null &&
                                (cell.intensity <= 0.2 || cell.intensity >= 0.8)
                                  ? "contrast"
                                  : "default"
                              }
                              style=${styleMap({
                                left: `${((physical + 0.5) / columnCount) * 100}%`,
                                top: `${((cell.row + 0.5) / rowCount) * 100}%`,
                                "inline-size": `${(1 / columnCount) * 100}%`,
                              })}
                              >${this.valueText(cell.value)}</span
                            >
                          `;
                        })}
                    </div>
                  `
                : nothing
            }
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
          </div>
        </div>
        <div part="legend" class="legend" ?hidden=${!legendVisible}>
          <div class="legend-head">
            <span>${scale === "diverging" ? "Diverging" : "Value"}</span>
            <span class="legend-null">
              <span class="legend-null-swatch" aria-hidden="true"></span>No data
            </span>
          </div>
          <div
            part="legend-swatch"
            class="legend-swatch"
            style=${styleMap({ background: gradient })}
            aria-hidden="true"
          ></div>
          <div class="legend-ticks">
            ${model.ticks.map((tick) => html`<span>${this.tickText(tick, model.tickDecimals)}</span>`)}
          </div>
        </div>
        <p part="summary" id=${this.summaryId} class="summary">${model.summary}</p>
        <p part="instructions" id=${this.helpId} class="visually-hidden">
          Use the arrow keys to move between cells. Home and End move to the first and last column
          of the row. Control with Home or End moves to the first or last cell. Press Enter to
          announce the active cell, and Escape to clear it.
        </p>
        <p
          part="status"
          class="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        ></p>
        <table part="table" class="table visually-hidden">
          <caption>
            ${model.table.caption}
          </caption>
          <thead>
            <tr>
              ${model.table.columns.map((column) => html`<th scope="col">${column}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${model.table.rows.map(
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

  private get rtl(): boolean {
    return getDirection(this) === "rtl";
  }

  private get effectiveHeight(): number {
    return Math.max(120, Math.round(finite(this.height, 260)));
  }

  private get formatKind(): ChartFormat {
    return this.format === "percent" || this.format === "compact" || this.format === "currency"
      ? this.format
      : "number";
  }

  private view(rtl: boolean): HeatmapView {
    const rows = Array.isArray(this.rows) ? this.rows : [];
    const columns = Array.isArray(this.columns) ? this.columns : [];
    const values = Array.isArray(this.values) ? this.values : [];
    const preview = heatmapPreview(rows, columns, values, HEATMAP_MAX_CELLS);
    const domain = resolveHeatmapDomain(values, this.min, this.max);
    const scale: HeatmapScale = this.colorScale === "diverging" ? "diverging" : "sequential";
    const height = this.effectiveHeight;
    const count = Math.max(1, preview.rows.length, preview.columns.length);
    const gap = Math.min(1.5, (VIEW / count) * 0.08);
    const cells = heatmapCells(preview.rows, preview.columns, preview.values, {
      width: VIEW,
      height: VIEW,
      rtl,
      gap,
      domain,
      scale,
      formatValue: (value) => this.valueText(value),
      emptyText: "No data",
    });
    const empty = preview.totalCells === 0 || !hasFiniteValues(values);
    const plotWidth = this.measuredWidth > 0 ? this.measuredWidth : 640;
    const cellWidth = preview.columns.length > 0 ? plotWidth / preview.columns.length : 0;
    const cellHeight = preview.rows.length > 0 ? height / preview.rows.length : 0;
    const valuesVisible =
      this.showValues &&
      preview.rows.length > 0 &&
      preview.columns.length > 0 &&
      preview.rows.length * preview.columns.length <= VALUE_CELL_LIMIT &&
      cellWidth >= VALUE_MIN_WIDTH &&
      cellHeight >= VALUE_MIN_HEIGHT;
    const ticks = empty ? [] : heatmapTicks(domain, 5);
    const table = heatmapTable(rows, columns, values, {
      caption: this.label,
      maxRows: 200,
      formatValue: (value) => this.valueText(value),
      emptyText: "No data",
    });

    return {
      preview,
      scale,
      cells,
      table,
      ticks,
      tickDecimals: tickDecimals(ticks),
      rtl,
      height,
      empty,
      summary: this.summaryText(empty, rows.length, columns.length, preview, domain, scale),
      valuesVisible,
      showGrid:
        preview.rows.length > 1 &&
        preview.columns.length > 1 &&
        preview.rows.length <= 60 &&
        preview.columns.length <= 60,
    };
  }

  private summaryText(
    empty: boolean,
    rowCount: number,
    columnCount: number,
    preview: HeatmapPreviewModel,
    domain: HeatmapDomain,
    scale: HeatmapScale,
  ): string {
    const parts = [`${this.label || "Heatmap"}.`];
    if (empty) {
      parts.push(this.emptyText || "No data");
      return parts.join(" ");
    }

    parts.push(`${rowCount} rows by ${columnCount} columns.`);
    if (preview.preview) {
      parts.push(
        `Preview. Showing ${preview.rows.length} of ${rowCount} rows and ` +
          `${preview.columns.length} of ${columnCount} columns.`,
      );
    }
    parts.push(`Values from ${this.valueText(domain.min)} to ${this.valueText(domain.max)}.`);
    if (scale === "diverging") {
      parts.push(`Diverging midpoint ${this.valueText(heatmapPivot(domain))}.`);
    }
    return parts.join(" ");
  }

  private valueText(value: number): string {
    try {
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
        maximumFractionDigits: 2,
      });
    } catch {
      return String(value);
    }
  }

  private tickText(value: number, decimals: number): string {
    try {
      if (this.formatKind === "number") return formatTick(value, this.locale, decimals);
      return formatValue(value, {
        locale: this.locale || undefined,
        format: this.formatKind,
        currency: this.currency || undefined,
      });
    } catch {
      return String(value);
    }
  }

  private cellColor(cell: HeatmapCell, scale: HeatmapScale): string {
    return this.intensityColor(scale, cell.intensity);
  }

  private intensityColor(scale: HeatmapScale, value: number | null): string {
    if (value === null) return "transparent";
    // Quantise to one percent so the browser caches a small set of fills even
    // for a 40000-cell fallback.
    const intensity = Math.round(value * 100) / 100;
    if (scale === "diverging") {
      if (intensity <= 0.5) {
        const down = Math.round((1 - intensity * 2) * 1000) / 10;
        return `color-mix(in oklab, var(--anga-heat-down) ${down}%, var(--anga-heat-zero))`;
      }
      const up = Math.round((intensity - 0.5) * 2000) / 10;
      return `color-mix(in oklab, var(--anga-heat-up) ${up}%, var(--anga-heat-zero))`;
    }
    const high = Math.round(intensity * 1000) / 10;
    return `color-mix(in oklab, var(--anga-heat-high) ${high}%, var(--anga-heat-low))`;
  }

  private legendGradient(scale: HeatmapScale): string {
    const stops = [0, 0.25, 0.5, 0.75, 1].map(
      (step) => `${this.intensityColor(scale, step)} ${step * 100}%`,
    );
    return `linear-gradient(to right, ${stops.join(", ")})`;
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

  private activeCell(): HeatmapCell | null {
    const model = this.model;
    if (!model || this.activeIndex === null) return null;
    return model.cells[this.activeIndex] ?? null;
  }

  private cellAtPointer(event: MouseEvent): { index: number; cell: HeatmapCell } | null {
    const model = this.model;
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (!model || model.empty || !plot) return null;
    const columns = model.preview.columns.length;
    const rows = model.preview.rows.length;
    if (columns === 0 || rows === 0) return null;
    const rect = plot.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    const physical = clamp(Math.floor(x * columns), 0, columns - 1);
    const column = model.rtl ? columns - 1 - physical : physical;
    const row = clamp(Math.floor(y * rows), 0, rows - 1);
    const index = row * columns + column;
    const cell = model.cells[index];
    return cell ? { index, cell } : null;
  }

  private cellDetail(cell: HeatmapCell): HeatmapCellSelectDetail {
    const model = this.model;
    const row = model?.preview.rowIndexes[cell.row] ?? cell.row;
    const column = model?.preview.columnIndexes[cell.column] ?? cell.column;
    return {
      row,
      column,
      rowLabel: cell.rowLabel,
      columnLabel: cell.columnLabel,
      value: cell.value,
    };
  }

  private emitCellSelect(cell: HeatmapCell, force: boolean): void {
    const key = `${cell.row}:${cell.column}`;
    if (!force && key === this.lastEmitKey) return;
    this.lastEmitKey = key;
    this.emit("cell-select", this.cellDetail(cell));
  }

  private announceCell(cell: HeatmapCell): void {
    this.announce(
      `${cell.rowLabel}, ${cell.columnLabel}. ` +
        `${cell.value === null ? "No data" : this.valueText(cell.value)}. ` +
        `Row ${cell.row + 1} of ${this.model?.preview.rows.length ?? 0}, ` +
        `column ${cell.column + 1} of ${this.model?.preview.columns.length ?? 0}.`,
    );
  }

  private readonly handleFocus = (): void => {
    if (!this.interactive || !this.model || this.model.empty) return;
    this.activeSource = "keyboard";
    if (this.activeIndex === null && this.model.cells.length > 0) this.activeIndex = 0;
    this.syncOverlay(true);
  };

  private readonly handleBlur = (): void => {
    if (this.activeIndex === null) return;
    this.activeIndex = null;
    this.activeSource = "keyboard";
    this.lastEmitKey = null;
    this.syncOverlay(false);
    this.announce("");
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const model = this.model;
    if (!this.interactive || this.loading || !model || model.empty) return;
    const columns = model.preview.columns.length;
    const rows = model.preview.rows.length;
    if (columns === 0 || rows === 0) return;

    const keys = [
      "ArrowRight",
      "ArrowLeft",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
      "Enter",
      " ",
      "Escape",
    ];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    const current = this.activeIndex ?? 0;
    const row = Math.floor(current / columns);
    const column = current % columns;
    this.activeSource = "keyboard";

    if (event.key === "Escape") {
      this.activeIndex = null;
      this.lastEmitKey = null;
      this.syncOverlay(false);
      this.announce("");
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      this.activeIndex = current;
      const cell = this.activeCell();
      if (cell) {
        this.syncOverlay(true);
        this.emitCellSelect(cell, true);
      }
      return;
    }

    let nextRow = row;
    let nextColumn = column;

    switch (event.key) {
      case "ArrowRight":
        nextColumn = column + (model.rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        nextColumn = column + (model.rtl ? 1 : -1);
        break;
      case "ArrowDown":
        nextRow = row + 1;
        break;
      case "ArrowUp":
        nextRow = row - 1;
        break;
      case "Home":
        if (event.ctrlKey || event.metaKey) {
          this.activeIndex = 0;
          this.syncOverlay(true);
          return;
        }
        nextColumn = 0;
        break;
      case "End":
        if (event.ctrlKey || event.metaKey) {
          this.activeIndex = model.cells.length - 1;
          this.syncOverlay(true);
          return;
        }
        nextColumn = columns - 1;
        break;
      default:
        return;
    }

    const clampedRow = clamp(nextRow, 0, rows - 1);
    const clampedColumn = clamp(nextColumn, 0, columns - 1);
    this.activeIndex = clampedRow * columns + clampedColumn;
    this.syncOverlay(true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.loading || this.model?.empty) return;
    const hit = this.cellAtPointer(event);
    if (!hit) return;
    if (hit.index !== this.activeIndex) {
      this.activeIndex = hit.index;
      this.activeSource = "pointer";
      this.syncOverlay(false);
    }
    this.emitCellSelect(hit.cell, false);
  };

  private readonly handlePointerLeave = (): void => {
    this.lastEmitKey = null;
    if (this.activeSource !== "pointer" || this.activeIndex === null) return;
    this.activeIndex = null;
    this.syncOverlay(false);
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (!this.interactive || this.loading || this.model?.empty) return;
    const hit = this.cellAtPointer(event);
    if (!hit) return;
    this.activeIndex = hit.index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitCellSelect(hit.cell, true);
  };

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private syncOverlay(announce: boolean): void {
    const root = this.renderRoot;
    const model = this.model;
    const focus = root.querySelector<SVGRectElement>('[part="cell-focus"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!focus || !tooltip) return;

    const cell = this.activeCell();
    if (!this.interactive || this.loading || !model || model.empty || !cell) {
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    focus.removeAttribute("hidden");
    const inset = Math.min(1, cell.width / 4, cell.height / 4);
    focus.setAttribute("x", String(cell.x + inset));
    focus.setAttribute("y", String(cell.y + inset));
    focus.setAttribute("width", String(Math.max(0, cell.width - inset * 2)));
    focus.setAttribute("height", String(Math.max(0, cell.height - inset * 2)));

    tooltip.replaceChildren(this.tooltipContent(cell));
    tooltip.hidden = false;

    const plot = root.querySelector<HTMLElement>('[part="plot"]');
    const rect = plot?.getBoundingClientRect();
    const width = rect && rect.width > 0 ? rect.width : VIEW;
    const height = rect && rect.height > 0 ? rect.height : VIEW;
    const anchorX = ((cell.x + cell.width / 2) / VIEW) * width;
    const anchorY = ((cell.y + cell.height / 2) / VIEW) * height;
    const position = clampTooltip(
      anchorX,
      anchorY,
      { x: 0, y: 0, width: tooltip.offsetWidth || 160, height: tooltip.offsetHeight || 56 },
      { x: 0, y: 0, width, height },
      10,
    );
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;

    if (announce) this.announceCell(cell);
  }

  private tooltipContent(cell: HeatmapCell): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = `${cell.rowLabel}, ${cell.columnLabel}`;
    fragment.append(title);

    const row = doc.createElement("div");
    row.className = "tooltip-row";
    const name = doc.createElement("span");
    name.textContent = "Value";
    const value = doc.createElement("span");
    value.className = "tooltip-value";
    value.textContent = cell.value === null ? "No data" : this.valueText(cell.value);
    row.append(name, value);
    fragment.append(row);
    return fragment;
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || !this.interactive || this.activeSource !== "keyboard") return;
    if (status.textContent) return;
    const cell = this.activeCell();
    if (cell) this.announceCell(cell);
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }
}

defineElement("anga-heatmap-chart", AngaHeatmapChart);
