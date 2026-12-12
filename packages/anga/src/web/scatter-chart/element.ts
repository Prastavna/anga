import { css, html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  chartInstructions,
  chartStyles,
  clamp,
  clampTooltip,
  formatTick,
  formatValue,
  linearScale,
  niceTicks,
  plotBox,
  pointAnnouncement,
  pointsPath,
  resolveDomain,
  round2,
  tickCountForHeight,
  tickDecimals,
  type ChartTone,
  type ScatterGroup,
  type ScatterPoint,
} from "../chart/core/index.ts";
import { scatterChartManifest } from "./manifest.ts";

/** Fixed view width for server and client agreement. */
const VIEW_WIDTH = 640;
const INSETS = { top: 18, right: 20, bottom: 44, left: 56 };
const CIRCLE_LIMIT = 160;
export const SCATTER_BIN_COLUMNS = 36;
export const SCATTER_BIN_ROWS = 20;
const SERIES_TONES: ChartTone[] = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

export type ScatterTier = "circles" | "path" | "bins";

/** Public input shapes, re-exported so consumers need one import. */
export type ScatterChartPoint = ScatterPoint;
export type ScatterChartGroup = ScatterGroup;

export interface ScatterChartPointModel {
  /** Index in the filtered, finite point list. */
  index: number;
  id: string;
  label: string;
  x: number;
  y: number;
  size: number;
  group: string;
  radius: number;
}

export interface ScatterChartGroupModel {
  name: string;
  color: string;
  tone: ChartTone;
}

export interface ScatterChartBinModel {
  group: string;
  count: number;
  x: number;
  y: number;
  radius: number;
}

export interface ScatterPointSelection {
  id: string;
  index: number;
  group: string;
  x: number;
  y: number;
  size: number;
}

export interface ScatterGroupToggleDetail {
  name: string;
  hidden: boolean;
}

interface BoxSize {
  width: number;
  height: number;
}

interface BoxPoint {
  x: number;
  y: number;
}

export interface ViewBoxFit {
  scale: number;
  offsetX: number;
  offsetY: number;
}

function positive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * Fit a fixed viewBox into a box with the default `xMidYMid meet` behaviour.
 *
 * Pure so the tooltip and pointer mapping can be tested without a browser.
 */
