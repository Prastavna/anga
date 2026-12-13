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
  round2,
  tickDecimals,
  type ChartFormat,
  type ChartTone,
} from "../chart/core/index.ts";
import {
  normalizeRadar,
  radarGeometry,
  radarPointSummary,
  radarTable,
  type NormalizedRadarSeries,
  type RadarAxisGeometry,
  type RadarDomain,
  type RadarGeometry,
  type RadarModel,
  type RadarSeries,
} from "../chart/core/radar.ts";
import { radarChartManifest } from "./manifest.ts";

/** Fixed view width for server and client agreement. */
const VIEW_WIDTH = 640;

export type RadarChartSeries = RadarSeries;

export interface RadarPointSelectDetail {
  axis: string;
  axisIndex: number;
  series: { id: string; name: string; value: number | null }[];
  point: { x: number; y: number };
}

export interface RadarSeriesToggleDetail {
  id: string;
  name: string;
  hidden: boolean;
}

interface RadarView {
  model: RadarModel;
  geometry: RadarGeometry;
}

interface BoxSize {
  width: number;
  height: number;
}

interface BoxPoint {
  x: number;
  y: number;
}

interface ViewBoxFit {
  scale: number;
  offsetX: number;
  offsetY: number;
}

function positive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function fitViewBox(view: BoxSize, box: BoxSize): ViewBoxFit {
  const viewWidth = positive(view.width, 1);
  const viewHeight = positive(view.height, 1);
  const boxWidth = positive(box.width, 0);
  const boxHeight = positive(box.height, 0);
  if (boxWidth === 0 || boxHeight === 0) return { scale: 0, offsetX: 0, offsetY: 0 };
  const scale = Math.min(boxWidth / viewWidth, boxHeight / viewHeight);
  return {
    scale,
    offsetX: (boxWidth - viewWidth * scale) / 2,
    offsetY: (boxHeight - viewHeight * scale) / 2,
  };
}

function viewBoxToBox(point: BoxPoint, view: BoxSize, box: BoxSize): BoxPoint {
  const fit = fitViewBox(view, box);
  return {
    x: fit.offsetX + point.x * fit.scale,
    y: fit.offsetY + point.y * fit.scale,
  };
}

function boxToViewBox(point: BoxPoint, view: BoxSize, box: BoxSize): BoxPoint | null {
  const fit = fitViewBox(view, box);
  if (!(fit.scale > 0)) return null;
  return {
    x: (point.x - fit.offsetX) / fit.scale,
    y: (point.y - fit.offsetY) / fit.scale,
  };
}

function finite(value: unknown, fallback: number): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/**
 * A native SVG radar chart with axis labels, ring levels and a toggleable
 * legend.
 *
 * The static image uses role img. Interactive mode adds one tab stop, arrow-key
 * axis and series movement, an axis tooltip, a polite live region and a
 * pointer hit area. RTL mirrors x only so glyphs stay upright.
 */
export class AngaRadarChart extends AngaElement {
  static override manifest = radarChartManifest;

