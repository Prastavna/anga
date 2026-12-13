import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { stepperManifest } from "./manifest.ts";

/** One step in the sequence. */
export interface StepItem {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

function isStep(value: unknown): value is StepItem {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as StepItem).id === "string" &&
    typeof (value as StepItem).label === "string"
  );
}

/**
 * A progress stepper.
 *
 * The ordered list is the structure; each step is a native button when the
 * reader may move between steps. `linear` keeps the sequence honest: a step
 * past the first incomplete one is not reachable.
 */
export class AngaStepper extends AngaElement {
  static override manifest = stepperManifest;

  static override properties = {
    steps: { type: Array, attribute: false },
    value: { type: String },
    orientation: { type: String, reflect: true },
    linear: { type: Boolean, reflect: true },
    clickable: { type: Boolean, reflect: true },
    label: { type: String },
  };

  declare steps: StepItem[];
  declare value: string;
  declare orientation: "horizontal" | "vertical";
  declare linear: boolean;
  declare clickable: boolean;
  declare label: string;

  constructor() {
    super();
    this.steps = [];
    this.value = "";
    this.orientation = "horizontal";
    this.linear = false;
    this.clickable = true;
    this.label = "Progress";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-3, 0.75rem);
      }

      .list {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 0;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .step {
        position: relative;
        display: flex;
        flex: 1 1 0;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
      }

      .step-body,
      .step-button {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: start;
      }

      .step-button {
        border-radius: var(--anga-radius-md, 0);
        cursor: pointer;
      }

      .step-button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      .step-button:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .indicator {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-stepper-indicator-size, 1.75rem);
        block-size: var(--anga-stepper-indicator-size, 1.75rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-pill, 999px);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-variant-numeric: tabular-nums;
        font-weight: 600;
        line-height: 1;
      }

      .text {
        display: flex;
        flex-direction: column;
        min-inline-size: 0;
      }

      .label {
        overflow: hidden;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        line-height: 1.3;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .description {
        overflow: hidden;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.4;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .connector {
        flex: 1 1 auto;
        min-inline-size: var(--anga-space-2, 0.5rem);
        block-size: var(--anga-border-width, 1px);
        background: var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      .step[data-last] .connector {
        display: none;
      }

      .step[data-state="complete"] .indicator {
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .step[data-state="active"] .indicator {
        border-color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, #fff);
      }

      @media (forced-colors: active) {
        .step[data-state="active"] .indicator,
        .step[data-state="complete"] .indicator {
          background: Highlight;
          border-color: Highlight;
          color: HighlightText;
          forced-color-adjust: none;
        }

        .connector {
          background: CanvasText;
        }
      }

      .panel {
        min-inline-size: 0;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.5;
      }

      .empty {
        margin: 0;
        padding: var(--anga-space-2, 0.5rem) 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      :host([orientation="vertical"]) .root {
        flex-direction: row;
        align-items: flex-start;
        gap: var(--anga-space-5, 1.25rem);
      }

      :host([orientation="vertical"]) .list {
        flex: 0 0 auto;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
      }

      :host([orientation="vertical"]) .step {
        flex: 0 0 auto;
        flex-direction: column;
        align-items: flex-start;
      }

      :host([orientation="vertical"]) .connector {
        block-size: var(--anga-space-5, 1.25rem);
        inline-size: var(--anga-border-width, 1px);
        min-inline-size: 0;
        margin-inline-start: calc(var(--anga-stepper-indicator-size, 1.75rem) / 2);
      }
    `,
  ];

  private get items(): StepItem[] {
    return Array.isArray(this.steps) ? this.steps.filter(isStep) : [];
  }

  private get activeIndex(): number {
    const items = this.items;
    if (items.length === 0) return -1;
    const found = items.findIndex((step) => step.id === this.value);
    if (found >= 0 && !items[found]?.disabled) return found;
    const firstEnabled = items.findIndex((step) => !step.disabled);
    return firstEnabled >= 0 ? firstEnabled : 0;
  }

  /**
   * In linear mode the first incomplete step is the next enabled step after the
   * active one. Steps up to it are reachable; anything beyond it is not.
   */
  private reachable(index: number): boolean {
    if (!this.linear) return true;
    const items = this.items;
    if (items[index]?.disabled) return false;
    const active = this.activeIndex;
    if (index <= active) return true;
    const next = items.findIndex((step, position) => position > active && !step.disabled);
    return next >= 0 && index <= next;
  }

  private select(index: number): void {
    if (!this.clickable) return;
    const step = this.items[index];
    if (!step || step.disabled || !this.reachable(index)) return;
    if (step.id === this.value) return;
    this.value = step.id;
    this.emit("change", { value: step.id });
  }

  private body(step: StepItem, index: number) {
    return html`
      <span part="indicator" class="indicator" aria-hidden="true">${index + 1}</span>
      <span class="text">
        <span part="label" class="label">${step.label}</span>
        <span part="description" class="description" ?hidden=${!step.description}>
          ${step.description ?? ""}
        </span>
      </span>
    `;
  }

  override render() {
    const items = this.items;
    const active = this.activeIndex;

    return html`
      <div class="root" part="root" data-orientation=${this.orientation}>
        <ol class="list" part="list" aria-label=${this.label || nothing}>
          ${items.map((step, index) => {
            const state = index === active ? "active" : index < active ? "complete" : "upcoming";
            const locked = step.disabled || !this.reachable(index);
            return html`
              <li
                class="step"
                part="step"
                data-state=${state}
                data-last=${index === items.length - 1 ? "" : nothing}
                aria-current=${index === active ? "step" : nothing}
              >
                ${
                  this.clickable
                    ? html`
                        <button
                          class="step-button"
                          type="button"
                          ?disabled=${locked}
                          @click=${() => this.select(index)}
                        >
                          ${this.body(step, index)}
                        </button>
                      `
                    : html`<span class="step-body">${this.body(step, index)}</span>`
                }
                <span class="connector" part="connector" aria-hidden="true"></span>
              </li>
            `;
          })}
          <li class="empty" part="empty" ?hidden=${items.length > 0}>No steps</li>
        </ol>
        <div class="panel" part="panel"><slot></slot></div>
      </div>
    `;
  }
}

defineElement("anga-stepper", AngaStepper);
