import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { hidePopover, showPopover } from "../../core/popover.ts";
import { positionFloating } from "../../core/position.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { comboboxManifest } from "./manifest.ts";

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  /** Group heading. Consecutive options with the same group share one group. */
  group?: string;
}

/** State passed to a custom option renderer. */
export interface ComboboxOptionState {
  active: boolean;
  selected: boolean;
  query: string;
}

/**
 * Custom option content. Return a Lit template, a string or any renderable
 * value. The row, roles and keyboard state stay with the combobox.
 */
export type ComboboxOptionRenderer = (
  option: ComboboxOption,
  state: ComboboxOptionState,
) => unknown;

/**
 * Combobox (single select, editable, filtered).
 *
 * The listbox and its options are rendered *inside* the shadow root so the
 * input's `aria-activedescendant` can reference them; an id that crosses a
 * shadow boundary is ignored by assistive technology. The listbox is a popover,
 * so it still escapes clipping ancestors.
 */
export class AngaCombobox extends AngaElement {
  static override formAssociated = true;
  static override manifest = comboboxManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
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
    loading: { type: Boolean, reflect: true },
    manual: { type: Boolean, reflect: true },
    renderOption: { type: Function, attribute: false },
    open: { type: Boolean, state: true },
    query: { type: String, state: true },
    activeIndex: { type: Number, state: true },
  };

  declare value: string;
  declare options: ComboboxOption[];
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
  declare loading: boolean;
  declare manual: boolean;
  declare renderOption: ComboboxOptionRenderer | null;
  declare open: boolean;
  declare query: string | null;
  declare activeIndex: number;

  private readonly ids: { control: string; listbox: string; hint: string; error: string };

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-combobox");
    this.ids = {
      control: id,
      listbox: `${id}-listbox`,
      hint: `${id}-hint`,
      error: `${id}-error`,
    };
    this.value = "";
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
    this.loading = false;
    this.manual = false;
    this.renderOption = null;
    this.open = false;
    this.query = null;
    this.activeIndex = -1;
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
        border-radius: var(--anga-radius-md, 0rem);
        cursor: text;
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
        cursor: not-allowed;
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
        transition: transform var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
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
        padding: 0.4rem 0.5rem;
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

      .option-group + .option-group {
        margin-block-start: var(--anga-space-1, 0.25rem);
      }

      .option-group__label {
        padding: 0.35rem 0.5rem 0.15rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        font-weight: 600;
        letter-spacing: 0.01em;
        text-transform: uppercase;
      }

      .status {
        padding: 0.5rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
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

      .empty {
        padding: 0.5rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }
    `,
  ];

  private get items(): ComboboxOption[] {
    return Array.isArray(this.options) ? this.options : [];
  }

  private get selected(): ComboboxOption | undefined {
    return this.items.find((option) => option.value === this.value);
  }

  private get filtered(): ComboboxOption[] {
    // In manual mode the app owns filtering and loads the matches itself.
    if (this.manual) return this.items;
    const query = (this.query ?? "").trim().toLocaleLowerCase();
    if (!query) return this.items;
    return this.items.filter(
      (option) =>
        option.label.toLocaleLowerCase().includes(query) ||
        option.value.toLocaleLowerCase().includes(query),
    );
  }

  private get displayText(): string {
    if (this.query !== null) return this.query;
    return this.selected?.label ?? this.value ?? "";
  }

  private get inputEl(): HTMLInputElement | null {
    return this.renderRoot.querySelector("input");
  }

  private get listboxEl(): HTMLElement | null {
    return this.renderRoot.querySelector(".popup");
  }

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
    const selected = this.filtered.findIndex(
      (option) => option.value === this.value && !option.disabled,
    );
    this.activeIndex = selected >= 0 ? selected : this.firstEnabled();
    if (this.manual) this.emit("search", { query: this.query ?? "" });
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

  private select(index: number, focus = true): void {
    const option = this.filtered[index];
    if (!option || option.disabled) return;
    this.value = option.value;
    this.query = null;
    this.open = false;
    this.activeIndex = -1;
    this.sync();
    this.emit("change", { value: this.value });
    if (focus) this.inputEl?.focus();
  }

  private onInput = (event: InputEvent): void => {
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    this.query = target.value;
    this.open = true;
    this.activeIndex = this.firstEnabled();
    this.emit("input", { text: this.query });
    this.emit("search", { query: this.query });
  };

  /**
   * The native `change` event fires on blur for a text input. In a combobox
   * `change` means "an option was selected", so the native one must not escape
   * as a detail-less duplicate.
   */
  private onNativeChange = (event: Event): void => {
    event.stopPropagation();
  };

  private onKeydown = (event: KeyboardEvent): void => {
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
        if (event.key === "Home") this.activeIndex = this.firstEnabled();
        else {
          const last = [...this.filtered].reverse().findIndex((option) => !option.disabled);
          this.activeIndex = last < 0 ? -1 : length - 1 - last;
        }
        return;
      }
      case "Enter":
        if (this.open) {
          if (this.activeIndex < 0) return;
          event.preventDefault();
          this.select(this.activeIndex);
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

  private onClick = (): void => {
    if (!this.open) this.openList();
  };

  private onControlClick = (): void => {
    this.inputEl?.focus();
    if (!this.open) this.openList();
  };

  private onChevron = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled) return;
    if (this.open) {
      this.close();
      this.inputEl?.focus();
    } else {
      this.inputEl?.focus();
      this.openList();
    }
  };

  private onBlur = (): void => {
    if (this.open && this.query !== null) {
      const query = this.query.trim().toLocaleLowerCase();
      const match = this.items.find(
        (option) =>
          !option.disabled &&
          (option.label.toLocaleLowerCase() === query ||
            option.value.toLocaleLowerCase() === query),
      );
      const index = match ? this.filtered.findIndex((option) => option.value === match.value) : -1;
      if (index >= 0) {
        this.select(index, false);
        return;
      }
    }
    this.close();
  };

  private onOptionClick = (index: number): void => {
    this.select(index);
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

    if (this.open && (changed.has("query") || changed.has("options"))) {
      this.positionPanel();
    }

    if (changed.has("activeIndex") && this.open && this.activeIndex >= 0) {
      const option = this.renderRoot.querySelector<HTMLElement>(
        `[id="${this.optionId(this.activeIndex)}"]`,
      );
      option?.scrollIntoView?.({ block: "nearest" });
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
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

  private sync(): void {
    if (!this.internals) return;
    // An editable combobox is a text field: empty is a value, not an absent
    // entry, so it matches native <input> FormData semantics.
    this.setFormValue(this.value);

    const input = this.inputEl;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && !this.value) {
      flags.valueMissing = true;
      message = "Please select an option.";
    }

    if (input && !input.validity.valid) {
      const native = input.validity;
      flags.badInput ||= native.badInput;
      flags.patternMismatch ||= native.patternMismatch;
      flags.rangeOverflow ||= native.rangeOverflow;
      flags.rangeUnderflow ||= native.rangeUnderflow;
      flags.stepMismatch ||= native.stepMismatch;
      flags.tooLong ||= native.tooLong;
      flags.tooShort ||= native.tooShort;
      flags.typeMismatch ||= native.typeMismatch;
      flags.valueMissing ||= native.valueMissing;
      message ||= input.validationMessage;
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, input ?? undefined);
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "";
    this.query = null;
    this.open = false;
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }

  /** Group consecutive options; an empty label means an ungrouped run. */
  private groups(
    options: ComboboxOption[],
  ): Array<{ label: string; items: Array<{ option: ComboboxOption; index: number }> }> {
    const groups: Array<{
      label: string;
      items: Array<{ option: ComboboxOption; index: number }>;
    }> = [];
    for (const [index, option] of options.entries()) {
      const label = option.group ?? "";
      const last = groups.at(-1);
      if (last && last.label === label) last.items.push({ option, index });
      else groups.push({ label, items: [{ option, index }] });
    }
    return groups;
  }

  private renderOptionRow(option: ComboboxOption, index: number) {
    const active = this.open && index === this.activeIndex;
    const selected = this.value === option.value;

    return html`
      <div
        class="option"
        part="option"
        role="option"
        id=${this.optionId(index)}
        aria-selected=${String(selected)}
        aria-disabled=${option.disabled ? "true" : nothing}
        data-active=${String(active)}
        @click=${() => this.onOptionClick(index)}
        @pointermove=${() => this.onOptionHover(index)}
      >
        <span class="option__text">
          ${
            this.renderOption
              ? this.renderOption(option, { active, selected, query: this.query ?? "" })
              : html`<span>${option.label}</span>${
                    option.description
                      ? html`<span class="option__description">${option.description}</span>`
                      : nothing
                  }`
          }
        </span>
        ${
          selected
            ? html`<span class="option__check" aria-hidden="true">
                ${iconTemplate("check", { strokeWidth: 2.5 })}
              </span>`
            : nothing
        }
      </div>
    `;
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

    return html`
      <div class="field" part="field">
        ${
          this.label
            ? html`<label class="label" part="label" for=${this.ids.control}
                >${this.label}${
                  this.required
                    ? html`<span class="required" aria-hidden="true"> *</span>`
                    : nothing
                }</label
              >`
            : nothing
        }
        <div class="control" part="control" @click=${this.onControlClick}>
          <input
            id=${this.ids.control}
            part="input"
            role="combobox"
            type="text"
            autocomplete="off"
            spellcheck="false"
            .value=${this.displayText}
            placeholder=${this.placeholder || nothing}
            name=${this.name || nothing}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            aria-expanded=${String(this.open)}
            aria-controls=${this.ids.listbox}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-activedescendant=${activeId}
            aria-invalid=${invalid ? "true" : nothing}
            aria-describedby=${describedBy}
            @input=${this.onInput}
            @change=${this.onNativeChange}
            @keydown=${this.onKeydown}
            @click=${this.onClick}
            @blur=${this.onBlur}
          />
          <span
            class="chevron"
            part="chevron"
            role="presentation"
            data-open=${String(this.open)}
            @mousedown=${(event: MouseEvent) => event.preventDefault()}
            @click=${this.onChevron}
          >
            ${iconTemplate("chevron-down")}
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
            aria-label=${this.label || message("options")}
            aria-busy=${this.loading ? "true" : nothing}
          >
            ${this.groups(options).map((group, groupIndex) => {
              const rows = group.items.map(({ option, index }) =>
                this.renderOptionRow(option, index),
              );
              if (!group.label) return rows;
              const labelId = `${this.ids.listbox}-group-${groupIndex}`;
              return html`<div class="option-group" role="group" aria-labelledby=${labelId}>
                <div
                  class="option-group__label"
                  part="group-label"
                  id=${labelId}
                  role="presentation"
                >
                  ${group.label}
                </div>
                ${rows}
              </div>`;
            })}
          </div>
          ${
            this.loading
              ? html`<div class="status" part="loading" role="status">${message("loading")}</div>`
              : nothing
          }
          ${
            !this.loading && options.length === 0
              ? html`<div class="empty" part="empty" role="status">${this.emptyText}</div>`
              : nothing
          }
        </div>
        ${this.hint ? html`<div class="hint" part="hint" id=${this.ids.hint}>${this.hint}</div>` : nothing}
        ${
          this.error
            ? html`<div class="error" part="error" id=${this.ids.error} role="alert">
                ${this.error}
              </div>`
            : nothing
        }
      </div>
    `;
  }
}

defineElement("anga-combobox", AngaCombobox);