  static override properties = {
    axes: { type: Array, attribute: false },
    series: { type: Array, attribute: false },
    label: { type: String },
    min: { type: Number },
    max: { type: Number },
    height: { type: Number },
    showLegend: { type: Boolean, attribute: "show-legend", reflect: true },
    showGrid: { type: Boolean, attribute: "show-grid", reflect: true },
    levels: { type: Number },
    fillOpacity: { type: Number, attribute: "fill-opacity" },
    interactive: { type: Boolean, reflect: true },
    locale: { type: String },
    format: { type: String, reflect: true },
    currency: { type: String },
    loading: { type: Boolean, reflect: true },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare axes: string[];
  declare series: RadarSeries[];
  declare label: string;
  declare min: number;
  declare max: number;
  declare height: number;
  declare showLegend: boolean;
  declare showGrid: boolean;
  declare levels: number;
  declare fillOpacity: number;
  declare interactive: boolean;
  declare locale: string;
  declare format: string;
  declare currency: string;
  declare loading: boolean;
  declare emptyText: string;

  private readonly helpId = nextId("anga-radar-help");
  private readonly summaryId = nextId("anga-radar-summary");
  private readonly hiddenOverrides = new Map<string, boolean>();

  private viewModel: RadarView | null = null;
  private activeAxis: number | null = null;
  private activeSeries = 0;
  private activeSource: "pointer" | "keyboard" = "keyboard";

  constructor() {
    super();
    this.axes = [];
    this.series = [];
    this.label = "Radar chart";
    this.min = 0;
    this.max = 0;
    this.height = 280;
    this.showLegend = true;
    this.showGrid = true;
    this.levels = 4;
    this.fillOpacity = 0.18;
    this.interactive = false;
    this.locale = "";
    this.format = "number";
    this.currency = "USD";
    this.loading = false;
    this.emptyText = "No data";
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .plot {
        position: relative;
        block-size: var(--anga-chart-height, 280px);
      }

      .radar-svg {
        block-size: 100%;
      }

      .ring {
        fill: none;
        stroke: var(--anga-chart-grid, var(--anga-color-border));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .axis-line {
        stroke: var(--anga-chart-axis-line, var(--anga-chart-grid, var(--anga-color-border)));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .axis-label {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .ring-label {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: calc(var(--anga-font-size-xs, 0.75rem) * 0.9);
        font-variant-numeric: tabular-nums;
      }

      .series,
      .legend-swatch {
        --anga-series-color: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .series[data-tone="series-2"],
      .legend-swatch[data-tone="series-2"] {
        --anga-series-color: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .series[data-tone="series-3"],
      .legend-swatch[data-tone="series-3"] {
        --anga-series-color: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .series[data-tone="series-4"],
      .legend-swatch[data-tone="series-4"] {
        --anga-series-color: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .series[data-tone="series-5"],
      .legend-swatch[data-tone="series-5"] {
        --anga-series-color: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .series[data-tone="series-6"],
      .legend-swatch[data-tone="series-6"] {
        --anga-series-color: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .series[data-tone="gain"],
      .legend-swatch[data-tone="gain"] {
        --anga-series-color: var(--anga-color-gain);
      }

      .series[data-tone="danger"],
      .legend-swatch[data-tone="danger"] {
        --anga-series-color: var(--anga-color-danger);
      }

      .series[data-tone="muted"],
      .legend-swatch[data-tone="muted"] {
        --anga-series-color: var(--anga-color-fg-muted);
      }

      .series[data-tone="pending"],
      .legend-swatch[data-tone="pending"] {
        --anga-series-color: var(--anga-color-pending);
      }

      .series[data-tone="carbon"],
      .legend-swatch[data-tone="carbon"] {
        --anga-series-color: var(--anga-color-carbon);
      }

      .series[data-tone="accent"],
      .legend-swatch[data-tone="accent"] {
        --anga-series-color: var(--anga-color-accent);
      }

      .series-line {
        fill: var(--anga-chart-color, var(--anga-series-color));
        fill-opacity: var(--anga-chart-area-opacity, 0.18);
        stroke: var(--anga-chart-color, var(--anga-series-color));
        stroke-width: var(--anga-chart-line-width, 2px);
        stroke-linejoin: round;
        stroke-linecap: round;
        vector-effect: non-scaling-stroke;
      }

      .series[data-dashed="true"] .series-line {
        stroke-dasharray: 5 4;
      }

      .series-point {
        fill: var(--anga-chart-point, var(--anga-chart-color, var(--anga-series-color)));
        stroke: var(--anga-chart-point-stroke, var(--anga-color-bg));
        stroke-width: 1;
      }

      .legend-swatch {
        background: var(--anga-chart-color, var(--anga-series-color));
      }

      .legend-item:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: max(9px, var(--anga-font-size-xs, 0.75rem));
        line-height: 1.35;
      }

      .radar-tooltip {
        white-space: normal;
      }

      .plot > .empty,
      .plot > .loading {
        position: absolute;
        inset: 0;
        z-index: var(--anga-z-raised, 1);
        background: var(--anga-chart-bg, var(--anga-color-bg));
      }

      .table {
        border-collapse: collapse;
      }

      @media (forced-colors: active) {
        .ring,
        .axis-line {
          stroke: CanvasText;
        }

        .series-line,
        .series-point {
          fill: CanvasText;
          stroke: Canvas;
          stroke-width: 1;
        }

        .legend-swatch {
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override updated(): void {
    const view = this.viewModel;
    if (!this.interactive || !view || view.geometry.axes.length < 3) {
      this.activeAxis = null;
      this.activeSource = "keyboard";
    } else if (this.activeAxis !== null) {
      this.activeAxis = clamp(this.activeAxis, 0, view.geometry.axes.length - 1);
    }

    const visible = view ? view.model.series.filter((item) => !item.hidden) : [];
    this.activeSeries = visible.length === 0 ? 0 : clamp(this.activeSeries, 0, visible.length - 1);

    this.syncOverlay(false);
    this.restoreStatus();
  }

  override render() {
    const rtl = getDirection(this) === "rtl";
    const height = this.effectiveHeight;
    const input = this.seriesInput();
    const model = normalizeRadar(this.axes, input, { min: this.min, max: this.max });
    const geometry = radarGeometry(model.axes, model.series, {
      width: VIEW_WIDTH,
      height,
      levels: this.levels,
      rtl,
      domain: model.domain,
    });
    this.viewModel = { model, geometry };

    const empty = model.axes.length < 3 || model.series.length === 0;
    const bodyHidden = this.loading || empty;
    const visible = model.series.filter((item) => !item.hidden);
    const legendVisible = this.showLegend && !bodyHidden && model.series.length > 0;
    const decimals = tickDecimals(geometry.ticks);
    const summary = this.summaryText(empty, model, visible.length);
    const table = radarTable(model.axes, model.series, {
      caption: this.label,
      formatValue: (value) => this.valueText(value),
      emptyText: this.emptyText,
    });
    const areaOpacity = this.areaOpacity;

    const rings = geometry.rings.map(
      (ring) => svg`<path part="ring" class="ring" d=${ring.path}></path>`,
    );

    const ringLabels = geometry.rings.map((ring) => {
      const point = ring.points[0];
      if (!point) return nothing;
      return svg`
        <text
          part="ring-label"
          class="ring-label"
          x=${point.x + (rtl ? -4 : 4)}
          y=${point.y + 3}
          text-anchor=${rtl ? "end" : "start"}
        >
          ${this.tickText(ring.value, decimals)}
        </text>
      `;
    });

    const axes = geometry.axes.map(
      (axis) => svg`
        <line
          part="axis-line"
          class="axis-line"
          x1=${geometry.center.x}
          y1=${geometry.center.y}
          x2=${axis.point.x}
          y2=${axis.point.y}
        ></line>
        <text
          part="axis-label"
          class="axis-label"
          x=${axis.labelPoint.x}
          y=${axis.labelPoint.y}
          text-anchor=${axis.anchor}
          dominant-baseline="middle"
        >
          ${axis.label}
        </text>
      `,
    );

    const seriesMarks = geometry.series.map(
      (item) => svg`
        <g
          part="series"
          class="series"
          data-tone=${item.tone}
          data-dashed=${item.dashed ? "true" : "false"}
          data-series-id=${item.id}
          style=${styleMap({
            "--anga-chart-area-opacity": String(areaOpacity),
            ...(item.color ? { "--anga-chart-color": item.color } : {}),
          })}
        >
          ${
            item.path
              ? svg`<path part="series-line" class="series-line" d=${item.path}></path>`
              : nothing
          }
          ${item.points.map((point) =>
            point
              ? svg`<circle
                  part="series-point"
                  class="series-point"
                  cx=${point.x}
                  cy=${point.y}
                  r="3"
                ></circle>`
              : nothing,
          )}
        </g>
      `,
    );

    return html`
      <div
        part="root"
        class="chart"
        data-state=${this.loading ? "loading" : empty ? "empty" : "ready"}
      >
        <div
          part="plot"
          class="plot"
          style=${styleMap({ "--anga-chart-height": `${height}px` })}
          tabindex=${this.interactive ? "0" : nothing}
          role=${this.interactive ? "application" : nothing}
          aria-label=${this.interactive ? `${this.label}. Interactive chart.` : nothing}
          aria-describedby=${this.interactive ? this.helpId : nothing}
          @keydown=${this.handleKeydown}
          @focus=${this.handleFocus}
          @blur=${this.handleBlur}
          @pointermove=${this.handlePointerMove}
          @pointerleave=${this.handlePointerLeave}
          @click=${this.handleClick}
        >
          <svg
            part="svg"
            class="svg radar-svg"
            role=${this.interactive ? nothing : "img"}
            aria-label=${this.interactive ? nothing : this.label}
            aria-describedby=${this.interactive ? nothing : this.summaryId}
            aria-hidden=${this.interactive ? "true" : nothing}
            preserveAspectRatio="xMidYMid meet"
            viewBox="0 0 ${VIEW_WIDTH} ${height}"
            width="100%"
            height=${height}
          >
            <g class="body" ?hidden=${bodyHidden}>
              <g part="grid" class="grid" ?hidden=${!this.showGrid}>
                ${rings} ${this.showGrid ? ringLabels : nothing}
              </g>
              <g class="axis">${axes}</g>
              <g class="series-layer">${seriesMarks}</g>
              <circle part="focus-ring" class="focus-ring" cx="0" cy="0" r="6" hidden></circle>
            </g>
          </svg>
          <div
            part="tooltip"
            class="tooltip radar-tooltip"
            aria-hidden="true"
            hidden
            @pointerdown=${this.stopEvent}
          ></div>
          <p part="empty" class="empty" ?hidden=${!empty || this.loading}>${this.emptyText}</p>
          <p part="loading" class="loading" role="status" ?hidden=${!this.loading}>Loading</p>
        </div>
        <div part="legend" class="legend" ?hidden=${!legendVisible}>
          ${model.series.map(
            (item) => html`
              <button
                part="legend-item"
                class="legend-item"
                type="button"
                aria-pressed=${item.hidden ? "false" : "true"}
                data-series-id=${item.id}
                title=${`${item.hidden ? "Show" : "Hide"} ${item.name}`}
                @click=${() => this.toggleSeries(item)}
              >
                <span
                  part="legend-swatch"
                  class="legend-swatch"
                  data-tone=${item.tone}
                  style=${styleMap(item.color ? { "--anga-chart-color": item.color } : {})}
                  aria-hidden="true"
                ></span>
                <span class="legend-name">${item.name}</span>
              </button>
            `,
          )}
        </div>
        <p part="summary" id=${this.summaryId} class="summary">${summary}</p>
        <p part="instructions" class="visually-hidden" id=${this.helpId}>
          Use the arrow keys to move between axes. Up and Down change the series. Home and End jump
          to the first and last axis. Press Enter to announce the active axis, and Escape to clear
          it.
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
    return Math.max(160, Math.round(finite(this.height, 280)));
  }

  private get areaOpacity(): number {
    return clamp(finite(this.fillOpacity, 0.18), 0, 1);
  }

  private get formatKind(): ChartFormat {
    return this.format === "percent" || this.format === "compact" || this.format === "currency"
      ? this.format
      : "number";
  }

  private seriesInput(): RadarSeries[] {
    const source = Array.isArray(this.series) ? this.series : [];
    return source.map((item, index) => {
      const id =
        item?.id !== null && item?.id !== undefined && String(item.id).trim().length > 0
          ? String(item.id)
          : `series-${index + 1}`;
      const override = this.hiddenOverrides.get(id);
      return {
        ...item,
        id,
        hidden: override === undefined ? item?.hidden === true : override,
      };
    });
  }

  private summaryText(empty: boolean, model: RadarModel, visibleCount: number): string {
    const title = this.label || "Radar chart";
    if (empty) return `${title}. ${this.emptyText || "No data"}`;

    const parts = [`${title}.`, `${model.axes.length} axes.`];
    if (visibleCount === model.series.length) {
      parts.push(`${model.series.length} series.`);
    } else {
      parts.push(`${visibleCount} of ${model.series.length} series shown.`);
    }
    parts.push(
      `Values from ${this.valueText(model.domain.min)} to ${this.valueText(model.domain.max)}.`,
    );
    return parts.join(" ");
  }

  private valueText(value: number | null): string {
    if (value === null || !Number.isFinite(value)) return this.emptyText || "No data";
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

  private toggleSeries(item: NormalizedRadarSeries): void {
    const hidden = !item.hidden;
    this.hiddenOverrides.set(item.id, hidden);
    this.emit<RadarSeriesToggleDetail>("series-toggle", {
      id: item.id,
      name: item.name,
      hidden,
    });
    this.requestUpdate();
  }

  private axisAtPointer(event: PointerEvent): number | null {
    const view = this.viewModel;
    const svgElement = this.renderRoot.querySelector<SVGSVGElement>('[part="svg"]');
    if (!view || !svgElement || view.geometry.axes.length === 0) return null;
    const rect = svgElement.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    const point = boxToViewBox(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      { width: VIEW_WIDTH, height: view.geometry.height },
      { width: rect.width, height: rect.height },
    );
    if (!point) return null;
    if (point.x < 0 || point.x > VIEW_WIDTH || point.y < 0 || point.y > view.geometry.height) {
      return null;
    }

    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    view.geometry.axes.forEach((axis, index) => {
      const dx = axis.point.x - point.x;
      const dy = axis.point.y - point.y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    return best;
  }

  private readonly handleFocus = (): void => {
    if (!this.interactive || this.loading) return;
    if (!this.viewModel || this.viewModel.geometry.axes.length === 0) return;
    this.activeSource = "keyboard";
    if (this.activeAxis === null) this.activeAxis = 0;
    this.syncOverlay(true);
  };

  private readonly handleBlur = (): void => {
    if (this.activeAxis === null) return;
    this.activeAxis = null;
    this.activeSource = "keyboard";
    this.syncOverlay(false);
    this.announce("");
  };

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const view = this.viewModel;
    if (!this.interactive || this.loading || !view) return;
    const axes = view.geometry.axes;
    if (axes.length < 3) return;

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

    const visible = view.model.series.filter((item) => !item.hidden);
    const current = this.activeAxis ?? 0;
    this.activeSource = "keyboard";

    if (event.key === "Escape") {
      this.activeAxis = null;
      this.syncOverlay(false);
      this.announce("");
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      this.activeAxis = current;
      this.syncOverlay(true);
      this.emitPointSelect();
      return;
    }

    if (event.key === "Home") {
      this.activeAxis = 0;
      this.syncOverlay(true);
      return;
    }

    if (event.key === "End") {
      this.activeAxis = axes.length - 1;
      this.syncOverlay(true);
      return;
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (visible.length === 0) return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      this.activeSeries = clamp(this.activeSeries + direction, 0, visible.length - 1);
      this.activeAxis = current;
      this.syncOverlay(true, true);
      return;
    }

    const rtl = getDirection(this) === "rtl";
    const direction =
      event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
    if (direction === 0) return;
    this.activeAxis = clamp(current + direction, 0, axes.length - 1);
    this.syncOverlay(true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive || this.loading || !this.viewModel) return;
    if (this.viewModel.geometry.axes.length < 3) return;
    const index = this.axisAtPointer(event);
    if (index === null) return;
    if (index === this.activeAxis && this.activeSource === "pointer") return;
    this.activeAxis = index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitPointSelect();
  };

  private readonly handlePointerLeave = (): void => {
    if (this.activeSource !== "pointer" || this.activeAxis === null) return;
    this.activeAxis = null;
    this.syncOverlay(false);
  };

  private readonly handleClick = (event: MouseEvent): void => {
    if (!this.interactive || this.loading || !this.viewModel) return;
    const index = this.axisAtPointer(event as PointerEvent);
    if (index === null) return;
    this.activeAxis = index;
    this.activeSource = "pointer";
    this.syncOverlay(false);
    this.emitPointSelect();
  };

  private readonly stopEvent = (event: Event): void => {
    event.stopPropagation();
  };

  private syncOverlay(announce: boolean, seriesOnly = false): void {
    const root = this.renderRoot;
    const view = this.viewModel;
    const focus = root.querySelector<SVGCircleElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    if (!focus || !tooltip) return;

    const axis =
      this.activeAxis !== null && view ? (view.geometry.axes[this.activeAxis] ?? null) : null;
    if (!this.interactive || this.loading || !view || !axis) {
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      return;
    }

    focus.removeAttribute("hidden");
    focus.setAttribute("cx", String(axis.point.x));
    focus.setAttribute("cy", String(axis.point.y));
    focus.setAttribute("r", "6");

    const visible = view.model.series.filter((item) => !item.hidden);
    tooltip.replaceChildren(this.tooltipContent(axis, visible));
    tooltip.hidden = false;

    const svgElement = root.querySelector<SVGSVGElement>('[part="svg"]');
    const plot = root.querySelector<HTMLElement>('[part="plot"]');
    if (svgElement && plot) {
      this.positionTooltip(tooltip, svgElement, plot, axis.point, view.geometry.height);
    }

    if (announce) this.announceActive(seriesOnly);
  }

  private positionTooltip(
    tooltip: HTMLElement,
    svgElement: SVGSVGElement,
    plot: HTMLElement,
    point: BoxPoint,
    viewHeight: number,
  ): void {
    const svgRect = svgElement.getBoundingClientRect();
    const plotRect = plot.getBoundingClientRect();
    if (svgRect.width <= 0 || svgRect.height <= 0) {
      tooltip.style.left = `${round2((point.x / VIEW_WIDTH) * 100)}%`;
      tooltip.style.top = `${round2((point.y / viewHeight) * 100)}%`;
      return;
    }

    const local = viewBoxToBox(
      point,
      { width: VIEW_WIDTH, height: viewHeight },
      { width: svgRect.width, height: svgRect.height },
    );
    const anchorX = svgRect.left - plotRect.left + local.x;
    const anchorY = svgRect.top - plotRect.top + local.y;
    const bounds = {
      x: 0,
      y: 0,
      width: plotRect.width || svgRect.width,
      height: plotRect.height || svgRect.height,
    };
    const position = clampTooltip(
      anchorX,
      anchorY,
      { x: 0, y: 0, width: tooltip.offsetWidth || 180, height: tooltip.offsetHeight || 64 },
      bounds,
      10,
    );
    tooltip.style.left = `${position.x}px`;
    tooltip.style.top = `${position.y}px`;
  }

  private tooltipContent(
    axis: RadarAxisGeometry,
    visible: readonly NormalizedRadarSeries[],
  ): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = axis.label;
    fragment.append(title);

    if (visible.length === 0) {
      const row = doc.createElement("div");
      row.className = "tooltip-row";
      const name = doc.createElement("span");
      name.textContent = "Series";
      const value = doc.createElement("span");
      value.className = "tooltip-value";
      value.textContent = this.emptyText || "No data";
      row.append(name, value);
      fragment.append(row);
      return fragment;
    }

    for (const item of visible) {
      const row = doc.createElement("div");
      row.className = "tooltip-row";
      const name = doc.createElement("span");
      name.textContent = item.name;
      const value = doc.createElement("span");
      value.className = "tooltip-value";
      value.textContent = this.valueText(item.data[axis.index] ?? null);
      row.append(name, value);
      fragment.append(row);
    }

    return fragment;
  }

  private announceActive(seriesOnly = false): void {
    const view = this.viewModel;
    if (!view || this.activeAxis === null) {
      this.announce("");
      return;
    }
    const axis = view.geometry.axes[this.activeAxis];
    if (!axis) {
      this.announce("");
      return;
    }
    const visible = view.model.series.filter((item) => !item.hidden);
    if (visible.length === 0) {
      this.announce(`${axis.label}. Axis ${this.activeAxis + 1} of ${view.geometry.axes.length}.`);
      return;
    }

    const options = {
      formatValue: (value: number) => this.valueText(value),
      emptyText: this.emptyText,
    };
    if (seriesOnly) {
      const item = visible[clamp(this.activeSeries, 0, visible.length - 1)];
      this.announce(
        radarPointSummary(axis.label, item.name, item.data[axis.index] ?? null, {
          ...options,
          index: axis.index,
          count: view.geometry.axes.length,
        }),
      );
      return;
    }

    const parts = visible.map((item) =>
      radarPointSummary(axis.label, item.name, item.data[axis.index] ?? null, options),
    );
    this.announce(
      `${parts.join(" ")} Axis ${this.activeAxis + 1} of ${view.geometry.axes.length}.`,
    );
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || status.textContent || !this.interactive) return;
    if (this.activeSource !== "keyboard") return;
    if (this.activeAxis === null) return;
    this.announceActive(false);
  }

  private emitPointSelect(): void {
    const view = this.viewModel;
    if (!view || this.activeAxis === null) return;
    const axis = view.geometry.axes[this.activeAxis];
    if (!axis) return;
    const visible = view.model.series.filter((item) => !item.hidden);
    this.emit<RadarPointSelectDetail>("point-select", {
      axis: axis.label,
      axisIndex: axis.index,
      series: visible.map((item) => ({
        id: item.id,
        name: item.name,
        value: item.data[axis.index] ?? null,
      })),
      point: { x: axis.point.x, y: axis.point.y },
    });
  }

  private announce(message: string): void {
    const live = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (live) live.textContent = message;
  }
}

defineElement("anga-radar-chart", AngaRadarChart);

export type { ChartTone, RadarDomain };
