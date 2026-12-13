import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { progressManifest } from "./manifest.ts";

/**
 * A progress bar.
 *
 * Labelled, it is a `progressbar` with a value. Unlabelled, it is decorative:
 * the app already provides the text and the bar is `aria-hidden`.
 */
export class AngaProgress extends AngaElement {
  static override manifest = progressManifest;

  static override properties = {
    value: { type: Number },
    max: { type: Number },
    label: { type: String },
    valueText: { type: String, attribute: "value-text" },
    indeterminate: { type: Boolean, reflect: true },
    showValue: { type: Boolean, attribute: "show-value", reflect: true },
    tone: { type: String, reflect: true },
    size: { type: String, reflect: true },
  };

  declare value: number;
  declare max: number;
  declare label: string;
  declare valueText: string;
  declare indeterminate: boolean;
  declare showValue: boolean;
  declare tone: "accent" | "success" | "warning" | "danger";
  declare size: "sm" | "md" | "lg";

  constructor() {
    super();
    this.value = 0;
    this.max = 100;
    this.label = "";
    this.valueText = "";
    this.indeterminate = false;
    this.showValue = false;
    this.tone = "accent";
    this.size = "md";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-progress-height: 0.5rem;

        display: block;
      }

      :host([size="sm"]) {
        --anga-progress-height: 0.375rem;
      }

      :host([size="lg"]) {
        --anga-progress-height: 0.75rem;
      }

      .root {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
      }

      .track {
        position: relative;
        flex: 1;
        min-inline-size: 0;
        overflow: hidden;
        block-size: var(--anga-progress-height, 0.5rem);
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-progress-track, color-mix(in oklab, currentColor 14%, transparent));
      }

      .fill {
        display: block;
        block-size: 100%;
        inline-size: 0;
        border-radius: inherit;
        background: var(--anga-progress-color, var(--anga-color-accent, currentColor));
        transition: inline-size var(--anga-duration-slow, 220ms) var(--anga-ease-standard, ease);
      }

      :host([tone="success"]) .fill {
        background: var(--anga-progress-color, var(--anga-color-gain, currentColor));
      }

      :host([tone="warning"]) .fill {
        background: var(--anga-progress-color, var(--anga-color-pending, currentColor));
      }

      :host([tone="danger"]) .fill {
        background: var(--anga-progress-color, var(--anga-color-danger, currentColor));
      }

      :host([indeterminate]) .fill {
        inline-size: 40%;
        animation: anga-progress-slide var(--anga-progress-duration, 1.2s) ease-in-out infinite;
      }

      @keyframes anga-progress-slide {
        from {
          transform: translateX(-100%);
        }

        to {
          transform: translateX(250%);
        }
      }

      .value {
        flex: none;
        min-inline-size: 3ch;
        color: var(--anga-color-fg-muted, currentColor);
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        line-height: 1;
        text-align: end;
      }

      @media (prefers-reduced-motion: reduce) {
        :host([indeterminate]) .fill {
          inline-size: 100%;
          animation: none;
          opacity: 0.5;
        }
      }
    `,
  ];

  private get effectiveMax(): number {
    return this.max > 0 ? this.max : 100;
  }

  private get clampedValue(): number {
    return Math.min(Math.max(this.value, 0), this.effectiveMax);
  }

  private get percent(): number {
    return Math.round((this.clampedValue / this.effectiveMax) * 100);
  }

  override render() {
    const labelled = Boolean(this.label);
    const indeterminate = this.indeterminate;
    const percent = this.percent;

    return html`
      <div class="root">
        <div
          class="track"
          part="track"
          role=${labelled ? "progressbar" : nothing}
          aria-label=${labelled ? this.label : nothing}
          aria-hidden=${labelled ? nothing : "true"}
          aria-valuemin=${labelled && !indeterminate ? "0" : nothing}
          aria-valuemax=${labelled && !indeterminate ? String(this.effectiveMax) : nothing}
          aria-valuenow=${labelled && !indeterminate ? String(this.clampedValue) : nothing}
          aria-valuetext=${labelled && this.valueText ? this.valueText : nothing}
        >
          <span
            class="fill"
            part="fill"
            style=${indeterminate ? nothing : `inline-size: ${percent}%`}
          ></span>
        </div>
        ${
          this.showValue
            ? html`<span class="value" part="value" aria-hidden="true"
                >${indeterminate ? "…" : `${percent}%`}</span
              >`
            : nothing
        }
      </div>
    `;
  }
}

defineElement("anga-progress", AngaProgress);
