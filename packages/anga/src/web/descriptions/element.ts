import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { descriptionsManifest } from "./manifest.ts";

export interface DescriptionItem {
  label: string;
  value: string;
  span?: number;
}

/** A description list in a grid. */
export class AngaDescriptions extends AngaElement {
  static override manifest = descriptionsManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    columns: { type: Number },
    bordered: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String },
  };

  declare items: DescriptionItem[];
  declare columns: number;
  declare bordered: boolean;
  declare size: string;
  declare label: string;

  constructor() {
    super();
    this.items = [];
    this.columns = 2;
    this.bordered = false;
    this.size = "md";
    this.label = "Details";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: grid;
        grid-template-columns: repeat(var(--anga-descriptions-columns, 2), minmax(0, 1fr));
        gap: var(--anga-space-2, 0.5rem);
        margin: 0;
      }

      .item {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        min-inline-size: 0;
      }

      :host([bordered]) .item {
        padding: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0);
      }

      .term {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 500;
        line-height: 1.4;
      }

      .description {
        margin: 0;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      :host([size="sm"]) .item {
        gap: 0;
      }

      :host([size="sm"]) .term {
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      :host([size="sm"]) .description {
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([size="lg"]) .term {
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([size="lg"]) .description {
        font-size: var(--anga-font-size-lg, 1.125rem);
      }
    `,
  ];

  private get columnCount(): number {
    const value = Math.floor(Number(this.columns));
    return Number.isFinite(value) && value > 0 ? value : 1;
  }

  private spanFor(span: number | undefined): number {
    if (!span || !Number.isFinite(span)) return 1;
    return Math.min(Math.max(Math.floor(span), 1), this.columnCount);
  }

  override render() {
    return html`
      <dl
        part="root"
        class="root"
        aria-label=${this.label || nothing}
        style=${`--anga-descriptions-columns: ${this.columnCount}`}
      >
        ${this.items.map((item) => {
          const span = this.spanFor(item.span);
          return html`
            <div part="item" class="item" style=${span > 1 ? `grid-column: span ${span}` : nothing}>
              <dt part="term" class="term">${item.label}</dt>
              <dd part="description" class="description">${item.value}</dd>
            </div>
          `;
        })}
      </dl>
    `;
  }
}

defineElement("anga-descriptions", AngaDescriptions);
