import { css, html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { proseManifest } from "./manifest.ts";

/**
 * A typographic container.
 *
 * It sets the base rhythm and styles slotted block elements. The author keeps
 * control of the markup, so headings and lists stay semantic.
 */
export class AngaProse extends AngaElement {
  static override manifest = proseManifest;

  static override properties = {
    size: { type: String, reflect: true },
    measure: { type: String },
    variant: { type: String, reflect: true },
  };

  declare size: string;
  declare measure: string;
  declare variant: string;

  constructor() {
    super();
    this.size = "md";
    this.measure = "";
    this.variant = "body";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        max-inline-size: var(--anga-prose-measure, 65ch);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-family: var(--anga-font-family, inherit);
        font-size: var(--anga-font-size-md, 0.875rem);
        line-height: 1.65;
      }

      :host([size="sm"]) .root {
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([size="lg"]) .root {
        font-size: var(--anga-font-size-lg, 1.125rem);
      }

      :host([variant="article"]) .root {
        line-height: 1.75;
      }

      :host([variant="compact"]) .root {
        line-height: 1.5;
      }

      .root ::slotted(*:first-child) {
        margin-block-start: 0;
      }

      .root ::slotted(*:last-child) {
        margin-block-end: 0;
      }

      .root ::slotted(h1),
      .root ::slotted(h2),
      .root ::slotted(h3),
      .root ::slotted(h4),
      .root ::slotted(h5),
      .root ::slotted(h6) {
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-family: var(--anga-font-heading, inherit);
        font-weight: 600;
        line-height: 1.25;
      }

      .root ::slotted(h1) {
        margin-block: var(--anga-space-6, 1.5rem) var(--anga-space-3, 0.75rem);
        font-size: var(--anga-font-size-lg, 1.125rem);
        font-weight: 700;
      }

      .root ::slotted(h2) {
        margin-block: var(--anga-space-5, 1.25rem) var(--anga-space-2, 0.5rem);
        font-size: var(--anga-font-size-lg, 1.125rem);
      }

      .root ::slotted(h3) {
        margin-block: var(--anga-space-4, 1rem) var(--anga-space-2, 0.5rem);
        font-size: var(--anga-font-size-md, 0.875rem);
      }

      .root ::slotted(h4),
      .root ::slotted(h5),
      .root ::slotted(h6) {
        margin-block: var(--anga-space-3, 0.75rem) var(--anga-space-1, 0.25rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .root ::slotted(p) {
        margin-block: 0 var(--anga-space-3, 0.75rem);
      }

      .root ::slotted(ul),
      .root ::slotted(ol) {
        margin-block: 0 var(--anga-space-3, 0.75rem);
        padding-inline-start: var(--anga-space-5, 1.25rem);
      }

      .root ::slotted(li) {
        margin-block: var(--anga-space-1, 0.25rem);
      }

      .root ::slotted(a) {
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        text-decoration: underline;
        text-underline-offset: 0.15em;
      }

      .root ::slotted(blockquote) {
        margin-block: 0 var(--anga-space-4, 1rem);
        padding-inline-start: var(--anga-space-4, 1rem);
        border-inline-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      .root ::slotted(code),
      .root ::slotted(kbd),
      .root ::slotted(samp) {
        padding-block: 0.1em;
        padding-inline: var(--anga-space-1, 0.25rem);
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        font-family: var(--anga-font-mono, ui-monospace, monospace);
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .root ::slotted(pre) {
        margin-block: 0 var(--anga-space-4, 1rem);
        padding: var(--anga-space-3, 0.75rem);
        overflow: auto;
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        font-family: var(--anga-font-mono, ui-monospace, monospace);
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .root ::slotted(hr) {
        margin-block: var(--anga-space-4, 1rem);
        border: 0;
        border-block-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .root ::slotted(table) {
        inline-size: 100%;
        margin-block: 0 var(--anga-space-4, 1rem);
        border-collapse: collapse;
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .root ::slotted(th),
      .root ::slotted(td) {
        padding: var(--anga-space-2, 0.5rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        text-align: start;
      }

      :host([variant="compact"]) .root ::slotted(*) {
        margin-block-start: 0;
        margin-block-end: var(--anga-space-2, 0.5rem);
      }
    `,
  ];

  override render() {
    return html`
      <div part="root" class="root" style=${styleMap({ maxInlineSize: this.measure || null })}>
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-prose", AngaProse);
