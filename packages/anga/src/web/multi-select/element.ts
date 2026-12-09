import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { multiSelectManifest } from "./manifest.ts";

export interface MultiSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

/**
 * Multi-select combobox.
 *
 * Chips show the current selection, the input filters the data options, and the
 * listbox is a top-layer popover rendered inside the shadow root so
 * `aria-activedescendant` can reference the active option. Focus never leaves
 * the input; every interaction is available from the keyboard.
 */
export class AngaMultiSelect extends AngaElement {
  static override formAssociated = true;
  static override manifest = multiSelectManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    values: { type: Array, attribute: false },
    options: { type: Array, attribute: false },
    name: { type: String, reflect: true },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    placeholder: { type: String },
    emptyText: { type: String, attribute: "empty-text" },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    max: { type: Number },
    clearable: { type: Boolean },
    open: { type: Boolean, state: true },
    query: { type: String, state: true },
    activeIndex: { type: Number, state: true },
  };

  declare values: string[];
  declare options: MultiSelectOption[];
  declare name: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare placeholder: string;
  declare emptyText: string;
  declare required: boolean;
  declare disabled: boolean;
  declare invalid: boolean;
  declare size: string;
  declare max: number;
  declare clearable: boolean;
  declare open: boolean;
  declare query: string | null;
  declare activeIndex: number;

  private readonly ids: { control: string; listbox: string; hint: string; error: string };
  private defaultValues: string[] = [];
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get items(): MultiSelectOption[] {
    return Array.isArray(this.options) ? this.options : [];
  }

  private get selectedValues(): string[] {
    const values = Array.isArray(this.values) ? this.values : [];
    return [...new Set(values)];
  }

  private get selectedItems(): MultiSelectOption[] {
    return this.selectedValues.map((value) => {
      return this.items.find((option) => option.value === value) ?? { value, label: value };
    });
  }

  private get filtered(): MultiSelectOption[] {
    const query = (this.query ?? "").trim().toLocaleLowerCase();
    if (!query) return this.items;
    return this.items.filter(
      (option) =>
        option.label.toLocaleLowerCase().includes(query) ||
        option.value.toLocaleLowerCase().includes(query),
    );
  }

  private get displayText(): string {
    return this.query ?? "";
  }

  private get inputEl(): HTMLInputElement | null {
    return this.renderRoot.querySelector("input");
  }

  private get listboxEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".popup");
  }

  private get atLimit(): boolean {
    return this.max > 0 && this.selectedValues.length >= this.max;
  }

  constructor() {
    super();
    const id = nextId("anga-multi-select");
    this.ids = {
      control: id,
      listbox: `${id}-listbox`,
      hint: `${id}-hint`,
      error: `${id}-error`,
    };
    this.values = [];
    this.options = [];
    this.name = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.placeholder = "";
    this.emptyText = "No matches";
    this.required = false;
    this.disabled = false;
    this.invalid = false;
    this.size = "md";
    this.max = 0;
    this.clearable = true;
    this.open = false;
    this.query = null;
    this.activeIndex = -1;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      // Capture the markup default before user interaction changes the array.
      this.defaultValues = [...this.selectedValues];
      this.defaultCaptured = true;
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.reposition);
      document.addEventListener("scroll", this.reposition, true);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this.reposition);
      document.removeEventListener("scroll", this.reposition, true);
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

      .control {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        min-block-size: var(--anga-control-height, 2.25rem);
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-control-padding, 0.625rem);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        cursor: text;
        transition:
          border-color 120ms ease,
          box-shadow 120ms ease;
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
        cursor: not-allowed;
      }

      :host([size="sm"]) .control {
        min-block-size: var(--anga-control-height-sm, 2rem);
      }

      :host([size="lg"]) .control {
        min-block-size: var(--anga-control-height-lg, 2.5rem);
      }

      slot[name="prefix"] {
        display: inline-flex;
        align-items: center;
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }

      input {
        flex: 1;
        min-inline-size: 4rem;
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

      .chip {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        max-inline-size: 100%;
        padding-block: 0.1rem;
        padding-inline: var(--anga-space-2, 0.5rem);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0rem);
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.4;
      }

      .chip__label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .chip__remove {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        border-radius: var(--anga-radius-sm, 0rem);
        cursor: pointer;
      }

      .chip__remove:hover {
        color: var(--anga-color-fg, inherit);
      }

      .chip__remove:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .chip__remove svg {
        inline-size: 0.75rem;
        block-size: 0.75rem;
      }

      .clear {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .clear[hidden] {
        display: none;
      }

      .clear:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .clear svg {
        inline-size: 0.875rem;
        block-size: 0.875rem;
      }

      .chevron {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        cursor: pointer;
      }

      .chevron svg {
        transition: transform 140ms ease;
      }

      .chevron[data-open="true"] svg {
        transform: rotate(180deg);
      }

      :host([disabled]) .chevron,
      :host([data-anga-form-disabled]) .chevron {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .popup {
        inline-size: auto;
        min-inline-size: 8rem;
        max-block-size: var(--anga-listbox-max-height, 16rem);
        margin: 0;
        padding: var(--anga-space-1, 0.25rem);
        overflow: auto;
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, inherit);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px oklch(0.251 0.05 265 / 0.24));
      }

      .popup:not([open]):not(:popover-open) {
        display: none;
      }

      .listbox {
        display: block;
      }

      .option {
        display: flex;
        align-items: flex-start;
        gap: var(--anga-space-2, 0.5rem);
        padding-block: 0.4rem;
        padding-inline: 0.5rem;
        border-radius: var(--anga-radius-sm, 0rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.4;
        cursor: pointer;
        user-select: none;
      }

      .option[data-active="true"] {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .option[aria-selected="true"] {
        font-weight: 600;
      }

      .option[aria-disabled="true"] {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .option__text {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        min-inline-size: 0;
      }

      .option__description {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 400;
      }

      .option__check {
        flex: none;
        margin-inline-start: auto;
        color: var(--anga-color-accent, currentColor);
      }

      .option__check[hidden] {
        display: none;
      }

      .empty {
        padding-block: 0.5rem;
        padding-inline: 0.5rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .empty[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .chip {
          border-color: ButtonText;
        }

        .option[aria-selected="true"] {
          background: Highlight;
          color: HighlightText;
          forced-color-adjust: none;
        }

        .option[aria-selected="true"] .option__check {
          color: HighlightText;
        }
      }
    `,
  ];

  private optionId(index: number): string {
    return `${this.ids.listbox}-option-${index}`;
  }

  private firstEnabled(): number {
    return this.filtered.findIndex((option) => !option.disabled);
  }

  private openList(): void {
    if (this.isDisabled || this.open) return;
    this.open = true;
    this.query = null;
    this.activeIndex = this.firstEnabled();
  }

  private close(): void {
    if (!this.open) return;
    this.open = false;
    this.query = null;
    this.activeIndex = -1;
  }

  private move(delta: 1 | -1): void {
    const length = this.filtered.length;
    if (length === 0) return;
    let index = this.activeIndex < 0 ? (delta > 0 ? -1 : length) : this.activeIndex;
    for (let step = 0; step < length; step += 1) {
      index = (index + delta + length) % length;
      if (!this.filtered[index]?.disabled) {
        this.activeIndex = index;
        return;
      }
    }
  }

  private toggle(index: number): void {
    const option = this.filtered[index];
    if (!option || option.disabled) return;
    this.toggleValue(option.value);
  }

  private toggleValue(value: string): void {
    const current = this.selectedValues;
    const exists = current.includes(value);
    if (!exists && this.atLimit) return;

    const next = exists ? current.filter((entry) => entry !== value) : [...current, value];
    this.values = next;
    this.query = null;
    this.activeIndex = this.filtered.findIndex((option) => option.value === value);
    this.sync();
    this.emit("change", { values: [...next] });
  }

  private removeValue(value: string): void {
    const current = this.selectedValues;
    const next = current.filter((entry) => entry !== value);
    if (next.length === current.length) return;
    this.values = next;
    this.query = null;
    this.sync();
    this.emit("change", { values: [...next] });
  }

  private clear(): void {
    if (this.selectedValues.length === 0) return;
    this.values = [];
    this.query = null;
    this.sync();
    this.emit("change", { values: [] });
  }

  private onInput = (event: InputEvent): void => {
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    this.query = target.value;
    this.open = true;
    this.activeIndex = this.firstEnabled();
    this.emit("input", { text: this.query });
  };

  /**
   * The native `change` event fires on blur for a text input. In this control
   * `change` means "the selection changed", so the native one must not escape
   * as a detail-less duplicate.
   */
  private onNativeChange = (event: Event): void => {
    event.stopPropagation();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const input = event.target as HTMLInputElement;

    if (
      event.key === "Backspace" &&
      input.value === "" &&
      this.selectedValues.length > 0 &&
      !this.isDisabled
    ) {
      event.preventDefault();
      this.removeValue(this.selectedValues[this.selectedValues.length - 1]!);
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (this.open) this.move(1);
        else this.openList();
        return;
      case "ArrowUp":
        event.preventDefault();
        if (this.open) this.move(-1);
        else this.openList();
        return;
      case "Home":
      case "End": {
        if (!this.open) return;
        event.preventDefault();
        const length = this.filtered.length;
        if (length === 0) return;
        if (event.key === "Home") {
          this.activeIndex = this.firstEnabled();
        } else {
          const last = [...this.filtered].reverse().findIndex((option) => !option.disabled);
          this.activeIndex = last < 0 ? -1 : length - 1 - last;
        }
        return;
      }
      case "Enter":
        if (this.open) {
          if (this.activeIndex < 0) return;
          event.preventDefault();
          this.toggle(this.activeIndex);
          return;
        }
        {
          const form = this.form;
          if (!form) return;
          event.preventDefault();
          form.requestSubmit();
        }
        return;
      case "Escape":
        if (!this.open) return;
        event.preventDefault();
        event.stopPropagation();
        this.close();
        return;
      case "Tab":
        this.close();
        return;
      default:
    }
  };

  private onControlClick = (): void => {
    this.inputEl?.focus();
    if (!this.open) this.openList();
  };

  private onChevron = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled) return;
    this.inputEl?.focus();
    if (this.open) this.close();
    else this.openList();
  };

  private onClear = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled) return;
    this.clear();
    this.inputEl?.focus();
  };

  private onChipRemove = (event: Event, value: string): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled) return;
    this.removeValue(value);
    this.inputEl?.focus();
  };

  private keepFocus = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private onBlur = (): void => {
    this.close();
  };

  private onOptionClick = (index: number): void => {
    this.toggle(index);
  };

  private onOptionHover = (index: number): void => {
    if (this.filtered[index]?.disabled) return;
    if (this.activeIndex !== index) this.activeIndex = index;
  };

  private onPointerDown = (event: MouseEvent): void => {
    // Keep focus in the input when an option is pressed, so blur does not close
    // the listbox before the click lands.
    const path = event.composedPath();
    if (path.some((node) => node instanceof HTMLElement && node.classList.contains("option"))) {
      event.preventDefault();
    }
  };

  private positionPanel = (): void => {
    const listbox = this.listboxEl;
    const control = this.renderRoot.querySelector<HTMLElement>(".control");
    if (!listbox || !control) return;
    listbox.style.minInlineSize = `${Math.round(control.getBoundingClientRect().width)}px`;
    positionFloating(listbox, control, "bottom-start", 4);
  };

  private reposition = (): void => {
    if (this.open) this.positionPanel();
  };

  protected override updated(changed: Map<string, unknown>): void {
    this.sync();

    if (changed.has("open")) {
      const listbox = this.listboxEl;
      if (listbox) {
        if (this.open) {
          showPopover(listbox);
          this.positionPanel();
        } else {
          hidePopover(listbox);
        }
      }
    }

    if (this.open && (changed.has("query") || changed.has("options") || changed.has("values"))) {
      this.positionPanel();
    }

    if (changed.has("activeIndex") && this.open && this.activeIndex >= 0) {
      const option = this.renderRoot.querySelector<HTMLElement>(
        `[id="${this.optionId(this.activeIndex)}"]`,
      );
      option?.scrollIntoView?.({ block: "nearest" });
    }
  }

  private sync(): void {
    if (!this.internals) return;
    const available = new Set(this.items.map((option) => option.value));
    const selected = this.selectedValues.filter((value) => available.has(value));

    if (this.name) {
      const data = new FormData();
      for (const value of selected) data.append(this.name, value);
      this.setFormValue(data);
    } else {
      this.setFormValue(null);
    }

    const control = this.inputEl ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && selected.length === 0) {
      flags.valueMissing = true;
      message = "Please select at least one option.";
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, control);
  }

  formResetCallback(): void {
    this.values = [...this.defaultValues];
    this.query = null;
    this.open = false;
    this.activeIndex = -1;
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof FormData !== "undefined" && state instanceof FormData) {
      this.values = state.getAll(this.name).map(String);
      return;
    }
    if (Array.isArray(state)) {
      this.values = state.map(String);
      return;
    }
    if (typeof state === "string") {
      this.values = state ? [state] : [];
    }
  }

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = this.invalid || Boolean(this.error);
    const options = this.filtered;
    const activeId =
      this.open && this.activeIndex >= 0 && this.activeIndex < options.length
        ? this.optionId(this.activeIndex)
        : nothing;
    const selected = this.selectedValues;

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.control} ?hidden=${!this.label}
          >${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }</label
        >
        <div class="control" part="control" @click=${this.onControlClick}>
          <slot name="prefix"></slot>
          ${this.selectedItems.map(
            (option) => html`
              <span class="chip" part="chip">
                <span class="chip__label">${option.label}</span>
                <button
                  class="chip__remove"
                  part="chip-remove"
                  type="button"
                  aria-label=${`Remove ${option.label}`}
                  ?disabled=${this.isDisabled}
                  @mousedown=${this.keepFocus}
                  @click=${(event: Event) => this.onChipRemove(event, option.value)}
                >
                  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
                    <path
                      d="M3 3l6 6M9 3l-6 6"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                    />
                  </svg>
                </button>
              </span>
            `,
          )}
          <input
            id=${this.ids.control}
            part="input"
            role="combobox"
            type="text"
            autocomplete="off"
            spellcheck="false"
            .value=${this.displayText}
            placeholder=${selected.length === 0 ? this.placeholder || nothing : nothing}
            name=${this.name || nothing}
            ?disabled=${this.isDisabled}
            aria-expanded=${String(this.open)}
            aria-controls=${this.ids.listbox}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-activedescendant=${activeId}
            aria-required=${this.required ? "true" : nothing}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onInput}
            @change=${this.onNativeChange}
            @keydown=${this.onKeydown}
            @blur=${this.onBlur}
          />
          <button
            class="clear"
            part="clear"
            type="button"
            aria-label="Clear selection"
            ?hidden=${!this.clearable || selected.length === 0}
            ?disabled=${this.isDisabled}
            @mousedown=${this.keepFocus}
            @click=${this.onClear}
          >
            <svg viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
              <path
                d="M4 4l6 6M10 4l-6 6"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
          <span
            class="chevron"
            part="chevron"
            role="presentation"
            data-open=${String(this.open)}
            @mousedown=${this.keepFocus}
            @click=${this.onChevron}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M3.5 5.25 7 8.75l3.5-3.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </div>
        <div
          class="popup"
          part="listbox"
          popover="manual"
          ?hidden=${!this.open}
          @pointerdown=${this.onPointerDown}
        >
          <div
            class="listbox"
            role="listbox"
            id=${this.ids.listbox}
            aria-label=${this.label || "Options"}
            aria-multiselectable="true"
          >
            ${options.map(
              (option, index) => html`
                <div
                  class="option"
                  part="option"
                  role="option"
                  id=${this.optionId(index)}
                  aria-selected=${String(selected.includes(option.value))}
                  aria-disabled=${option.disabled ? "true" : nothing}
                  data-active=${String(this.open && index === this.activeIndex)}
                  @click=${() => this.onOptionClick(index)}
                  @pointermove=${() => this.onOptionHover(index)}
                >
                  <span class="option__text">
                    <span>${option.label}</span>
                    ${
                      option.description
                        ? html`<span class="option__description">${option.description}</span>`
                        : nothing
                    }
                  </span>
                  <span
                    class="option__check"
                    part="check"
                    aria-hidden="true"
                    ?hidden=${!selected.includes(option.value)}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" focusable="false">
                      <path
                        d="M2.5 7.5 5.5 10.5 11.5 4"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </span>
                </div>
              `,
            )}
          </div>
          <div class="empty" part="empty" role="status" ?hidden=${options.length > 0}>
            ${this.emptyText}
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

defineElement("anga-multi-select", AngaMultiSelect);
