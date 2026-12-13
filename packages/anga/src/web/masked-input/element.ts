import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { maskedInputManifest } from "./manifest.ts";

const TOKENS = new Set(["9", "A", "S", "*"]);

const isToken = (char: string): boolean => TOKENS.has(char);

const accepts = (token: string, char: string): boolean => {
  if (token === "9") return char >= "0" && char <= "9";
  if (token === "A") return (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");
  if (token === "S") return accepts("9", char) || accepts("A", char);
  if (token === "*") return char.length === 1;
  return false;
};

/**
 * Pull the token characters out of a raw string.
 *
 * Literal mask characters are consumed when they already sit in the input, so
 * values such as "555-123-4567" and "5551234567" both distil to the same
 * digits. Characters that no token accepts are rejected.
 */
function distill(raw: string, mask: string): string[] {
  const tokens: string[] = [];
  let r = 0;

  for (let m = 0; m < mask.length && r < raw.length; m++) {
    const mc = mask[m] ?? "";
    if (!isToken(mc)) {
      if (raw[r] === mc) r++;
      continue;
    }

    while (r < raw.length) {
      const rc = raw[r] ?? "";
      r++;
      if (accepts(mc, rc)) {
        tokens.push(rc);
        break;
      }
    }
  }

  return tokens;
}

/**
 * Lay the token characters over the mask.
 *
 * `after[i]` is the position just after the i-th token, which is what the caret
 * calculation needs to preserve the user's place across reformatting.
 */
function formatTokens(tokens: string[], mask: string): { formatted: string; after: number[] } {
  let formatted = "";
  let index = 0;
  const after: number[] = [0];

  for (const mc of mask) {
    if (index >= tokens.length) break;
    if (isToken(mc)) {
      formatted += tokens[index] ?? "";
      index++;
      after[index] = formatted.length;
    } else {
      formatted += mc;
    }
  }

  return { formatted, after };
}

function formatValue(value: string, mask: string): string {
  if (!mask) return value;
  return formatTokens(distill(value, mask), mask).formatted;
}

function unmaskedValue(value: string, mask: string): string {
  if (!mask) return value;
  return distill(value, mask).join("");
}

/**
 * A form-associated text field that applies a fixed mask while typing.
 *
 * The mask is a format, not a filter on the stored value: `value` and the
 * events carry the formatted string, while FormData follows `unmask`. The
 * native input keeps selection, undo and clipboard behaviour.
 */
export class AngaMaskedInput extends AngaElement {
  static override formAssociated = true;
  static override manifest = maskedInputManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    mask: { type: String },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    name: { type: String, reflect: true },
    unmask: { type: Boolean },
  };

  declare value: string;
  declare mask: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare required: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare invalid: boolean;
  declare size: string;
  declare name: string;
  declare unmask: boolean;

  private readonly ids: { input: string; hint: string; error: string };
  private defaultValue = "";
  private defaultCaptured = false;
  private pendingCaret: number | null = null;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-masked-input");
    this.ids = { input: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "";
    this.mask = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.required = false;
    this.disabled = false;
    this.readonly = false;
    this.invalid = false;
    this.size = "md";
    this.name = "";
    this.unmask = true;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      // Capture the markup default before any edit. `value` does not reflect,
      // so reset has to restore this copy instead of the live property.
      this.defaultValue = this.getAttribute("value") ?? "";
      this.defaultCaptured = true;
    }
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
      }

      [hidden] {
        display: none !important;
      }

      .control {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        block-size: var(--anga-control-height, 2.25rem);
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        transition:
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .control:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .control:has(input:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([invalid]) .control {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([invalid]) .control:has(input:focus-visible) {
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-danger, rgb(220 38 38 / 0.2));
      }

      :host([disabled]) .control,
      :host([data-anga-form-disabled]) .control {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
      }

      input {
        flex: 1;
        min-inline-size: 0;
        inline-size: 100%;
        border: 0;
        padding: 0;
        margin: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
        line-height: 1.4;
        outline: none;
      }

      input::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      input:disabled {
        cursor: not-allowed;
        -webkit-text-fill-color: currentColor;
        opacity: 0.5;
      }

      :host([size="sm"]) .control {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) .control {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }
    `,
  ];

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = this.invalid || Boolean(this.error);

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.input} ?hidden=${!this.label}
          >${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }</label
        >
        <div class="control" part="control">
          <input
            id=${this.ids.input}
            part="input"
            type="text"
            .value=${this.value ?? ""}
            placeholder=${this.placeholder || nothing}
            name=${this.name || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readonly}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onInput}
            @change=${this.onChange}
            @paste=${this.onPaste}
            @keydown=${this.onKeydown}
          />
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("value") || changed.has("mask")) {
      // Normalise both markup values and programmatic writes, so the displayed
      // text and the model always use the same mask.
      const formatted = formatValue(this.value ?? "", this.mask ?? "");
      if (formatted !== this.value) this.value = formatted;
    }
  }

  private onInput = (event: Event) => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const caret = input.selectionStart ?? input.value.length;
    this.applyEdit(input, input.value, caret);
    this.emit("input", { value: this.value });
  };

  private onPaste = (event: ClipboardEvent) => {
    const input = event.target as HTMLInputElement;
    const clipboard = event.clipboardData;
    const text = clipboard?.getData("text/plain") || clipboard?.getData("text") || "";
    if (!text) return;

    event.preventDefault();
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const raw = input.value.slice(0, start) + text + input.value.slice(end);
    this.applyEdit(input, raw, start + text.length);
    this.emit("input", { value: this.value });
  };

  private onChange = (event: Event) => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const formatted = formatValue(input.value, this.mask);
    this.value = formatted;
    this.paint(input, formatted, input.selectionStart ?? formatted.length);
    this.sync();
    this.emit("change", { value: this.value });
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (
      event.key !== "Enter" ||
      event.isComposing ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }
    const form = this.form;
    if (!form) return;
    // The native input lives in a shadow root and has no form owner, so the
    // browser cannot perform implicit submission itself.
    event.preventDefault();
    form.requestSubmit();
  };

  /** Reformat `raw` and keep the caret near the same logical token. */
  private applyEdit(input: HTMLInputElement, raw: string, caret: number): void {
    if (!this.mask) {
      this.value = raw;
      this.sync();
      return;
    }

    const tokens = distill(raw, this.mask);
    const { formatted, after } = formatTokens(tokens, this.mask);
    const before = distill(raw.slice(0, caret), this.mask).length;
    let position = after[before] ?? formatted.length;
    // Step over a separator so the next keystroke lands on a token.
    while (position < formatted.length && !isToken(formatted[position] ?? "")) {
      position++;
    }

    this.value = formatted;
    this.pendingCaret = position;
    this.paint(input, formatted, position);
    // Reformatting can leave the value unchanged (a rejected character), so
    // force the update that clears the pending caret.
    this.requestUpdate();
    this.sync();
  }

  private paint(input: HTMLInputElement, formatted: string, position: number): void {
    if (input.value !== formatted) input.value = formatted;
    try {
      input.setSelectionRange(position, position);
    } catch {
      // Some input types and test doubles do not expose a caret.
    }
  }

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(this.unmask ? unmaskedValue(this.value, this.mask) : this.value);

    const input = this.renderRoot.querySelector<HTMLInputElement>("input") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";
    const content = this.unmask ? unmaskedValue(this.value, this.mask) : this.value;

    if (this.required && !content) {
      flags.valueMissing = true;
      message = "Please fill out this field.";
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, input);
  }

  protected override updated(): void {
    this.sync();
    if (this.pendingCaret === null) return;
    const input = this.renderRoot.querySelector<HTMLInputElement>("input");
    const position = Math.min(this.pendingCaret, input?.value.length ?? 0);
    this.pendingCaret = null;
    if (!input) return;
    try {
      input.setSelectionRange(position, position);
    } catch {
      // Some input types and test doubles do not expose a caret.
    }
  }

  formResetCallback(): void {
    this.value = formatValue(this.defaultValue, this.mask);
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = formatValue(state, this.mask);
  }
}

defineElement("anga-masked-input", AngaMaskedInput);
