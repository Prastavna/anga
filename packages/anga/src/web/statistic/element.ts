import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { statisticManifest } from "./manifest.ts";

const TREND_WORD: Record<string, string> = { up: "Up", down: "Down", flat: "Flat" };

const TREND_ARROW: Record<string, string> = { up: "↑", down: "↓", flat: "→" };

/** A KPI block. Static text, so the app keeps control of formatting. */
export class AngaStatistic extends AngaElement {
  static override manifest = statisticManifest;

  static override properties = {
    label: { type: String },
    value: { type: String },
    prefix: { type: String },
    suffix: { type: String },
    trend: { type: String, reflect: true },
    trendValue: { type: String, attribute: "trend-value" },
    description: { type: String },
    tone: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare label: string;
  declare value: string;
  declare prefix: string;
  declare suffix: string;
  declare trend: string;
  declare trendValue: string;
  declare description: string;
  declare tone: string;
  declare size: string;

  private readonly labelId: string;

  constructor() {
    super();
    this.labelId = `${nextId("anga-statistic")}-label`;
    this.label = "";
    this.value = "";
    this.prefix = "";
    this.suffix = "";
    this.trend = "";
    this.trendValue = "";
    this.description = "";
    this.tone = "default";
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
      }

      .label {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.3;
      }

      .value {
        display: flex;
        align-items: baseline;
        gap: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: 2rem;
        font-weight: 600;
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
      }

      :host([size="sm"]) .value {
        font-size: 1.5rem;
      }

      :host([size="lg"]) .value {
        font-size: 2.75rem;
      }

      .prefix,
      .suffix {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: 0.6em;
        font-weight: 500;
      }

      :host([tone="gain"]) .value {
        color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([tone="loss"]) .value {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .trend {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.3;
      }

      :host([trend="up"]) .trend {
        color: var(--anga-color-gain, oklch(0.515 0.112 156.4));
      }

      :host([trend="down"]) .trend {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private get trendWord(): string {
    return TREND_WORD[this.trend] ?? "";
  }

  override render() {
    return html`
      <div
        part="root"
        class="root"
        role="group"
        aria-labelledby=${this.label ? this.labelId : nothing}
      >
        <div part="label" class="label" id=${this.labelId} ?hidden=${!this.label}>
          ${this.label}
        </div>
        <div part="value" class="value">
          <span part="prefix" class="prefix" ?hidden=${!this.prefix}>${this.prefix}</span>
          <span class="number">${this.value}</span>
          <span part="suffix" class="suffix" ?hidden=${!this.suffix}>${this.suffix}</span>
        </div>
        <div part="trend" class="trend" ?hidden=${!this.trend}>
          <span class="visually-hidden">${this.trendWord}</span>
          <span aria-hidden="true">${TREND_ARROW[this.trend] ?? ""}</span>
          <span>${this.trendValue}</span>
        </div>
        <div part="description" class="description" ?hidden=${!this.description}>
          ${this.description}
        </div>
      </div>
    `;
  }
}

defineElement("anga-statistic", AngaStatistic);
