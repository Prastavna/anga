import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import {
  arcPath,
  chartStyles,
  clamp,
  formatValue,
  limitSlices,
  pointAt,
  sliceAngles,
  type ChartFormat,
  type ChartTone,
  type PieSlice,
} from "../chart/core/index.ts";
import { pieChartManifest } from "./manifest.ts";

/** View width used for the fixed server-rendered geometry. */
const VIEW_WIDTH = 320;
/** Minimum share an outside label needs before it is drawn. */
export const PIE_LABEL_MIN_SHARE = 0.04;
const SERIES_TONES: ChartTone[] = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

/** Public input slice shape, re-exported so consumers need one import. */
export type PieChartSlice = PieSlice;

interface PieDatum {
  id: string;
  label: string;
  value: number;
  color: string;
  tone: ChartTone;
}

export interface PieChartSliceModel extends PieDatum {
  share: number;
  start: number;
  end: number;
  mid: number;
}

export interface PieChartModel {
  slices: PieChartSliceModel[];
  /** Sum of the positive slices that make up the ring. */
  total: number;
}

export interface PieModelOptions {
  startAngle?: number;
  padAngle?: number;
  maxSlices?: number;
  otherLabel?: string;
}

export interface PieSliceToggleDetail {
  id: string;
  label: string;
  hidden: boolean;
}

export interface PieGeometry {
  width: number;
  height: number;
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
}

