import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { errorSummaryManifest } from "./manifest.ts";

/** One invalid control, in document order. */
export interface FormError {
  /** Human-readable field name taken from the control's label or name. */
  label: string;
  /** The control's own validation message. */
  message: string;
  name?: string;
  /** The control to focus when the summary entry is activated. */
  element?: HTMLElement;
}

export interface FormValidation {
  valid: boolean;
  errors: FormError[];
}

type Validateable = HTMLElement & {
  willValidate?: boolean;
  validity?: ValidityState;
  validationMessage?: string;
  label?: unknown;
};

function labelFor(control: Validateable): string {
  if (typeof control.label === "string" && control.label.trim()) return control.label.trim();

  const aria = control.getAttribute("aria-label")?.trim();
  if (aria) return aria;

  const labels = (control as HTMLInputElement).labels;
  const native = labels?.[0]?.textContent?.trim();
  if (native) return native;

  return control.getAttribute("name")?.trim() || control.localName;
}

/**
 * Validate a form and collect the invalid controls in document order.
 *
 * Native `form.checkValidity()` already knows about form-associated custom
 * elements. This helper adds the data an error summary needs: a label, the
 * validation message and the element to focus. Use it from a `submit` handler
 * on a `novalidate` form, so the handler runs even when the form is invalid.
 */
export function validateForm(form: HTMLFormElement): FormValidation {
  const valid = form.checkValidity();
  const errors: FormError[] = [];

  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLElement)) continue;
    const control = element as Validateable;
    if (control.willValidate === false) continue;
    const validity = control.validity;
    if (!validity || validity.valid) continue;

    errors.push({
      label: labelFor(control),
      message: control.validationMessage || "Please check this field.",
      name: control.getAttribute("name") || undefined,
      element: control,
    });
  }

  return { valid, errors };
}

/**
 * A form error summary.
 *
 * Renders nothing while `errors` is empty. When errors arrive the summary is an
 * alert, lists each message and moves focus to the matching control when an
 * entry is activated. Pair it with `validateForm`.
 */
export class AngaErrorSummary extends AngaElement {
  static override manifest = errorSummaryManifest;

  static override properties = {
    errors: { type: Array, attribute: false },
    heading: { type: String },
  };

  declare errors: FormError[];
  declare heading: string;

  private readonly headingId: string;

  constructor() {
    super();
    this.headingId = `${nextId("anga-error-summary")}-heading`;
    this.errors = [];
    this.heading = "Please fix the following:";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
      }

      :host([hidden]) {
        display: none !important;
      }

      .summary {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-3, 0.75rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border: var(--anga-border-width, 1px) solid var(--anga-color-danger, oklch(0.53 0.207 22.3));
        border-inline-start-width: 4px;
        border-radius: var(--anga-radius-md, 0rem);
      }

      .summary:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 2px;
      }

      .heading {
        margin: 0;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 600;
        line-height: 1.3;
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        margin: 0;
        padding-inline-start: var(--anga-space-4, 1rem);
      }

      .link {
        padding: 0;
        background: none;
        border: 0;
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        text-align: start;
        text-decoration: underline;
        text-underline-offset: 0.15em;
        cursor: pointer;
      }

      .link:hover {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .link:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 2px;
      }

      .message {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      @media (forced-colors: active) {
        .summary {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  override render() {
    if (!Array.isArray(this.errors) || this.errors.length === 0) return nothing;

    return html`
      <div
        class="summary"
        part="summary"
        role="alert"
        tabindex="-1"
        aria-labelledby=${this.headingId}
      >
        <p class="heading" part="heading" id=${this.headingId}>${this.heading}</p>
        <ul class="list" part="list">
          ${this.errors.map(
            (error) => html`
              <li part="item">
                <button class="link" part="link" type="button" @click=${() => this.goTo(error)}>
                  <span class="label">${error.label}</span>:
                  <span class="message">${error.message}</span>
                </button>
              </li>
            `,
          )}
        </ul>
      </div>
    `;
  }

  /** Focus the summary so a screen reader announces it after a failed submit. */
  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector<HTMLElement>(".summary")?.focus(options);
  }

  private goTo(error: FormError): void {
    const element = error.element;
    if (!element) return;
    element.scrollIntoView?.({ block: "center" });
    element.focus();
  }
}

defineElement("anga-error-summary", AngaErrorSummary);
