import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { labelManifest } from "./manifest.ts";

/** A standalone field label. */
export class AngaLabel extends AngaElement {
  static override manifest = labelManifest;

  static override properties = {
    for: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare for: string;
  declare required: boolean;
  declare disabled: boolean;
  declare size: string;

  constructor() {
    super();
    this.for = "";
    this.required = false;
    this.disabled = false;
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
      }

      .label {
        display: inline-flex;
        align-items: baseline;
        gap: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.4;
        cursor: default;
      }

      :host([disabled]) .label {
        opacity: 0.55;
        cursor: not-allowed;
      }

      :host([size="sm"]) .label {
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      :host([size="lg"]) .label {
        font-size: 1rem;
      }

      .required {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .required[hidden] {
        display: none;
      }
    `,
  ];

  override render() {
    return html`
      <label
        part="label"
        class="label"
        for=${this.for || nothing}
        aria-disabled=${this.disabled ? "true" : nothing}
        @click=${this.onClick}
      >
        <span part="text"><slot></slot></span>
        <span part="required" class="required" ?hidden=${!this.required} aria-hidden="true">*</span>
      </label>
    `;
  }

  private onClick = (event: MouseEvent): void => {
    if (this.disabled) {
      event.preventDefault();
      return;
    }
    if (!this.for) return;
    const target = this.ownerDocument.getElementById(this.for);
    target?.focus();
  };
}

defineElement("anga-label", AngaLabel);