function finite(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function toneFor(index: number): ChartTone {
  return SERIES_TONES[index % SERIES_TONES.length] ?? "series-1";
}

/**
 * Turn raw slices into the model the element draws.
 *
 * Positive slices keep their order after a `maxSlices` tail merge. Zero and
 * negative slices never consume an arc, but they remain in the model so the
 * legend and the hidden table can still describe them.
 */
export function buildPieModel(
  data: readonly PieSlice[] | undefined,
  options: PieModelOptions = {},
): PieChartModel {
  const source = Array.isArray(data) ? data : [];
  const entries: PieDatum[] = source.map((item, index) => ({
    id: item.id && item.id.length > 0 ? item.id : `slice-${index}`,
    label: String(item.label ?? "").trim() || `Slice ${index + 1}`,
    value: finite(item.value),
    color: item.color ?? "",
    tone: item.tone ?? toneFor(index),
  }));

  const positive = entries.filter((entry) => entry.value > 0);
  const rest = entries.filter((entry) => entry.value <= 0);
  const maxSlices = Math.floor(finite(options.maxSlices));
  const otherLabel = (options.otherLabel ?? "").trim() || message("other");
  const limited = limitSlices(positive, maxSlices, (value) => ({
    id: "other",
    label: otherLabel,
    value,
    color: "",
    tone: "muted" as ChartTone,
  }));
  const combined = [...limited, ...rest];
  const total = limited.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const angles = sliceAngles(
    combined.map((item) => item.value),
    finite(options.startAngle),
    Math.max(0, finite(options.padAngle)),
  );

  return {
    total,
    slices: combined.map((item, index) => {
      const angle = angles[index];
      const share = item.value > 0 && total > 0 ? item.value / total : 0;
      return {
        ...item,
        share,
        start: angle?.start ?? 0,
        end: angle?.end ?? 0,
        mid: angle?.mid ?? 0,
      };
    }),
  };
}

/** Fixed polar geometry. The inner radius is a fraction of the outer radius. */
export function pieGeometry(height: number, innerRadius: number): PieGeometry {
  const safeHeight = Math.max(120, Math.round(finite(height, 240)));
  const outerRadius = Math.max(8, Math.min(VIEW_WIDTH, safeHeight) / 2 - 44);
  const innerFraction = clamp(finite(innerRadius), 0, 0.95);
  return {
    width: VIEW_WIDTH,
    height: safeHeight,
    cx: VIEW_WIDTH / 2,
    cy: safeHeight / 2,
    outerRadius,
    innerRadius: outerRadius * innerFraction,
  };
}

function valueOptions(
  format: string,
  locale: string,
): {
  format: ChartFormat;
  locale: string;
  maximumFractionDigits: number;
} {
  const kind: ChartFormat =
    format === "percent" || format === "compact" || format === "currency" ? format : "number";
  return { format: kind, locale, maximumFractionDigits: 2 };
}

/**
 * A pie or donut chart with a toggleable legend and a hidden data table.
 *
 * Geometry is fully server rendered. The only motion is a short opacity and
 * scale transition, which the shared reduced-motion rule disables.
 */
export class AngaPieChart extends AngaElement {
  static override manifest = pieChartManifest;

  static override properties = {
    data: { type: Array, attribute: false },
    innerRadius: { type: Number, attribute: "inner-radius" },
    padAngle: { type: Number, attribute: "pad-angle" },
    startAngle: { type: Number, attribute: "start-angle" },
    maxSlices: { type: Number, attribute: "max-slices" },
    otherLabel: { type: String, attribute: "other-label" },
    centerLabel: { type: String, attribute: "center-label" },
    showLabels: { type: Boolean, attribute: "show-labels", reflect: true },
    legend: { type: Boolean, reflect: true },
    height: { type: Number },
    locale: { type: String },
    format: { type: String, reflect: true },
    label: { type: String },
    loading: { type: Boolean, reflect: true },
    error: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare data: PieSlice[];
  declare innerRadius: number;
  declare padAngle: number;
  declare startAngle: number;
  declare maxSlices: number;
  declare otherLabel: string;
  declare centerLabel: string;
  declare showLabels: boolean;
  declare legend: boolean;
  declare height: number;
  declare locale: string;
  declare format: string;
  declare label: string;
  declare loading: boolean;
  declare error: string;
  declare emptyText: string;

  private hiddenSlices = new Set<string>();

  constructor() {
    super();
    this.data = [];
    this.innerRadius = 0;
    this.padAngle = 0;
    this.startAngle = 0;
    this.maxSlices = 0;
    this.otherLabel = message("other");
    this.centerLabel = "";
    this.showLabels = true;
    this.legend = true;
    this.height = 240;
    this.locale = "";
    this.format = "number";
    this.label = "Pie chart";
    this.loading = false;
    this.error = "";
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
        block-size: var(--anga-chart-height, 240px);
      }

      .svg {
        block-size: 100%;
      }

      .slice {
        stroke: var(--anga-chart-slice-stroke, var(--anga-color-bg));
        stroke-width: 1;
        transition: opacity var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      .slice:hover {
        opacity: 0.86;
      }

      .slice:focus-visible {
        outline: none;
        stroke: var(--anga-chart-focus, var(--anga-focus-ring-color, currentColor));
        stroke-width: var(--anga-focus-ring-width, 2px);
      }

      .slice {
        --anga-slice-color: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .slice[data-tone="series-2"] {
        --anga-slice-color: var(--anga-chart-series-2, var(--anga-color-gain));
      }

      .slice[data-tone="series-3"] {
        --anga-slice-color: var(--anga-chart-series-3, var(--anga-color-danger));
      }

      .slice[data-tone="series-4"] {
        --anga-slice-color: var(--anga-chart-series-4, var(--anga-color-pending));
      }

      .slice[data-tone="series-5"] {
        --anga-slice-color: var(--anga-chart-series-5, var(--anga-color-carbon));
      }

      .slice[data-tone="series-6"] {
        --anga-slice-color: var(--anga-chart-series-6, var(--anga-color-fg-muted));
      }

      .slice[data-tone="gain"] {
        --anga-slice-color: var(--anga-color-gain);
      }

      .slice[data-tone="danger"] {
        --anga-slice-color: var(--anga-color-danger);
      }

      .slice[data-tone="muted"] {
        --anga-slice-color: var(--anga-color-fg-muted);
      }

      .slice[data-tone="pending"] {
        --anga-slice-color: var(--anga-color-pending);
      }

      .slice[data-tone="carbon"] {
        --anga-slice-color: var(--anga-color-carbon);
      }

      .slice[data-tone="accent"] {
        --anga-slice-color: var(--anga-color-accent);
      }

      .slice {
        fill: var(--anga-chart-color, var(--anga-slice-color));
      }

      .label {
        fill: var(--anga-chart-label, var(--anga-color-fg));
        font-size: var(--anga-font-size-xs, 0.75rem);
        pointer-events: none;
      }

      .label-value {
        fill: var(--anga-color-fg-muted);
        font-variant-numeric: tabular-nums;
      }

      .center-value {
        fill: var(--anga-chart-center, var(--anga-color-fg));
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .center-label {
        fill: var(--anga-color-fg-muted);
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .legend {
        padding-block-start: var(--anga-space-1, 0.25rem);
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

      .legend-item:disabled {
        opacity: 0.6;
        cursor: default;
        text-decoration: none;
      }

      .plot .loading,
      .plot .error {
        position: absolute;
        inset: 0;
      }

      @keyframes pie-in {
        from {
          opacity: 0;
          transform: scale(0.98);
        }

        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .slices {
        animation: pie-in var(--anga-duration-slow, 220ms) var(--anga-ease-out, ease-out) both;
        transform-box: fill-box;
        transform-origin: center;
      }

      @media (prefers-reduced-motion: reduce) {
        .slices {
          animation: none;
        }

        .slice {
          transition: none;
        }
      }
    `,
  ];

  override render() {
    const model = buildPieModel(this.data, {
      startAngle: this.startAngle,
      padAngle: this.padAngle,
      maxSlices: this.maxSlices,
      otherLabel: this.otherLabel,
    });
    const geometry = pieGeometry(this.height, this.innerRadius);
    const hasData = model.slices.length > 0;
    const hasError = this.error.length > 0;
    const bodyHidden = this.loading || hasError || !hasData;
    const isDonut = geometry.innerRadius > 0.5;
    const options = valueOptions(this.format, this.locale);
    const total = model.slices
      .filter((slice) => this.isVisible(slice.id))
      .reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
    const centerCaption = this.centerLabel.trim() || "Total";

    const valueText = (value: number): string => formatValue(value, options);
    const shareText = (share: number): string =>
      formatValue(share, {
        locale: this.locale,
        format: "percent",
        maximumFractionDigits: 1,
      });

    const slices = model.slices.map((slice) => {
      const hidden = !this.isVisible(slice.id) || slice.value <= 0;
      return svg`
        <path
          part="slice"
          class="slice"
          data-tone=${slice.tone}
          data-slice-id=${slice.id}
          d=${arcPath(
            geometry.cx,
            geometry.cy,
            geometry.outerRadius,
            geometry.innerRadius,
            slice.start,
            slice.end,
          )}
          style=${styleMap(slice.color ? { "--anga-chart-color": slice.color } : {})}
          aria-hidden="true"
          ?hidden=${hidden}
        ></path>
      `;
    });

    const labels = model.slices.map((slice) => {
      const visible = this.isVisible(slice.id) && slice.value > 0;
      const show = this.showLabels && visible && slice.share >= PIE_LABEL_MIN_SHARE && !bodyHidden;
      const labelRadius = geometry.outerRadius + 14;
      const position = pointAt(geometry.cx, geometry.cy, labelRadius, slice.mid);
      const side = Math.sin(slice.mid);
      const anchor = side > 0.25 ? "start" : side < -0.25 ? "end" : "middle";
      return svg`
        <text
          part="label"
          class="label"
          x=${position.x}
          y=${position.y}
          text-anchor=${anchor}
          dominant-baseline="middle"
          aria-hidden="true"
          ?hidden=${!show}
        >
          <tspan>${slice.label}</tspan>
          <tspan class="label-value" dx="4">${shareText(slice.share)}</tspan>
        </text>
      `;
    });

    const legendItems = model.slices.map((slice) => {
      const togglable = slice.value > 0;
      const pressed = togglable && this.isVisible(slice.id);
      return html`
        <button
          part="legend-item"
          class="legend-item"
          type="button"
          aria-pressed=${String(pressed)}
          ?disabled=${!togglable}
          data-slice-id=${slice.id}
          style=${styleMap(slice.color ? { "--anga-chart-color": slice.color } : {})}
          @click=${() => this.toggleSlice(slice)}
        >
          <span
            part="legend-swatch"
            class="legend-swatch"
            data-tone=${slice.tone}
            aria-hidden="true"
          ></span>
          <span class="legend-label">${slice.label}</span>
          <span class="legend-value">${valueText(slice.value)}</span>
        </button>
      `;
    });

    return html`
      <div part="root" class="chart">
        <div
          part="plot"
          class="plot"
          style=${styleMap({ "--anga-chart-height": `${geometry.height}px` })}
        >
          <svg
            part="svg"
            class="svg"
            role="img"
            aria-label=${this.label}
            viewBox="0 0 ${geometry.width} ${geometry.height}"
            width="100%"
            height=${geometry.height}
          >
            <g part="slices" class="slices" ?hidden=${bodyHidden}>
              ${bodyHidden ? nothing : slices}
            </g>
            <g part="labels" class="labels" ?hidden=${bodyHidden || !this.showLabels}>
              ${bodyHidden ? nothing : labels}
            </g>
            <g part="center" class="center" ?hidden=${bodyHidden || !isDonut}>
              <text
                part="center-value"
                class="center-value"
                x=${geometry.cx}
                y=${geometry.cy - 2}
                text-anchor="middle"
                dominant-baseline="middle"
              >
                ${valueText(total)}
              </text>
              <text
                part="center-label"
                class="center-label"
                x=${geometry.cx}
                y=${geometry.cy + 18}
                text-anchor="middle"
                dominant-baseline="middle"
              >
                ${centerCaption}
              </text>
            </g>
          </svg>
          <p part="empty" class="empty" ?hidden=${hasData || this.loading || hasError}>
            ${this.emptyText}
          </p>
          <p part="loading" class="loading" ?hidden=${!this.loading || hasError}>Loading</p>
          <p part="error" class="error" ?hidden=${!hasError}>${this.error}</p>
        </div>
        <div part="legend" class="legend" ?hidden=${!this.legend || bodyHidden}>${legendItems}</div>
        <table part="table" class="visually-hidden">
          <caption>
            ${this.label}
          </caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Value</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            ${model.slices.map(
              (slice) => html`
                <tr>
                  <th scope="row">${slice.label}</th>
                  <td>${valueText(slice.value)}</td>
                  <td>${shareText(slice.share)}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private isVisible(id: string): boolean {
    return !this.hiddenSlices.has(id);
  }

  private toggleSlice(slice: PieChartSliceModel): void {
    if (slice.value <= 0) return;
    const hidden = !this.hiddenSlices.has(slice.id);
    if (hidden) {
      this.hiddenSlices.add(slice.id);
    } else {
      this.hiddenSlices.delete(slice.id);
    }
    this.emit("slice-toggle", {
      id: slice.id,
      label: slice.label,
      hidden,
    } satisfies PieSliceToggleDetail);
    this.requestUpdate();
  }
}

defineElement("anga-pie-chart", AngaPieChart);