export function fitViewBox(view: BoxSize, box: BoxSize): ViewBoxFit {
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

/** Map a viewBox point into box pixels, including letterbox offsets. */
export function viewBoxToBox(point: BoxPoint, view: BoxSize, box: BoxSize): BoxPoint {
  const fit = fitViewBox(view, box);
  return {
    x: fit.offsetX + point.x * fit.scale,
    y: fit.offsetY + point.y * fit.scale,
  };
}

/** Map box pixels back into viewBox units. Null when the box has no size. */
export function boxToViewBox(point: BoxPoint, view: BoxSize, box: BoxSize): BoxPoint | null {
  const fit = fitViewBox(view, box);
  if (!(fit.scale > 0)) return null;
  return {
    x: (point.x - fit.offsetX) / fit.scale,
    y: (point.y - fit.offsetY) / fit.scale,
  };
}

function finite(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function toneFor(index: number): ChartTone {
  return SERIES_TONES[index % SERIES_TONES.length] ?? "series-1";
}

/**
 * Filter points to finite pairs and derive an area-proportional radius.
 *
 * Area grows with `size`, so the radius grows with its square root. A point
 * without a size keeps the minimum radius.
 */
export function normalizeScatterPoints(
  points: readonly ScatterPoint[] | undefined,
  pointRadius = 4,
  maxRadius = 18,
): ScatterChartPointModel[] {
  const source = Array.isArray(points) ? points : [];
  const filtered: Array<Omit<ScatterChartPointModel, "radius">> = [];
  let maxSize = 0;

  for (const item of source) {
    const x = Number(item.x);
    const y = Number(item.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const sizeValue = Number(item.size);
    const size = Number.isFinite(sizeValue) && sizeValue > 0 ? sizeValue : 0;
    if (size > maxSize) maxSize = size;
    const index = filtered.length;
    filtered.push({
      index,
      id: item.id && item.id.length > 0 ? item.id : `point-${index}`,
      label: String(item.label ?? "").trim() || item.id || `Point ${index + 1}`,
      x,
      y,
      size,
      group: item.group ?? "",
    });
  }

  const min = Math.max(0, finite(pointRadius, 4));
  const max = Math.max(min, finite(maxRadius, 18));

  return filtered.map((item) => ({
    ...item,
    radius: maxSize > 0 ? round2(min + (max - min) * Math.sqrt(item.size / maxSize)) : round2(min),
  }));
}

/** Merge declared groups with groups discovered in the points, in data order. */
export function scatterGroups(
  points: readonly ScatterChartPointModel[],
  groups: readonly ScatterGroup[] | undefined,
): ScatterChartGroupModel[] {
  const declared = Array.isArray(groups) ? groups : [];
  const result: ScatterChartGroupModel[] = [];
  const seen = new Set<string>();

  declared.forEach((group, index) => {
    const name = String(group.name ?? "").trim();
    if (name.length === 0 || seen.has(name)) return;
    seen.add(name);
    result.push({
      name,
      color: group.color ?? "",
      tone: group.tone ?? toneFor(index),
    });
  });

  for (const point of points) {
    if (point.group.length === 0 || seen.has(point.group)) continue;
    seen.add(point.group);
    result.push({ name: point.group, color: "", tone: toneFor(result.length) });
  }

  return result;
}

/**
 * Pick the cheapest render tier that keeps the chart readable.
 *
 * `maxPoints` caps the path tier. Beyond it the data is aggregated into bins.
 */
export function scatterTier(count: number, maxPoints = 2000): ScatterTier {
  const cap = Math.max(1, Math.floor(finite(maxPoints, 2000)));
  const circleLimit = Math.min(CIRCLE_LIMIT, cap);
  if (count <= circleLimit) return "circles";
  if (count <= cap) return "path";
  return "bins";
}

/**
 * Aggregate points into screen-relative cells and size each cell by count.
 *
 * Aggregation runs per group so the legend colours stay meaningful.
 */
export function scatterBins(
  points: readonly ScatterChartPointModel[],
  xMap: (value: number) => number,
  yMap: (value: number) => number,
  box: { x: number; y: number; width: number; height: number },
  pointRadius = 4,
  maxRadius = 18,
  columns = SCATTER_BIN_COLUMNS,
  rows = SCATTER_BIN_ROWS,
): ScatterChartBinModel[] {
  const safeColumns = Math.max(1, Math.floor(columns));
  const safeRows = Math.max(1, Math.floor(rows));
  const buckets = new Map<string, Map<string, { sumX: number; sumY: number; count: number }>>();
  let maxCount = 0;

  for (const point of points) {
    const px = xMap(point.x);
    const py = yMap(point.y);
    const column = clamp(
      Math.floor(((px - box.x) / Math.max(1, box.width)) * safeColumns),
      0,
      safeColumns - 1,
    );
    const row = clamp(
      Math.floor(((py - box.y) / Math.max(1, box.height)) * safeRows),
      0,
      safeRows - 1,
    );
    const key = `${column}:${row}`;
    let groupBuckets = buckets.get(point.group);
    if (!groupBuckets) {
      groupBuckets = new Map();
      buckets.set(point.group, groupBuckets);
    }
    const bucket = groupBuckets.get(key) ?? { sumX: 0, sumY: 0, count: 0 };
    bucket.sumX += px;
    bucket.sumY += py;
    bucket.count += 1;
    if (bucket.count > maxCount) maxCount = bucket.count;
    groupBuckets.set(key, bucket);
  }

  const min = Math.max(0, finite(pointRadius, 4));
  const max = Math.max(min, finite(maxRadius, 18));
  const result: ScatterChartBinModel[] = [];

  for (const [group, groupBuckets] of buckets) {
    for (const bucket of groupBuckets.values()) {
      result.push({
        group,
        count: bucket.count,
        x: round2(bucket.sumX / bucket.count),
        y: round2(bucket.sumY / bucket.count),
        radius: maxCount > 0 ? round2(min + (max - min) * Math.sqrt(bucket.count / maxCount)) : min,
      });
    }
  }

  return result;
}

function effectiveHeight(height: number): number {
  return Math.max(120, Math.round(finite(height, 260)));
}

interface ScatterLayout {
  points: ScatterChartPointModel[];
  groups: ScatterChartGroupModel[];
  visible: ScatterChartPointModel[];
  box: { x: number; y: number; width: number; height: number };
  xMap: (value: number) => number;
  yMap: (value: number) => number;
  xTicks: number[];
  yTicks: number[];
  xDecimals: number;
  yDecimals: number;
  tier: ScatterTier;
  height: number;
}

/**
 * A quantitative scatter chart with three render tiers and an optional
 * keyboard-and-pointer interaction layer.
 *
 * The SVG is always a complete, fixed-viewBox image with role img, so a server
 * render and a static client render show the same chart. Interactive mode adds
 * focus, live announcements and a tooltip above that image.
 */
export class AngaScatterChart extends AngaElement {
  static override manifest = scatterChartManifest;

  static override properties = {
    points: { type: Array, attribute: false },
    groups: { type: Array, attribute: false },
    xLabel: { type: String, attribute: "x-label" },
    yLabel: { type: String, attribute: "y-label" },
    xMin: { type: Number, attribute: "x-min" },
    xMax: { type: Number, attribute: "x-max" },
    yMin: { type: Number, attribute: "y-min" },
    yMax: { type: Number, attribute: "y-max" },
    pointRadius: { type: Number, attribute: "point-radius" },
    maxRadius: { type: Number, attribute: "max-radius" },
    maxPoints: { type: Number, attribute: "max-points" },
    showGrid: { type: Boolean, attribute: "show-grid", reflect: true },
    label: { type: String },
    height: { type: Number },
    interactive: { type: Boolean, reflect: true },
    tooltip: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare points: ScatterPoint[];
  declare groups: ScatterGroup[];
  declare xLabel: string;
  declare yLabel: string;
  declare xMin: number;
  declare xMax: number;
  declare yMin: number;
  declare yMax: number;
  declare pointRadius: number;
  declare maxRadius: number;
  declare maxPoints: number;
  declare showGrid: boolean;
  declare label: string;
  declare height: number;
  declare interactive: boolean;
  declare tooltip: boolean;
  declare loading: boolean;
  declare error: string;
  declare emptyText: string;

  private readonly helpId = nextId("anga-scatter-help");
  private hiddenGroups = new Set<string>();
  private activeIndex = -1;
  private activeSource: "pointer" | "keyboard" = "keyboard";
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    super();
    this.points = [];
    this.groups = [];
    this.xLabel = "";
    this.yLabel = "";
    this.xMin = 0;
    this.xMax = 0;
    this.yMin = 0;
    this.yMax = 0;
    this.pointRadius = 4;
    this.maxRadius = 18;
    this.maxPoints = 2000;
    this.showGrid = true;
    this.label = "Scatter chart";
    this.height = 260;
    this.interactive = false;
    this.tooltip = true;
    this.loading = false;
    this.error = "";
    this.emptyText = "No data";
  }

  protected override firstUpdated(): void {
    const plot = this.renderRoot.querySelector<HTMLElement>('[part="plot"]');
    if (plot && typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.updateOverlay(false));
      this.resizeObserver.observe(plot);
    }
  }

  protected override updated(): void {
    this.updateOverlay(false);
    this.restoreStatus();
  }

  override disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    super.disconnectedCallback();
  }

  static override styles = [
    baseStyles,
    chartStyles,
    css`
      :host {
        display: block;
      }

      .plot {
        block-size: var(--anga-chart-height, 260px);
      }

      .scatter-svg {
        block-size: 100%;
      }

      .mark {
        --anga-mark-color: var(--anga-chart-series-1, var(--anga-color-accent));
        fill: var(--anga-chart-color, var(--anga-mark-color));
        stroke: var(--anga-chart-point-stroke, var(--anga-color-bg));
        stroke-width: 1;
      }

      .mark[data-tone="series-2"] {
        --anga-mark-color: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .mark[data-tone="series-3"] {
        --anga-mark-color: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .mark[data-tone="series-4"] {
        --anga-mark-color: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .mark[data-tone="series-5"] {
        --anga-mark-color: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .mark[data-tone="series-6"] {
        --anga-mark-color: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .mark[data-tone="gain"] {
        --anga-mark-color: var(--anga-color-gain);
      }

      .mark[data-tone="danger"] {
        --anga-mark-color: var(--anga-color-danger);
      }

      .mark[data-tone="muted"] {
        --anga-mark-color: var(--anga-color-fg-muted);
      }

      .mark[data-tone="pending"] {
        --anga-mark-color: var(--anga-color-pending);
      }

      .mark[data-tone="carbon"] {
        --anga-mark-color: var(--anga-color-carbon);
      }

      .mark[data-tone="accent"] {
        --anga-mark-color: var(--anga-color-accent);
      }

      .path-mark {
        stroke: none;
        fill-opacity: 0.9;
      }

      .mark.bin {
        fill-opacity: 0.55;
        stroke-width: 0;
      }

      .axis-line {
        stroke: var(--anga-chart-grid, var(--anga-color-border));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .tick {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
      }

      .axis-label {
        fill: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .legend-swatch {
        --anga-swatch-color: var(--anga-chart-series-1, var(--anga-color-accent));
        background: var(--anga-chart-color, var(--anga-swatch-color));
      }

      .legend-swatch[data-tone="series-2"] {
        --anga-swatch-color: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .legend-swatch[data-tone="series-3"] {
        --anga-swatch-color: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .legend-swatch[data-tone="series-4"] {
        --anga-swatch-color: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .legend-swatch[data-tone="series-5"] {
        --anga-swatch-color: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .legend-swatch[data-tone="series-6"] {
        --anga-swatch-color: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .legend-swatch[data-tone="gain"] {
        --anga-swatch-color: var(--anga-color-gain);
      }

      .legend-swatch[data-tone="danger"] {
        --anga-swatch-color: var(--anga-color-danger);
      }

      .legend-swatch[data-tone="muted"] {
        --anga-swatch-color: var(--anga-color-fg-muted);
      }

      .legend-swatch[data-tone="pending"] {
        --anga-swatch-color: var(--anga-color-pending);
      }

      .legend-swatch[data-tone="carbon"] {
        --anga-swatch-color: var(--anga-color-carbon);
      }

      .legend-swatch[data-tone="accent"] {
        --anga-swatch-color: var(--anga-color-accent);
      }

      .legend-item:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .scatter-tooltip {
        white-space: nowrap;
      }

      .plot .loading,
      .plot .error {
        position: absolute;
        inset: 0;
      }
    `,
  ];

  override render() {
    const layout = this.layout();
    const hasData = layout.points.length > 0;
    const hasError = this.error.length > 0;
    const bodyHidden = this.loading || hasError || !hasData;
    const rtl = getDirection(this) === "rtl";
    const active = this.interactive
      ? (layout.visible.find((point) => point.index === this.activeIndex) ?? null)
      : null;
    const tooltipVisible = Boolean(active) && this.tooltip && !bodyHidden;
    const groupByName = new Map(layout.groups.map((group) => [group.name, group]));
    const height = layout.height;

    const xTickText = (value: number): string => formatTick(value, "", layout.xDecimals);
    const yTickText = (value: number): string => formatTick(value, "", layout.yDecimals);
    const numberText = (value: number): string => formatValue(value, { maximumFractionDigits: 2 });

    const gridLines = this.showGrid
      ? [
          ...layout.xTicks.map(
            (tick) => html`
              <line
                x1=${layout.xMap(tick)}
                y1=${layout.box.y}
                x2=${layout.xMap(tick)}
                y2=${layout.box.y + layout.box.height}
              ></line>
            `,
          ),
          ...layout.yTicks.map(
            (tick) => html`
              <line
                x1=${layout.box.x}
                y1=${layout.yMap(tick)}
                x2=${layout.box.x + layout.box.width}
                y2=${layout.yMap(tick)}
              ></line>
            `,
          ),
        ]
      : [];

    const marks =
      layout.tier === "circles"
        ? layout.visible.map((point) => {
            const group = groupByName.get(point.group);
            return html`
              <circle
                part="mark"
                class="mark"
                data-tone=${group?.tone ?? "series-1"}
                data-index=${point.index}
                cx=${layout.xMap(point.x)}
                cy=${layout.yMap(point.y)}
                r=${point.radius}
                style=${styleMap(group?.color ? { "--anga-chart-color": group.color } : {})}
              ></circle>
            `;
          })
        : nothing;

    const paths =
      layout.tier === "path"
        ? [...groupPoints(layout.visible)].map(([name, points]) => {
            const group = groupByName.get(name);
            return html`
              <path
                part="mark"
                class="mark path-mark"
                data-tone=${group?.tone ?? "series-1"}
                data-group=${name}
                d=${pointsPath(
                  points.map((point) => ({
                    x: layout.xMap(point.x),
                    y: layout.yMap(point.y),
                    radius: point.radius,
                  })),
                )}
                style=${styleMap(group?.color ? { "--anga-chart-color": group.color } : {})}
              ></path>
            `;
          })
        : nothing;

    const bins =
      layout.tier === "bins"
        ? scatterBins(
            layout.visible,
            layout.xMap,
            layout.yMap,
            layout.box,
            this.pointRadius,
            this.maxRadius,
          ).map((bin) => {
            const group = groupByName.get(bin.group);
            return html`
              <circle
                part="mark"
                class="mark bin"
                data-tone=${group?.tone ?? "series-1"}
                data-count=${bin.count}
                cx=${bin.x}
                cy=${bin.y}
                r=${bin.radius}
                style=${styleMap(group?.color ? { "--anga-chart-color": group.color } : {})}
              ></circle>
            `;
          })
        : nothing;

    const pointer = active
      ? { x: layout.xMap(active.x), y: layout.yMap(active.y) }
      : { x: 0, y: 0 };
    const tableLimit = 1000;
    const tableRows = layout.points.slice(0, tableLimit);
    const tableCaption =
      layout.points.length > tableLimit
        ? `${this.label}. Showing the first ${tableLimit} of ${layout.points.length} points.`
        : `${this.label}. ${layout.points.length} points.`;

    return html`
      <div part="root" class="chart">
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
        >
          <svg
            part="svg"
            class="svg scatter-svg"
            role=${this.interactive ? nothing : "img"}
            aria-label=${this.interactive ? nothing : this.label}
            aria-hidden=${this.interactive ? "true" : nothing}
            preserveAspectRatio="xMidYMid meet"
            viewBox="0 0 ${VIEW_WIDTH} ${height}"
            width="100%"
            height=${height}
          >
            <g class="body" ?hidden=${bodyHidden}>
              <g part="grid" class="grid" ?hidden=${!this.showGrid}>${gridLines}</g>
              <g part="axis" class="axis">
                <line
                  class="axis-line"
                  x1=${layout.box.x}
                  y1=${layout.box.y + layout.box.height}
                  x2=${layout.box.x + layout.box.width}
                  y2=${layout.box.y + layout.box.height}
                ></line>
                <line
                  class="axis-line"
                  x1=${layout.box.x}
                  y1=${layout.box.y}
                  x2=${layout.box.x}
                  y2=${layout.box.y + layout.box.height}
                ></line>
                ${layout.xTicks.map(
                  (tick) => html`
                    <text
                      class="tick"
                      x=${layout.xMap(tick)}
                      y=${layout.box.y + layout.box.height + 16}
                      text-anchor="middle"
                    >
                      ${xTickText(tick)}
                    </text>
                  `,
                )}
                ${layout.yTicks.map(
                  (tick) => html`
                    <text
                      class="tick"
                      x=${layout.box.x - 8}
                      y=${layout.yMap(tick) + 4}
                      text-anchor="end"
                    >
                      ${yTickText(tick)}
                    </text>
                  `,
                )}
              </g>
              <text
                part="x-axis-label"
                class="axis-label"
                x=${layout.box.x + layout.box.width / 2}
                y=${height - 6}
                text-anchor="middle"
                ?hidden=${this.xLabel.length === 0}
              >
                ${this.xLabel}
              </text>
              <text
                part="y-axis-label"
                class="axis-label"
                x=${14}
                y=${layout.box.y + layout.box.height / 2}
                text-anchor="middle"
                transform="rotate(-90 14 ${layout.box.y + layout.box.height / 2})"
                ?hidden=${this.yLabel.length === 0}
              >
                ${this.yLabel}
              </text>
              <g part="points" class="points-layer" ?hidden=${layout.tier !== "circles"}>
                ${marks}
              </g>
              <g part="paths" class="paths-layer" ?hidden=${layout.tier !== "path"}>${paths}</g>
              <g part="bins" class="bins-layer" ?hidden=${layout.tier !== "bins"}>${bins}</g>
              <circle
                part="focus-ring"
                class="focus-ring"
                cx=${pointer.x}
                cy=${pointer.y}
                r=${(active?.radius ?? this.pointRadius) + 3}
                ?hidden=${!active || bodyHidden}
              ></circle>
            </g>
          </svg>
          <div
            part="tooltip"
            class="tooltip scatter-tooltip"
            ?hidden=${!tooltipVisible}
            aria-hidden="true"
          ></div>
          <p part="empty" class="empty" ?hidden=${hasData || this.loading || hasError}>
            ${this.emptyText}
          </p>
          <p part="loading" class="loading" ?hidden=${!this.loading || hasError}>Loading</p>
          <p part="error" class="error" ?hidden=${!hasError}>${this.error}</p>
        </div>
        <div part="legend" class="legend" ?hidden=${bodyHidden || layout.groups.length === 0}>
          ${layout.groups.map((group) => {
            const pressed = !this.hiddenGroups.has(group.name);
            const count = layout.visible.filter((point) => point.group === group.name).length;
            return html`
              <button
                part="legend-item"
                class="legend-item"
                type="button"
                aria-pressed=${String(pressed)}
                data-group=${group.name}
                style=${styleMap(group.color ? { "--anga-chart-color": group.color } : {})}
                @click=${() => this.toggleGroup(group.name)}
              >
                <span
                  part="legend-swatch"
                  class="legend-swatch"
                  data-tone=${group.tone}
                  aria-hidden="true"
                ></span>
                <span class="legend-label">${group.name}</span>
                <span class="legend-value">${count}</span>
              </button>
            `;
          })}
        </div>
        <p part="instructions" class="visually-hidden" id=${this.helpId}>
          ${chartInstructions(rtl)}
        </p>
        <p
          part="status"
          class="visually-hidden"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        ></p>
        <table part="table" class="visually-hidden">
          <caption>
            ${tableCaption}
          </caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Group</th>
              <th scope="col">${this.xLabel || "X"}</th>
              <th scope="col">${this.yLabel || "Y"}</th>
              <th scope="col">Size</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows.map(
              (point) => html`
                <tr>
                  <th scope="row">${point.label}</th>
                  <td>${point.group}</td>
                  <td>${numberText(point.x)}</td>
                  <td>${numberText(point.y)}</td>
                  <td>${point.size > 0 ? numberText(point.size) : ""}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private layout(): ScatterLayout {
    const height = effectiveHeight(this.height);
    const points = normalizeScatterPoints(this.points, this.pointRadius, this.maxRadius);
    const groups = scatterGroups(points, this.groups);
    const visible = points.filter((point) => !this.hiddenGroups.has(point.group));
    const box = plotBox(VIEW_WIDTH, height, INSETS);
    const xDomain = resolveDomain(
      points.map((point) => point.x),
      this.xMin,
      this.xMax,
      { pad: 0.05 },
    );
    const yDomain = resolveDomain(
      points.map((point) => point.y),
      this.yMin,
      this.yMax,
      { pad: 0.05 },
    );
    const xScale = linearScale(xDomain, [box.x, box.x + box.width]);
    const yScale = linearScale(yDomain, [box.y + box.height, box.y]);
    const xTicks = niceTicks(xDomain[0], xDomain[1], 6);
    const yTicks = niceTicks(yDomain[0], yDomain[1], tickCountForHeight(box.height));

    return {
      points,
      groups,
      visible,
      box,
      xMap: (value) => xScale.map(value),
      yMap: (value) => yScale.map(value),
      xTicks,
      yTicks,
      xDecimals: tickDecimals(xTicks),
      yDecimals: tickDecimals(yTicks),
      tier: scatterTier(visible.length, this.maxPoints),
      height,
    };
  }

  private toggleGroup(name: string): void {
    const hidden = !this.hiddenGroups.has(name);
    if (hidden) {
      this.hiddenGroups.add(name);
    } else {
      this.hiddenGroups.delete(name);
    }
    const active = this.layout().visible.find((point) => point.index === this.activeIndex);
    if (!active) this.activeIndex = -1;
    this.emit("group-toggle", { name, hidden });
    this.requestUpdate();
  }

  private moveTo(index: number): void {
    this.activeIndex = index;
    this.activeSource = "keyboard";
    this.updateOverlay(true);
  }

  private selectActive(): void {
    const layout = this.layout();
    const visible = layout.visible;
    if (visible.length === 0) return;
    const point = visible.find((item) => item.index === this.activeIndex) ?? visible[0];
    this.activeIndex = point.index;
    this.activeSource = "keyboard";
    this.updateOverlay(true);
    this.emit("point-select", {
      id: point.id,
      index: point.index,
      group: point.group,
      x: point.x,
      y: point.y,
      size: point.size,
    } satisfies ScatterPointSelection);
  }

  private handleFocus = (): void => {
    if (!this.interactive) return;
    if (this.activeIndex >= 0) {
      this.updateOverlay(false);
      return;
    }
    const visible = this.layout().visible;
    if (visible.length > 0) this.moveTo(visible[0].index);
  };

  private handleBlur = (): void => {
    if (this.activeIndex < 0) return;
    this.activeIndex = -1;
    this.activeSource = "keyboard";
    this.updateOverlay(true);
  };

  private handleKeydown = (event: KeyboardEvent): void => {
    if (!this.interactive) return;
    const layout = this.layout();
    const visible = layout.visible;
    if (visible.length === 0) return;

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
      this.activeIndex = -1;
      this.activeSource = "keyboard";
      this.updateOverlay(true);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      this.selectActive();
      return;
    }

    if (event.key === "Home") {
      this.moveTo(visible[0].index);
      return;
    }

    if (event.key === "End") {
      this.moveTo(visible[visible.length - 1].index);
      return;
    }

    const current = visible.findIndex((point) => point.index === this.activeIndex);
    const direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const names = layout.groups
        .map((group) => group.name)
        .filter((name) => visible.some((point) => point.group === name));
      if (names.length > 1) {
        const currentName = current >= 0 ? visible[current].group : "";
        let position = names.indexOf(currentName);
        if (position < 0) position = direction > 0 ? -1 : names.length;
        const target = names[clamp(position + direction, 0, names.length - 1)];
        const point = visible.find((item) => item.group === target);
        if (point) this.moveTo(point.index);
        return;
      }
    }

    const next = current < 0 ? (direction > 0 ? 0 : visible.length - 1) : current + direction;
    const target = visible[clamp(next, 0, visible.length - 1)];
    this.moveTo(target.index);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.interactive) return;
    if (this.loading || this.error.length > 0) return;
    const layout = this.layout();
    if (layout.visible.length === 0) return;
    const svg = this.shadowRoot?.querySelector<SVGSVGElement>('[part="svg"]');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const value = boxToViewBox(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      { width: VIEW_WIDTH, height: layout.height },
      { width: rect.width, height: rect.height },
    );
    if (!value) return;
    if (value.x < 0 || value.x > VIEW_WIDTH || value.y < 0 || value.y > layout.height) return;

    const threshold = Math.max(12, this.maxRadius + 6);
    let best: ScatterChartPointModel | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const point of layout.visible) {
      const dx = layout.xMap(point.x) - value.x;
      const dy = layout.yMap(point.y) - value.y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = point;
      }
    }

    if (best && bestDistance <= threshold * threshold && best.index !== this.activeIndex) {
      this.activeIndex = best.index;
      this.activeSource = "pointer";
      this.updateOverlay(false);
    }
  };

  private handlePointerLeave = (): void => {
    if (this.activeSource !== "pointer" || this.activeIndex < 0) return;
    this.activeIndex = -1;
    this.updateOverlay(false);
  };

  private numberText(value: number): string {
    return formatValue(value, { maximumFractionDigits: 2 });
  }

  private announcementFor(point: ScatterChartPointModel, position: number, count: number): string {
    return pointAnnouncement(
      point.label,
      point.group || "Point",
      `${this.xLabel || "X"} ${this.numberText(point.x)}, ${this.yLabel || "Y"} ${this.numberText(point.y)}`,
      position,
      count,
    );
  }

  private tooltipContent(point: ScatterChartPointModel): DocumentFragment {
    const doc = this.ownerDocument;
    const fragment = doc.createDocumentFragment();
    const title = doc.createElement("div");
    title.className = "tooltip-title";
    title.textContent = point.label;
    fragment.append(title);

    const row = (label: string, value: string): void => {
      const element = doc.createElement("div");
      element.className = "tooltip-row";
      const name = doc.createElement("span");
      name.textContent = label;
      const text = doc.createElement("span");
      text.className = "tooltip-value";
      text.textContent = value;
      element.append(name, text);
      fragment.append(element);
    };

    if (point.group.length > 0) row("Group", point.group);
    row(this.xLabel || "X", this.numberText(point.x));
    row(this.yLabel || "Y", this.numberText(point.y));
    if (point.size > 0) row("Size", this.numberText(point.size));
    return fragment;
  }

  private restoreStatus(): void {
    const status = this.renderRoot.querySelector<HTMLElement>('[part="status"]');
    if (!status || status.textContent || !this.interactive) return;
    if (this.activeSource !== "keyboard") return;
    const layout = this.layout();
    const active = layout.visible.find((point) => point.index === this.activeIndex);
    if (!active) return;
    status.textContent = this.announcementFor(
      active,
      layout.visible.indexOf(active),
      layout.visible.length,
    );
  }

  private updateOverlay(announce: boolean): void {
    const root = this.renderRoot;
    const focus = root.querySelector<SVGCircleElement>('[part="focus-ring"]');
    const tooltip = root.querySelector<HTMLElement>('[part="tooltip"]');
    const status = root.querySelector<HTMLElement>('[part="status"]');
    if (!focus || !tooltip) return;

    const layout = this.layout();
    const visible = layout.visible;
    const active =
      this.interactive && this.activeIndex >= 0
        ? (visible.find((point) => point.index === this.activeIndex) ?? null)
        : null;

    if (!active || this.loading || this.error.length > 0 || visible.length === 0) {
      focus.setAttribute("hidden", "");
      tooltip.hidden = true;
      if (announce && status) status.textContent = "";
      return;
    }

    focus.removeAttribute("hidden");
    focus.setAttribute("cx", String(layout.xMap(active.x)));
    focus.setAttribute("cy", String(layout.yMap(active.y)));
    focus.setAttribute("r", String(active.radius + 3));

    if (!this.tooltip) {
      tooltip.hidden = true;
    } else {
      tooltip.replaceChildren(this.tooltipContent(active));
      tooltip.hidden = false;
      const svg = root.querySelector<SVGSVGElement>('[part="svg"]');
      const plot = root.querySelector<HTMLElement>('[part="plot"]');
      if (svg && plot) {
        this.positionTooltip(
          tooltip,
          svg,
          plot,
          { x: layout.xMap(active.x), y: layout.yMap(active.y) },
          layout.height,
        );
      }
    }

    if (status && this.activeSource === "pointer") {
      status.textContent = "";
    } else if (announce && status) {
      status.textContent = this.announcementFor(active, visible.indexOf(active), visible.length);
    }
  }

  private positionTooltip(
    tooltip: HTMLElement,
    svg: SVGSVGElement,
    plot: HTMLElement,
    point: BoxPoint,
    viewHeight: number,
  ): void {
    const svgRect = svg.getBoundingClientRect();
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
}

function groupPoints(
  points: readonly ScatterChartPointModel[],
): Map<string, ScatterChartPointModel[]> {
  const result = new Map<string, ScatterChartPointModel[]>();
  for (const point of points) {
    const list = result.get(point.group) ?? [];
    list.push(point);
    result.set(point.group, list);
  }
  return result;
}

defineElement("anga-scatter-chart", AngaScatterChart);
