import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { fieldManifest } from "./manifest.ts";

interface OriginalAria {
  label: string | null;
  invalid: string | null;
  required: string | null;
  describedBy: string | null;
  description: string | null;
}

/**
 * A labelled wrapper for one control in the light DOM.
 *
 * The control must keep its place in the document tree, so the label cannot use
 * a `for` reference across the shadow boundary. The field copies the name and
 * description onto the control instead.
 */
export class AngaField extends AngaElement {
  static override manifest = fieldManifest;

  static override properties = {
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
  };

  declare label: string;
  declare hint: string;
  declare error: string;
  declare required: boolean;
  declare disabled: boolean;
  declare size: string;

  private readonly ids: { hint: string; error: string };
  private labelPresent = false;
  private hintPresent = false;
  private errorPresent = false;
  private controlPresent = false;
  private controlEl: HTMLElement | null = null;
  private original: OriginalAria | null = null;
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    const id = nextId("anga-field");
    this.ids = { hint: `${id}-hint`, error: `${id}-error` };
    this.label = "";
    this.hint = "";
    this.error = "";
    this.required = false;
    this.disabled = false;
    this.size = "md";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof MutationObserver !== "undefined") {
      this.observer = new MutationObserver(() => this.requestUpdate());
      this.observer.observe(this, {
        childList: true,
        attributes: true,
        attributeFilter: ["slot"],
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.observer = null;
    this.unwire();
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
        inline-size: 100%;
        min-inline-size: 0;
      }

      .label {
        display: inline-flex;
        align-items: baseline;
        gap: var(--anga-space-1, 0.25rem);
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.2;
        cursor: pointer;
      }

      :host([disabled]) .label {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .required {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .control {
        min-inline-size: 0;
      }

      .hint {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      .error {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.5;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  protected override willUpdate(): void {
    this.labelPresent = Boolean(this.label) || slotHasContent(this, "label");
    this.hintPresent = Boolean(this.hint) || slotHasContent(this, "hint");
    this.errorPresent = Boolean(this.error) || slotHasContent(this, "error");
    this.controlPresent = this.findControl() !== null;
  }

  override render() {
    return html`
      <div part="root" class="root">
        <label part="label" class="label" ?hidden=${!this.labelPresent} @click=${this.onLabelClick}>
          <slot name="label">${this.label}</slot>
          ${this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing}
        </label>
        <div part="control" class="control" ?hidden=${!this.controlPresent}>
          <slot @slotchange=${this.onSlotChange}></slot>
        </div>
        <div part="hint" class="hint" id=${this.ids.hint} ?hidden=${!this.hintPresent}>
          <slot name="hint">${this.hint}</slot>
        </div>
        <div
          part="error"
          class="error"
          id=${this.ids.error}
          role="alert"
          ?hidden=${!this.errorPresent}
        >
          <slot name="error">${this.error}</slot>
        </div>
      </div>
    `;
  }

  protected override updated(): void {
    this.wire();
  }

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

  private onLabelClick = (): void => {
    if (this.disabled) return;
    this.controlEl?.focus();
  };

  private findControl(): HTMLElement | null {
    const children = this.children as ArrayLike<Element> | undefined;
    if (!children) return null;
    for (const child of Array.from(children)) {
      if (!(child.getAttribute("slot") ?? "")) return child as HTMLElement;
    }
    return null;
  }

  private wire(): void {
    const control = this.findControl();
    if (control !== this.controlEl) {
      this.unwire();
      this.controlEl = control;
      this.original = control
        ? {
            label: control.getAttribute("aria-label"),
            invalid: control.getAttribute("aria-invalid"),
            required: control.getAttribute("aria-required"),
            describedBy: control.getAttribute("aria-describedby"),
            description: control.getAttribute("aria-description"),
          }
        : null;
    }
    if (!control || !this.original) return;

    this.setOrRestore(control, "aria-label", this.label || null, this.original.label);
    this.setOrRestore(
      control,
      "aria-invalid",
      this.errorPresent ? "true" : null,
      this.original.invalid,
    );
    this.setOrRestore(
      control,
      "aria-required",
      this.required ? "true" : null,
      this.original.required,
    );

    // A slotted hint or error is light DOM: give it an id and reference it.
    // Prop text lives in the shadow root, where an IDREF cannot resolve, so it
    // travels as aria-description instead.
    const hintEl = this.slotted("hint");
    const errorEl = this.slotted("error");
    if (hintEl && !hintEl.id) hintEl.id = this.ids.hint;
    if (errorEl && !errorEl.id) errorEl.id = this.ids.error;

    const tokens = (this.original.describedBy ?? "").split(/\s+/).filter(Boolean);
    if (hintEl) tokens.push(hintEl.id);
    if (errorEl) tokens.push(errorEl.id);

    if (tokens.length > 0) {
      control.setAttribute("aria-describedby", tokens.join(" "));
    } else {
      this.setOrRestore(control, "aria-describedby", null, this.original.describedBy);
    }

    const description = [
      this.hint || hintEl?.textContent?.trim() || "",
      this.error || errorEl?.textContent?.trim() || "",
    ]
      .filter(Boolean)
      .join(". ");
    this.setOrRestore(control, "aria-description", description || null, this.original.description);
  }

  private slotted(name: string): HTMLElement | null {
    const children = this.children as ArrayLike<Element> | undefined;
    if (!children) return null;
    for (const child of Array.from(children)) {
      if ((child.getAttribute("slot") ?? "") === name) return child as HTMLElement;
    }
    return null;
  }

  private setOrRestore(
    control: HTMLElement,
    name: string,
    value: string | null,
    original: string | null,
  ): void {
    if (value !== null) {
      control.setAttribute(name, value);
    } else if (original === null) {
      control.removeAttribute(name);
    } else {
      control.setAttribute(name, original);
    }
  }

  private unwire(): void {
    const control = this.controlEl;
    const original = this.original;
    this.controlEl = null;
    this.original = null;
    if (!control || !original) return;
    this.setOrRestore(control, "aria-label", null, original.label);
    this.setOrRestore(control, "aria-invalid", null, original.invalid);
    this.setOrRestore(control, "aria-required", null, original.required);
    this.setOrRestore(control, "aria-describedby", null, original.describedBy);
    this.setOrRestore(control, "aria-description", null, original.description);
  }
}

defineElement("anga-field", AngaField);
