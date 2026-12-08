import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { chartManifest } from "./manifest.ts";

/** A small line or bar chart. A summary, not an analytics engine. */
export class AngaChart extends AngaElement {
  static override manifest = chartManifest;

  static override properties = {
    values: { type: Array, attribute: false },
    labels: { type: Array, attribute: false },
    type: { type: String, reflect: true },
    height: { type: Number },
    label: { type: String },
    min: { type: Number },
    max: { type: Number },
    tone: { type: String, reflect: true },
    showGrid: { type: Boolean, attribute: "show-grid", reflect: true },
  };

  declare values: number[];
  declare labels: string[];
  declare type: string;
  declare height: number;
  declare label: string;
  declare min: number;
  declare max: number;
  declare tone: string;
  declare showGrid: boolean;

  constructor() {
    super();
    this.values = [];
    this.labels = [];
    this.type = "line";
    this.height = 160;
    this.label = "Chart";
    this.min = 0;
    this.max = 0;
    this.tone = "accent";
    this.showGrid = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .svg {
        display: block;
        inline-size: 100%;
        overflow: visible;
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-bg, oklch(1 0 0));
      }

      .grid line {
        stroke: var(--anga-chart-grid, var(--anga-color-border, oklch(0.891 0.016 266.3)));
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .line {
        fill: none;
        stroke: var(--anga-chart-color, var(--anga-color-accent, oklch(0.289 0.062 263.9)));
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }

      .bar {
        fill: var(--anga-chart-color, var(--anga-color-accent, oklch(0.289 0.062 263.9)));
      }

      :host([tone="gain"]) .line {
        stroke: var(--anga-chart-color, var(--anga-color-gain, oklch(0.515 0.112 156.4)));
      }

      :host([tone="gain"]) .bar {
        fill: var(--anga-chart-color, var(--anga-color-gain, oklch(0.515 0.112 156.4)));
      }

      :host([tone="danger"]) .line {
        stroke: var(--anga-chart-color, var(--anga-color-danger, oklch(0.53 0.207 22.3)));
      }

      :host([tone="danger"]) .bar {
        fill: var(--anga-chart-color, var(--anga-color-danger, oklch(0.53 0.207 22.3)));
      }

      .axis {
        display: flex;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .empty {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        pointer-events: none;
      }

      .line[hidden],
      .grid[hidden],
      .bars[hidden],
      .axis[hidden],
      .empty[hidden] {
        display: none;
      }
    `,
  ];

  override render() {
    const values = this.numericValues;
    const labels = Array.isArray(this.labels) ? this.labels.map(String) : [];
    const hasValues = values.length > 0;
    const { min, max } = this.domain;
    const span = max - min || 1;

    const yFor = (value: number): number => 4 + (1 - (value - min) / span) * 88;
    const xFor = (index: number): number => {
      if (values.length <= 1) return 50;
      return (index / (values.length - 1)) * 100;
    };

    const points = values
      .map((value, index) => `${xFor(index).toFixed(2)},${yFor(value).toFixed(2)}`)
      .join(" ");

    const step = values.length > 0 ? 100 / values.length : 100;
    const barWidth = Math.max(Math.min(step * 0.64, 24), 1);
    const bars = values.map((value, index) => {
      const height = Math.max(92 - yFor(value), 0);
      return html`
        <rect
          class="bar"
          x=${index * step + (step - barWidth) / 2}
          y=${yFor(value)}
          width=${barWidth}
          height=${height}
        ></rect>
      `;
    });

    const grid = [0.25, 0.5, 0.75].map((part) => {
      const y = 4 + part * 88;
      return html`<line x1="0" y1=${y} x2="100" y2=${y}></line>`;
    });

    const firstLabel = labels[0];
    const lastLabel = labels[labels.length - 1];

    return html`
      <div part="root" class="root">
        <svg
          part="svg"
          class="svg"
          role="img"
          aria-label=${this.label}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          width="100%"
          height=${this.height}
        >
          <g part="grid" class="grid" ?hidden=${!this.showGrid}>${grid}</g>
          <polyline
            part="line"
            class="line"
            points=${points}
            ?hidden=${this.type !== "line" || !hasValues}
          ></polyline>
          <g part="bars" class="bars" ?hidden=${this.type !== "bar" || !hasValues}>
            ${this.type === "bar" ? bars : nothing}
          </g>
        </svg>
        <div part="axis" class="axis" ?hidden=${labels.length === 0}>
          <span>${firstLabel ?? nothing}</span>
          <span>${lastLabel ?? nothing}</span>
        </div>
        <p part="empty" class="empty" ?hidden=${hasValues}>No data</p>
        <table class="visually-hidden">
          <caption>
            ${this.label}
          </caption>
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            ${values.map(
              (value, index) => html`
                <tr>
                  <th scope="row">${labels[index] ?? String(index + 1)}</th>
                  <td>${value}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private get numericValues(): number[] {
    if (!Array.isArray(this.values)) return [];
    const result: number[] = [];
    for (const value of this.values) {
      const number = Number(value);
      if (Number.isFinite(number)) result.push(number);
    }
    return result;
  }

  private get domain(): { min: number; max: number } {
    const values = this.numericValues;
    if (values.length === 0) return { min: 0, max: 1 };

    let min = this.min;
    let max = this.max;

    if (min === 0 && max === 0) {
      min = Math.min(...values);
      max = Math.max(...values);
    }

    if (!Number.isFinite(min)) min = 0;
    if (!Number.isFinite(max)) max = min + 1;
    if (max <= min) max = min + 1;

    return { min, max };
  }
}

defineElement("anga-chart", AngaChart);
