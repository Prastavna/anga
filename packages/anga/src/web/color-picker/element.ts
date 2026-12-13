import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { colorPickerManifest } from "./manifest.ts";

type ColorFormat = "hex" | "rgb" | "hsl";

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

const RGB_PATTERN =
  /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(?:\s*[,/]\s*[\d.]+%?)?\s*\)$/i;

const HSL_PATTERN =
  /^hsla?\(\s*([\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%(?:\s*[,/]\s*[\d.]+%?)?\s*\)$/i;

function channelToHex(value: number): string {
  return Math.min(255, Math.max(0, Math.round(value)))
    .toString(16)
    .padStart(2, "0");
}

function rgbToHex(red: number, green: number, blue: number): string {
  return `#${channelToHex(red)}${channelToHex(green)}${channelToHex(blue)}`;
}

function normalizeHex(value: string): string | null {
  const match = HEX_PATTERN.exec(value.trim());
  if (!match) return null;
  let digits = match[1].toLowerCase();
  if (digits.length === 3) {
    digits = digits
      .split("")
      .map((digit) => digit + digit)
      .join("");
  }
  return `#${digits}`;
}

function parseRgb(value: string): string | null {
  const match = RGB_PATTERN.exec(value.trim());
  if (!match) return null;
  return rgbToHex(Number(match[1]), Number(match[2]), Number(match[3]));
}

function parseHsl(value: string): string | null {
  const match = HSL_PATTERN.exec(value.trim());
  if (!match) return null;

  const hue = ((Number(match[1]) % 360) + 360) % 360;
  const saturation = Math.min(100, Math.max(0, Number(match[2]))) / 100;
  const lightness = Math.min(100, Math.max(0, Number(match[3]))) / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const section = hue / 60;
  const secondary = chroma * (1 - Math.abs((section % 2) - 1));
  const offset = lightness - chroma / 2;

  let red = 0;
  let green = 0;
  let blue = 0;
  if (section < 1) [red, green, blue] = [chroma, secondary, 0];
  else if (section < 2) [red, green, blue] = [secondary, chroma, 0];
  else if (section < 3) [red, green, blue] = [0, chroma, secondary];
  else if (section < 4) [red, green, blue] = [0, secondary, chroma];
  else if (section < 5) [red, green, blue] = [secondary, 0, chroma];
  else [red, green, blue] = [chroma, 0, secondary];

  return rgbToHex((red + offset) * 255, (green + offset) * 255, (blue + offset) * 255);
}

function parseColor(value: string): string | null {
  return normalizeHex(value) ?? parseRgb(value) ?? parseHsl(value);
}

function hexToRgb(hex: string): [number, number, number] {
  const digits = hex.replace("#", "");
  return [
    Number.parseInt(digits.slice(0, 2), 16),
    Number.parseInt(digits.slice(2, 4), 16),
    Number.parseInt(digits.slice(4, 6), 16),
  ];
}

function rgbToHsl(red: number, green: number, blue: number): [number, number, number] {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) return [0, 0, Math.round(lightness * 100)];

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;

  return [
    Math.round((((hue * 60) % 360) + 360) % 360),
    Math.round(saturation * 100),
    Math.round(lightness * 100),
  ];
}

function formatColor(value: string, format: ColorFormat): string {
  const hex = parseColor(value) ?? "#000000";
  if (format === "hex") return hex;

  const [red, green, blue] = hexToRgb(hex);
  if (format === "rgb") return `rgb(${red}, ${green}, ${blue})`;

  const [hue, saturation, lightness] = rgbToHsl(red, green, blue);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function normalizeFormat(value: string): ColorFormat {
  return value === "rgb" || value === "hsl" ? value : "hex";
}

/**
 * A colour field.
 *
 * A native `<input type="color">` sits in a manual top-layer panel, so every
 * browser keeps its own picker. The text input is the precision path: it shows
 * the value in `format` and accepts a hex colour.
 */
export class AngaColorPicker extends AngaElement {
  static override formAssociated = true;
  static override manifest = colorPickerManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    name: { type: String, reflect: true },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    presets: { type: Array, attribute: false },
    clearable: { type: Boolean },
    format: { type: String, reflect: true },
  };

  declare value: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare name: string;
  declare required: boolean;
  declare disabled: boolean;
  declare invalid: boolean;
  declare size: string;
  declare presets: string[];
  declare clearable: boolean;
  declare format: ColorFormat;

  private readonly ids: { input: string; hint: string; error: string };
  private openState = false;
  private openChanged = false;
  private listening = false;

  constructor() {
    super();
    const id = nextId("anga-color-picker");
    this.ids = { input: id, hint: `${id}-hint`, error: `${id}-error` };
    this.value = "#000000";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.name = "";
    this.required = false;
    this.disabled = false;
    this.invalid = false;
    this.size = "md";
    this.presets = [];
    this.clearable = true;
    this.format = "hex";
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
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
        border-radius: var(--anga-radius-md, 0);
        transition:
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .control:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .control:has(.text:focus-visible),
      .control:has(.swatch:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 3px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([invalid]) .control {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([disabled]) .control,
      :host([data-anga-form-disabled]) .control {
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #f0f0f0) 50%, transparent);
      }

      .swatch {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.5rem;
        block-size: 1.5rem;
        padding: 0;
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        cursor: pointer;
      }

      .swatch:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .swatch-color {
        inline-size: 100%;
        block-size: 100%;
        border-radius: inherit;
        background: var(--anga-swatch-color, transparent);
        box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
      }

      @media (forced-colors: active) {
        /* The chosen colour is content, not decoration: keep it legible. */
        .swatch-color {
          forced-color-adjust: none;
        }
      }

      .text {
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
        line-height: 1.4;
        outline: none;
        text-transform: none;
      }

      .text::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      .text:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .clear {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1.25rem;
        block-size: 1.25rem;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1;
        cursor: pointer;
      }

      .clear:hover {
        color: var(--anga-color-fg, CanvasText);
      }

      .panel {
        inline-size: auto;
        max-inline-size: calc(100vw - 1rem);
        margin: 0;
        padding: var(--anga-space-3, 0.75rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
      }

      .panel:not([open]):not(:popover-open) {
        display: none;
      }

      .native-row {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      .native {
        inline-size: 2.5rem;
        block-size: 2.5rem;
        padding: 0;
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        cursor: pointer;
      }

      .native-value {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-variant-numeric: tabular-nums;
      }

      .presets {
        display: flex;
        flex-wrap: wrap;
        gap: var(--anga-space-1, 0.25rem);
        margin-block-start: var(--anga-space-2, 0.5rem);
      }

      .preset {
        inline-size: 1.5rem;
        block-size: 1.5rem;
        padding: 0;
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-preset-color, transparent);
        cursor: pointer;
      }

      .preset[data-active="true"] {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-color-accent, oklch(0.289 0.062 263.9));
        outline-offset: 1px;
      }

      :host([size="sm"]) .control {
        block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="sm"]) .swatch,
      :host([size="sm"]) .preset {
        inline-size: 1.25rem;
        block-size: 1.25rem;
      }

      :host([size="lg"]) .control {
        block-size: var(--anga-control-height-lg, 2.5rem);
      }

      :host([size="lg"]) .swatch,
      :host([size="lg"]) .preset {
        inline-size: 1.75rem;
        block-size: 1.75rem;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get safeHex(): string {
    return parseColor(this.value) ?? "#000000";
  }

  private get displayValue(): string {
    return this.value ? formatColor(this.value, normalizeFormat(this.format)) : "";
  }

  private get presetColors(): string[] {
    return Array.isArray(this.presets)
      ? this.presets.filter((preset): preset is string => typeof preset === "string")
      : [];
  }

  private get swatchEl(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>(".swatch");
  }

  private get panelEl(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".panel");
  }

  private setOpen(open: boolean, restoreFocus = false): void {
    if (this.openState === open) {
      if (!open && restoreFocus) this.swatchEl?.focus();
      return;
    }
    this.openState = open;
    this.openChanged = true;
    this.requestUpdate();
    if (!open && restoreFocus) {
      void this.updateComplete.then(() => this.swatchEl?.focus());
    }
  }

  private onDocumentPointerDown = (event: MouseEvent): void => {
    if (event.composedPath().includes(this)) return;
    this.setOpen(false);
  };

  private onDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || !this.openState) return;
    event.preventDefault();
    event.stopPropagation();
    this.setOpen(false, true);
  };

  private reposition = (): void => {
    if (!this.openState) return;
    const panel = this.panelEl;
    const anchor = this.swatchEl;
    if (panel && anchor) positionFloating(panel, anchor, "bottom-start", 6);
  };

  private addListeners(): void {
    if (this.listening || typeof document === "undefined") return;
    document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.addEventListener("keydown", this.onDocumentKeydown, true);
    window.addEventListener("resize", this.reposition);
    document.addEventListener("scroll", this.reposition, true);
    this.listening = true;
  }

  private removeListeners(): void {
    if (!this.listening || typeof document === "undefined") return;
    document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.removeEventListener("keydown", this.onDocumentKeydown, true);
    window.removeEventListener("resize", this.reposition);
    document.removeEventListener("scroll", this.reposition, true);
    this.listening = false;
  }

  private applyOpen(): void {
    const panel = this.panelEl;
    if (!panel) return;
    if (this.openState) {
      showPopover(panel);
      this.reposition();
      this.addListeners();
    } else {
      hidePopover(panel);
      this.removeListeners();
    }
  }

  private commit(value: string, input = false, change = false): void {
    this.value = value;
    this.sync();
    this.requestUpdate();
    if (input) this.emit("input", { value });
    if (change) this.emit("change", { value });
  }

  private onSwatchClick = (): void => {
    if (this.isDisabled) return;
    this.setOpen(!this.openState);
  };

  private onNativeInput = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.commit(input.value, true, false);
  };

  private onNativeChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.commit(input.value, false, true);
  };

  private onTextInput = (event: InputEvent): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const parsed = parseColor(input.value);
    if (!parsed) return;
    this.value = parsed;
    this.sync();
    this.emit("input", { value: parsed });
  };

  private onTextChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    const parsed = parseColor(input.value);
    if (parsed) {
      this.value = parsed;
      this.sync();
      this.emit("change", { value: parsed });
    }
    // Restore the formatted value when the text is not a colour.
    this.requestUpdate();
  };

  private onPreset = (preset: string): void => {
    const parsed = parseColor(preset);
    if (!parsed) return;
    this.commit(parsed, true, true);
    this.setOpen(false, true);
  };

  private onClear = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled || !this.value) return;
    this.commit("", true, true);
    this.swatchEl?.focus();
  };

  private sync(): void {
    if (!this.internals) return;
    this.setFormValue(this.value);

    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please choose a colour.";
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, this.swatchEl ?? undefined);
  }

  protected override updated(): void {
    this.sync();
    if (!this.openChanged) return;
    this.openChanged = false;
    this.applyOpen();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeListeners();
    if (this.openState) {
      this.openState = false;
      const panel = this.panelEl;
      if (panel) hidePopover(panel);
    }
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "#000000";
    this.sync();
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = this.invalid || Boolean(this.error);
    const format = normalizeFormat(this.format);
    const presets = this.presetColors;

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.input} ?hidden=${!this.label}>
          ${this.label}${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}
        </label>
        <div class="control" part="control">
          <button
            class="swatch"
            part="swatch"
            type="button"
            ?disabled=${this.isDisabled}
            aria-haspopup="dialog"
            aria-expanded=${String(this.openState)}
            aria-label=${this.label ? `Choose ${this.label}` : "Choose a colour"}
            @click=${this.onSwatchClick}
          >
            <span
              class="swatch-color"
              aria-hidden="true"
              style=${`--anga-swatch-color: ${this.safeHex}`}
            ></span>
          </button>
          <input
            class="text"
            part="input"
            id=${this.ids.input}
            type="text"
            .value=${this.displayValue}
            placeholder=${format}
            spellcheck="false"
            autocomplete="off"
            name=${this.name || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onTextInput}
            @change=${this.onTextChange}
          />
          <button
            class="clear"
            part="clear"
            type="button"
            aria-label=${message("clearColour")}
            ?hidden=${!this.clearable || !this.value}
            ?disabled=${this.isDisabled}
            @click=${this.onClear}
          >
            ×
          </button>
        </div>
        <div
          class="panel"
          part="panel"
          popover="manual"
          role="dialog"
          aria-label=${this.label ? `${this.label} picker` : "Colour picker"}
          ?hidden=${!this.openState}
        >
          <div class="native-row">
            <input
              class="native"
              type="color"
              .value=${this.safeHex}
              ?disabled=${this.isDisabled}
              aria-label=${this.label ? `Pick ${this.label}` : "Pick a colour"}
              @input=${this.onNativeInput}
              @change=${this.onNativeChange}
            />
            <span class="native-value">${formatColor(this.safeHex, format)}</span>
          </div>
          <div class="presets" part="presets">
            ${presets.map(
              (preset) => html`
                <button
                  class="preset"
                  part="preset"
                  type="button"
                  style=${`--anga-preset-color: ${preset}`}
                  data-active=${String(parseColor(preset) === this.safeHex)}
                  aria-label=${preset}
                  ?disabled=${this.isDisabled}
                  @click=${() => this.onPreset(preset)}
                ></button>
              `,
            )}
          </div>
        </div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }
}

defineElement("anga-color-picker", AngaColorPicker);
