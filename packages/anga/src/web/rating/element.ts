import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { ratingManifest } from "./manifest.ts";

/** Star path shared by the empty and filled marks. */
const STAR_PATH =
  "M8 1.4l1.95 3.96 4.37.64-3.16 3.08.75 4.35L8 11.38l-3.91 2.05.75-4.35L1.68 6l4.37-.64z";

/**
 * A star rating.
 *
 * The control is a native radio group: one radio per star, kept visually
 * hidden behind two SVG marks. That gives the browser the selection model,
 * while the element adds Home/End/arrow handling that behaves the same in
 * every engine.
 */
export class AngaRating extends AngaElement {
  static override formAssociated = true;
  static override manifest = ratingManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: Number },
    max: { type: Number },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    name: { type: String, reflect: true },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    allowClear: { type: Boolean, attribute: "allow-clear" },
  };

  declare value: number;
  declare max: number;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare name: string;
  declare required: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare size: string;
  declare allowClear: boolean;

  private readonly ids: { group: string; label: string; hint: string; error: string };
  private clearing = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  private get starCount(): number {
    return Math.max(0, Math.floor(this.max));
  }

  private get marks(): number[] {
    return Array.from({ length: this.starCount }, (_, index) => index + 1);
  }

  constructor() {
    super();
    const id = nextId("anga-rating");
    this.ids = { group: id, label: `${id}-label`, hint: `${id}-hint`, error: `${id}-error` };
    this.value = 0;
    this.max = 5;
    this.label = "";
    this.hint = "";
    this.error = "";
    this.name = "";
    this.required = false;
    this.disabled = false;
    this.readonly = false;
    this.size = "md";
    this.allowClear = true;
  }

  static override styles = [
    baseStyles,
    controlStyles,
    css`
      :host {
        --anga-rating-star-size: 1.5rem;
        display: block;
      }

      :host([size="sm"]) {
        --anga-rating-star-size: 1.25rem;
      }

      :host([size="lg"]) {
        --anga-rating-star-size: 2rem;
      }

      .control {
        display: inline-flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
      }

      .option {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-rating-star-size, 1.5rem);
        block-size: var(--anga-rating-star-size, 1.5rem);
        padding: 0;
        border-radius: var(--anga-radius-sm, 0);
        color: var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        cursor: pointer;
      }

      .option:hover:not(.option--disabled) {
        color: var(--anga-color-pending, oklch(0.78 0.16 80));
      }

      .option--disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .option--readonly {
        cursor: default;
      }

      .native {
        position: absolute;
        opacity: 0;
        inline-size: 1px;
        block-size: 1px;
        margin: 0;
        pointer-events: none;
      }

      .visual {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--anga-radius-sm, 0);
      }

      .native:focus-visible + .visual {
        outline: var(--anga-focus-ring-width, 2px) solid
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
        outline-offset: 2px;
      }

      .star,
      .star-fill {
        inline-size: var(--anga-rating-star-size, 1.5rem);
        block-size: var(--anga-rating-star-size, 1.5rem);
      }

      .star[hidden],
      .star-fill[hidden] {
        display: none;
      }

      .star-fill {
        color: var(--anga-color-pending, oklch(0.78 0.16 80));
      }

      .label[hidden],
      .hint[hidden],
      .error[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .star-fill {
          color: Highlight;
          forced-color-adjust: none;
        }
      }
    `,
  ];

  override render() {
    const describedBy =
      [this.hint ? this.ids.hint : "", this.error ? this.ids.error : ""]
        .filter(Boolean)
        .join(" ") || nothing;
    const invalid = Boolean(this.error);
    const count = this.starCount;

    return html`
      <div class="field" part="field">
        <span class="label" part="label" id=${this.ids.label} ?hidden=${!this.label}
          >${this.label}${this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing}</span
        >
        ${
          this.readonly
            ? html`
                <div
                  class="control"
                  part="control"
                  role="img"
                  aria-label=${`${this.value} out of ${count}`}
                  aria-describedby=${describedBy}
                >
                  ${this.marks.map((mark) => this.renderMark(mark))}
                </div>
              `
            : html`
                <div
                  class="control"
                  part="control"
                  role="radiogroup"
                  aria-labelledby=${this.label ? this.ids.label : nothing}
                  aria-describedby=${describedBy}
                  aria-invalid=${invalid ? "true" : nothing}
                  aria-required=${this.required ? "true" : nothing}
                  aria-disabled=${this.isDisabled ? "true" : nothing}
                  @keydown=${this.onKeydown}
                >
                  ${this.marks.map((mark) => this.renderOption(mark))}
                </div>
              `
        }
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  private renderMark(mark: number) {
    const filled = mark <= this.value;
    const classes = `option${this.isDisabled ? " option--disabled" : ""} option--readonly`;

    return html`
      <label class=${classes}>
        <span class="visual">
          <svg part="star" class="star" viewBox="0 0 16 16" aria-hidden="true" ?hidden=${filled}>
            <path d=${STAR_PATH} fill="none" stroke="currentColor" stroke-width="1.2" />
          </svg>
          <svg
            part="star-fill"
            class="star-fill"
            viewBox="0 0 16 16"
            aria-hidden="true"
            ?hidden=${!filled}
          >
            <path d=${STAR_PATH} fill="currentColor" />
          </svg>
        </span>
      </label>
    `;
  }

  private renderOption(mark: number) {
    const classes = `option${this.isDisabled ? " option--disabled" : ""}`;

    return html`
      <label class=${classes}>
        <input
          class="native"
          type="radio"
          name=${this.ids.group}
          value=${String(mark)}
          .checked=${mark === this.value}
          ?disabled=${this.isDisabled}
          aria-label=${`${mark} star${mark === 1 ? "" : "s"}`}
          @click=${this.onStarClick}
          @change=${this.onChange}
        />
        <span class="visual">
          <svg
            part="star"
            class="star"
            viewBox="0 0 16 16"
            aria-hidden="true"
            ?hidden=${mark <= this.value}
          >
            <path d=${STAR_PATH} fill="none" stroke="currentColor" stroke-width="1.2" />
          </svg>
          <svg
            part="star-fill"
            class="star-fill"
            viewBox="0 0 16 16"
            aria-hidden="true"
            ?hidden=${mark > this.value}
          >
            <path d=${STAR_PATH} fill="currentColor" />
          </svg>
        </span>
      </label>
    `;
  }

  private onStarClick = (event: MouseEvent): void => {
    if (this.isDisabled || this.readonly) return;
    const input = event.currentTarget as HTMLInputElement;
    const mark = Number(input.value);

    if (mark === this.value && this.allowClear && !this.required) {
      event.preventDefault();
      input.checked = false;
      this.clearing = true;
      queueMicrotask(() => {
        this.clearing = false;
      });
      this.setValue(0);
      return;
    }

    this.setValue(mark);
  };

  private onChange = (event: Event): void => {
    event.stopPropagation();
    if (this.clearing) return;
    const mark = Number((event.target as HTMLInputElement).value);
    if (mark !== this.value) this.setValue(mark);
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || this.readonly) return;
    const target = event.target as HTMLInputElement;
    if (!target || target.type !== "radio") return;

    const count = this.starCount;
    if (count === 0) return;
    const current = this.value >= 1 && this.value <= count ? this.value : Number(target.value);

    let next = current;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = current >= count ? 1 : current + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = current <= 1 ? count : current - 1;
        break;
      case "Home":
        next = 1;
        break;
      case "End":
        next = count;
        break;
      case " ":
        next = Number(target.value);
        break;
      default:
        return;
    }

    event.preventDefault();
    this.setValue(next);
    this.radioEls()[next - 1]?.focus();
  };

  private radioEls(): HTMLInputElement[] {
    return Array.from(this.renderRoot.querySelectorAll<HTMLInputElement>(".native"));
  }

  private setValue(next: number): void {
    if (next === this.value) return;
    this.value = next;
    this.sync();
    this.emit("change", { value: next });
  }

  private sync(): void {
    if (!this.internals) return;
    // Zero means "no rating": nothing is submitted, like an unchecked radio.
    this.setFormValue(this.value > 0 ? String(this.value) : null);

    const anchor = this.renderRoot.querySelector<HTMLInputElement>(".native") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && this.value <= 0) {
      flags.valueMissing = true;
      message = "Please choose a rating.";
    }

    const custom = this.customValidity || this.error;
    if (custom) {
      flags.customError = true;
      message = custom;
    }

    this.setValidity(flags, message, anchor);
  }

  protected override updated(): void {
    this.sync();
  }

  formResetCallback(): void {
    this.value = Number(this.getAttribute("value") ?? "0") || 0;
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = Number(state) || 0;
  }
}

defineElement("anga-rating", AngaRating);
