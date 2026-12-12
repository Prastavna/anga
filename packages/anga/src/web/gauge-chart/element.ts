import { css, html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { chartStyles, pointAt } from "../chart/core/index.ts";
import { buildGaugeModel, type GaugeZone } from "./model.ts";
import { gaugeChartManifest } from "./manifest.ts";

/**
 * A single KPI on a radial arc.
 *
 * The arc, the zones, the ticks and the target are one native SVG. The value
 * and its caption are SVG text in the same view box, so a server render and a
 * client render agree without a measurement pass.
 *
 * In a right-to-left subtree the marks mirror around the vertical axis. The
 * glyphs stay upright because the text sits outside the mirrored group.
 */
export class AngaGaugeChart extends AngaElement {
  static override manifest = gaugeChartManifest;

  static override properties = {
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    startAngle: { type: Number, attribute: "start-angle" },
    endAngle: { type: Number, attribute: "end-angle" },
    label: { type: String },
    valueLabel: { type: String, attribute: "value-label" },
    format: { type: String, reflect: true },
    currency: { type: String },
    locale: { type: String },
    zones: { type: Array, attribute: false },
    target: { type: Number },
    showTarget: { type: Boolean, attribute: "show-target", reflect: true },
    showTicks: { type: Boolean, attribute: "show-ticks", reflect: true },
    tickCount: { type: Number, attribute: "tick-count" },
    height: { type: Number },
    loading: { type: Boolean, reflect: true },
    emptyText: { type: String, attribute: "empty-text" },
  };

  declare value: number;
  declare min: number;
  declare max: number;
  declare startAngle: number;
  declare endAngle: number;
  declare label: string;
  declare valueLabel: string;
  declare format: string;
  declare currency: string;
  declare locale: string;
  declare zones: GaugeZone[];
  declare target: number | null;
  declare showTarget: boolean;
  declare showTicks: boolean;
  declare tickCount: number;
  declare height: number;
  declare loading: boolean;
  declare emptyText: string;

  private readonly summaryId = nextId("anga-gauge-summary");

  constructor() {
    super();
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.startAngle = 220;
    this.endAngle = 500;
    this.label = "Gauge";
    this.valueLabel = "";
    this.format = "number";
    this.currency = "USD";
    this.locale = "";
    this.zones = [];
    this.target = null;
    this.showTarget = true;
    this.showTicks = true;
    this.tickCount = 5;
    this.height = 220;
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

      .gauge {
        min-inline-size: 0;
      }

      .plot {
        position: relative;
        block-size: var(--anga-chart-height, 220px);
      }

      .svg {
        display: block;
        block-size: 100%;
      }

      .track {
        fill: var(--anga-chart-muted, var(--anga-color-fg-muted));
        opacity: var(--anga-gauge-track-opacity, 0.24);
      }

      .value-arc {
        fill: var(--anga-chart-series-1, var(--anga-color-accent));
      }

      .value-dot {
        fill: var(--anga-chart-series-1, var(--anga-color-accent));
        stroke: var(--anga-color-bg);
        stroke-width: 2;
      }

      .zone {
        fill: var(--anga-zone-color, var(--anga-chart-series-1, var(--anga-color-accent)));
      }

      .zone[data-tone="accent"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-1, var(--anga-color-accent)));
      }

      .zone[data-tone="series-2"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-2, var(--anga-color-gain)));
      }

      .zone[data-tone="series-3"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-3, var(--anga-color-danger)));
      }

      .zone[data-tone="series-4"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-4, var(--anga-color-pending)));
      }

      .zone[data-tone="series-5"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-5, var(--anga-color-carbon)));
      }

      .zone[data-tone="series-6"] {
        fill: var(--anga-zone-color, var(--anga-chart-series-6, var(--anga-color-fg-muted)));
      }

      .zone[data-tone="gain"] {
        fill: var(--anga-zone-color, var(--anga-chart-up, var(--anga-color-gain)));
      }

      .zone[data-tone="danger"] {
        fill: var(--anga-zone-color, var(--anga-chart-down, var(--anga-color-danger)));
      }

      .zone[data-tone="muted"] {
        fill: var(--anga-zone-color, var(--anga-color-fg-muted));
      }

      .zone[data-tone="pending"] {
        fill: var(--anga-zone-color, var(--anga-color-pending));
      }

      .zone[data-tone="carbon"] {
        fill: var(--anga-zone-color, var(--anga-color-carbon));
      }

      .tick {
        stroke: var(--anga-chart-muted, var(--anga-color-fg-muted));
        stroke-width: 1.5;
        stroke-linecap: round;
        opacity: 0.8;
      }

      .target-line {
        stroke: var(--anga-chart-level, var(--anga-color-accent));
        stroke-width: 2;
        stroke-linecap: round;
      }

      .target-dot {
        fill: var(--anga-chart-level, var(--anga-color-accent));
        stroke: var(--anga-color-bg);
        stroke-width: 1.5;
      }

      .value-text {
        fill: var(--anga-color-fg);
        font-size: var(--anga-gauge-value-font-size, 1.75rem);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .caption {
        fill: var(--anga-color-fg-muted);
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .caption-detail {
        fill: var(--anga-color-fg-muted);
        font-size: var(--anga-font-size-xs, 0.75rem);
        opacity: 0.8;
      }

      .summary {
        margin: 0;
        color: var(--anga-chart-axis, var(--anga-color-fg-muted));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.35;
      }

      .plot > .empty,
      .plot > .loading {
        position: absolute;
        inset: 0;
      }

      @media (forced-colors: active) {
        .track,
        .zone,
        .value-arc,
        .value-dot,
        .target-dot {
          fill: CanvasText;
        }

        .tick,
        .target-line {
          stroke: CanvasText;
        }
      }
    `,
  ];

  override render() {
    const model = buildGaugeModel({
      value: this.value,
      min: this.min,
      max: this.max,
      startAngle: this.startAngle,
      endAngle: this.endAngle,
      label: this.label,
      valueLabel: this.valueLabel,
      format: this.format,
      currency: this.currency,
      locale: this.locale,
      zones: this.zones,
      target: this.target,
      showTarget: this.showTarget,
      showTicks: this.showTicks,
      tickCount: this.tickCount,
      height: this.height,
      emptyText: this.emptyText,
    });
    const rtl = getDirection(this) === "rtl";
    const state = this.loading ? "loading" : model.empty ? "empty" : "ready";
    const showBody = state === "ready";
    const geometry = model.geometry;
    const emptyText = this.emptyText || "No data";
    const ariaValueText = model.empty ? emptyText : model.summary;
    const mirror = rtl ? `translate(${geometry.size} 0) scale(-1 1)` : nothing;
    const targetPoint =
      model.targetAngle === null
        ? null
        : (() => {
            const radians = (model.targetAngle * Math.PI) / 180;
            return {
              inner: pointAt(
                geometry.center.x,
                geometry.center.y,
                geometry.radius - geometry.thickness / 2 - 4,
                radians,
              ),
              outer: pointAt(
                geometry.center.x,
                geometry.center.y,
                geometry.radius + geometry.thickness / 2 + 4,
                radians,
              ),
            };
          })();
    const valueDotRadius = Math.max(2, geometry.thickness * 0.24);

    return html`
      <div
        part="root"
        class="chart gauge"
        dir=${rtl ? "rtl" : "ltr"}
        data-state=${state}
        role="meter"
        aria-label=${this.label.trim() || "Gauge"}
        aria-valuenow=${model.empty ? model.domain.min : model.value}
        aria-valuemin=${model.domain.min}
        aria-valuemax=${model.domain.max}
        aria-valuetext=${ariaValueText}
        aria-describedby=${this.summaryId}
        aria-busy=${this.loading ? "true" : nothing}
      >
        <div
          part="plot"
          class="plot"
          style=${styleMap({ "--anga-chart-height": `${geometry.size}px` })}
        >
          <svg
            part="svg"
            class="svg"
            viewBox="0 0 ${geometry.size} ${geometry.size}"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            focusable="false"
          >
            <g part="arc" class="arcs" transform=${mirror} ?hidden=${!showBody}>
              <path part="track" class="track" d=${geometry.trackPath}></path>
              ${model.zones.map(
                (zone) => svg`
                  <path
                    part="zone"
                    class="zone"
                    data-tone=${zone.tone ?? "series-1"}
                    d=${zone.path}
                    style=${styleMap(zone.color ? { "--anga-zone-color": zone.color } : {})}
                  ></path>
                `,
              )}
              ${model.ticks.map(
                (tick) => svg`
                  <line
                    part="tick"
                    class="tick"
                    x1=${tick.x1}
                    y1=${tick.y1}
                    x2=${tick.x2}
                    y2=${tick.y2}
                  ></line>
                `,
              )}
              <path part="value-arc" class="value-arc" d=${geometry.arcPath}></path>
              <circle
                class="value-dot"
                cx=${geometry.valuePoint.x}
                cy=${geometry.valuePoint.y}
                r=${valueDotRadius}
              ></circle>
              ${
                targetPoint === null
                  ? nothing
                  : svg`
                    <g part="target" class="target">
                      <line
                        class="target-line"
                        x1=${targetPoint.inner.x}
                        y1=${targetPoint.inner.y}
                        x2=${targetPoint.outer.x}
                        y2=${targetPoint.outer.y}
                      ></line>
                      <circle
                        class="target-dot"
                        cx=${targetPoint.outer.x}
                        cy=${targetPoint.outer.y}
                        r="3"
                      ></circle>
                    </g>
                  `
              }
            </g>
            <g class="labels" ?hidden=${!showBody}>
              <text
                part="value-text"
                class="value-text"
                x=${geometry.center.x}
                y=${geometry.center.y - 2}
                text-anchor="middle"
                dominant-baseline="middle"
              >
                ${model.valueText}
              </text>
              <text
                part="caption"
                class="caption"
                x=${geometry.center.x}
                y=${geometry.center.y + 30}
                text-anchor="middle"
                dominant-baseline="middle"
              >
                ${model.caption}
              </text>
              ${
                model.detail.length === 0
                  ? nothing
                  : svg`
                    <text
                      class="caption-detail"
                      x=${geometry.center.x}
                      y=${geometry.center.y + 46}
                      text-anchor="middle"
                      dominant-baseline="middle"
                    >
                      ${model.detail}
                    </text>
                  `
              }
            </g>
          </svg>
          <p part="empty" class="empty" ?hidden=${state !== "empty"}>${emptyText}</p>
          <p part="loading" class="loading" role="status" ?hidden=${state !== "loading"}>Loading</p>
        </div>
        <p part="summary" class="summary">${model.summary}</p>
        <p id=${this.summaryId} class="visually-hidden">${model.description}</p>
      </div>
    `;
  }
}

defineElement("anga-gauge-chart", AngaGaugeChart);
