import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { spinnerManifest } from "./manifest.ts";

/**
 * An indeterminate ring.
 *
 * Decorative by default so it can sit inside a control that already announces
 * `aria-busy`. Pass `label` for a standalone loading state; then it becomes a
 * polite status region of its own.
 */
export class AngaSpinner extends AngaElement {
  static override manifest = spinnerManifest;

  static override properties = {
    size: { type: String, reflect: true },
    label: { type: String },
  };

  declare size: string;
  declare label: string;

  constructor() {
    super();
    this.size = "md";
    this.label = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-spinner-size: 1.5rem;

        display: inline-flex;
        vertical-align: middle;
        flex: none;
      }

      :host([size="sm"]) {
        --anga-spinner-size: 1rem;
      }

      :host([size="lg"]) {
        --anga-spinner-size: 2rem;
      }

      .spinner {
        inline-size: var(--anga-spinner-size, 1.5rem);
        block-size: var(--anga-spinner-size, 1.5rem);
        border: max(1px, calc(var(--anga-spinner-size, 1.5rem) / 10)) solid
          var(--anga-spinner-track, color-mix(in oklab, currentColor 20%, transparent));
        border-block-start-color: var(--anga-spinner-color, currentColor);
        border-radius: 50%;
        animation: anga-spin var(--anga-spinner-duration, var(--anga-duration-slower, 700ms))
          var(--anga-ease-linear, linear) infinite;
      }

      @keyframes anga-spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ];

  override render() {
    const labelled = Boolean(this.label);

    return html`<span
      class="spinner"
      part="spinner"
      role=${labelled ? "status" : nothing}
      aria-label=${labelled ? this.label : nothing}
      aria-hidden=${labelled ? nothing : "true"}
    ></span>`;
  }
}

defineElement("anga-spinner", AngaSpinner);
