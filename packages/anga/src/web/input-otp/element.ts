import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { inputOtpManifest } from "./manifest.ts";

interface ClipboardDataLike {
  getData?: (format: string) => string;
  data?: string;
}

export class AngaInputOtp extends AngaElement {
  static override formAssociated = true;
  static override manifest = inputOtpManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    length: { type: Number },
    value: { type: String },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    separator: { type: String },
    pattern: { type: String, reflect: true },
    name: { type: String, reflect: true },
    autocomplete: { type: String },
  };

  declare length: number;
  declare value: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare disabled: boolean;
  declare required: boolean;
  declare separator: string;
  declare pattern: string;
  declare name: string;
  declare autocomplete: string;

  private readonly ids: { hint: string; error: string };
  private chars: string[] = [];
  private lastValue = "";
  private completed = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get fieldCount(): number {
    const count = Math.floor(Number(this.length));
    return Number.isFinite(count) && count > 0 ? count : 1;
  }

  constructor() {
    super();
    const id = nextId("anga-input-otp");
    this.ids = { hint: `${id}-hint`, error: `${id}-error` };
    this.length = 6;
    this.value = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.disabled = false;
    this.required = false;
    this.separator = "";
    this.pattern = "numeric";
    this.name = "";
    this.autocomplete = "one-time-code";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .field {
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
      }

      .group {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
      }

      .digit {
        inline-size: var(--anga-otp-cell-size, 2.75rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding: 0;
        background: var(--anga-color-bg, oklch(1 0 0));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        font-family: var(--anga-font-mono, ui-monospace, monospace);
        font-size: var(--anga-font-size-lg, 1.125rem);
        text-align: center;
      }

      .digit:focus-visible {
        outline: var(--anga-focus-ring-width, 3px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .digit:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .separator {
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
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
    const count = this.fieldCount;
    if (this.chars.length !== count) {
      this.chars = Array.from({ length: count }, (_, index) => this.chars[index] ?? "");
    }
    if ((this.value ?? "") !== this.lastValue) this.syncChars();
  }

  override render() {
    const count = this.fieldCount;
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = Boolean(this.error);
    const inputmode = this.pattern === "numeric" ? "numeric" : "text";

    return html`
      <div part="root" class="field">
        <span part="label" class="label" ?hidden=${!this.label}>${this.label}</span>
        <div part="group" class="group" role="group" aria-label=${this.label || nothing}>
          ${Array.from({ length: count }, (_, index) => {
            const field = html`
              <input
                part="input"
                class="digit"
                type="text"
                data-index=${index}
                inputmode=${inputmode}
                maxlength="1"
                autocomplete=${this.autocomplete || nothing}
                .value=${this.chars[index] ?? ""}
                ?disabled=${this.isDisabled}
                aria-label=${`Digit ${index + 1} of ${count}`}
                aria-describedby=${describedBy}
                aria-invalid=${invalid ? "true" : nothing}
                aria-required=${this.required ? "true" : nothing}
                @input=${this.onInput}
                @keydown=${this.onKeydown}
                @paste=${this.onPaste}
                @focus=${this.onFocus}
                @blur=${this.onBlur}
              />
            `;
            const between =
              index < count - 1
                ? html`<span
                    part="separator"
                    class="separator"
                    aria-hidden="true"
                    ?hidden=${!this.separator}
                    >${this.separator}</span
                  >`
                : nothing;
            return html`${field}${between}`;
          })}
          ${
            count === 1
              ? html`<span
                  part="separator"
                  class="separator"
                  aria-hidden="true"
                  ?hidden=${!this.separator}
                  >${this.separator}</span
                >`
              : nothing
          }
        </div>
        <div part="hint" class="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div part="error" class="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  protected override updated(): void {
    this.syncForm();
  }

  private isComplete(): boolean {
    const count = this.fieldCount;
    return this.chars.length === count && this.chars.every((char) => char !== "");
  }

  private filterText(text: string): string {
    if (this.pattern === "numeric") return text.replace(/\D/g, "");
    return text.replace(/[^a-zA-Z0-9]/g, "");
  }

  private syncChars(): void {
    const count = this.fieldCount;
    const next = Array.from({ length: count }, () => "");
    const source = (this.value ?? "").slice(0, count);
    for (let index = 0; index < source.length; index += 1) {
      next[index] = source[index] ?? "";
    }
    this.chars = next;
    this.lastValue = this.value ?? "";
  }

  private indexOf(target: Element | null): number {
    if (!target) return -1;
    const raw = (target as HTMLElement).dataset?.index;
    if (raw === undefined) return -1;
    const index = Number(raw);
    return Number.isInteger(index) ? index : -1;
  }

  private focusField(index: number): void {
    const count = this.fieldCount;
    const next = Math.min(Math.max(index, 0), count - 1);
    const fields = this.renderRoot.querySelectorAll<HTMLInputElement>(".digit");
    const field = fields[next];
    if (!field) return;
    field.focus();
    field.select();
  }

  private fill(start: number, text: string): void {
    const count = this.fieldCount;
    const chars = this.filterText(text)
      .slice(0, count - start)
      .split("");
    if (chars.length === 0) return;
    chars.forEach((char, offset) => {
      this.chars[start + offset] = char;
    });
    this.commit(true);
    this.focusField(Math.min(start + chars.length, count - 1));
  }

  private commit(emitInput: boolean): void {
    this.value = this.chars.join("");
    this.lastValue = this.value;
    this.syncForm();
    if (emitInput) this.emit("input", { value: this.value });

    if (this.isComplete()) {
      if (!this.completed) {
        this.completed = true;
        this.emit("change", { value: this.value });
        this.emit("complete", { value: this.value });
      }
    } else {
      this.completed = false;
    }
  }

  private onInput = (event: Event): void => {
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    const index = this.indexOf(target);
    if (index < 0) return;

    const filtered = this.filterText(target.value ?? "");
    if (filtered.length > 1) {
      this.fill(index, filtered);
      return;
    }

    this.chars[index] = filtered.slice(-1);
    this.commit(true);
    this.focusField(index + 1);
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const index = this.indexOf(event.target as Element);
    if (index < 0) return;

    if (event.key === "Backspace") {
      event.preventDefault();
      if (this.chars[index]) {
        this.chars[index] = "";
      } else if (index > 0) {
        this.chars[index - 1] = "";
      }
      this.commit(true);
      this.focusField(index - 1);
      return;
    }

    if (event.key === "Delete") {
      event.preventDefault();
      this.chars[index] = "";
      this.commit(true);
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.focusField(index - 1);
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      this.focusField(index + 1);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      this.focusField(0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      this.focusField(this.fieldCount - 1);
    }
  };

  private onPaste = (event: ClipboardEvent): void => {
    const data = (event as ClipboardEvent & { clipboardData?: ClipboardDataLike | null })
      .clipboardData;
    const text = data
      ? typeof data.getData === "function"
        ? data.getData("text")
        : (data.data ?? "")
      : "";
    if (!text) return;
    event.preventDefault();
    const index = this.indexOf(event.target as Element);
    this.fill(index < 0 ? 0 : index, text);
  };

  private onFocus = (event: FocusEvent): void => {
    (event.target as HTMLInputElement).select();
  };

  private onBlur = (event: FocusEvent): void => {
    const related = event.relatedTarget as Node | null;
    if (
      related &&
      (related === this || this.contains(related) || this.renderRoot.contains(related))
    ) {
      return;
    }
    this.emit("change", { value: this.value });
  };

  private syncForm(): void {
    if (!this.internals) return;
    this.setFormValue(this.value);

    const control = this.renderRoot.querySelector<HTMLInputElement>(".digit") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.isComplete()) {
      flags.valueMissing = true;
      message = "Enter the complete code.";
    }

    const custom = this.error || this.customValidity;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, control);
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "";
    this.syncChars();
    this.syncForm();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }
}

defineElement("anga-input-otp", AngaInputOtp);
