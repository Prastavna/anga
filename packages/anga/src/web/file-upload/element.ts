import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { controlStyles } from "../shared/control-styles.ts";
import { fileUploadManifest } from "./manifest.ts";

const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** `2048` -> `"2 KB"`. Small and dependency-free on purpose. */
function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 || value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${UNITS[unit]}`;
}

/** Best-effort accept matching: extensions, exact MIME types and `type/*`. */
function matchesAccept(file: File, accept: string): boolean {
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    if (token.includes("/")) return type === token;
    return name.endsWith(`.${token}`);
  });
}

/**
 * A file picker with a drop zone and a removable file list.
 *
 * The element does not upload. It collects `File` objects, reports rejected
 * files and submits the selection as `FormData` through ElementInternals.
 */
export class AngaFileUpload extends AngaElement {
  static override formAssociated = true;
  static override manifest = fileUploadManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    name: { type: String, reflect: true },
    label: { type: String },
    hint: { type: String },
    error: { type: String },
    accept: { type: String },
    multiple: { type: Boolean, reflect: true },
    maxSize: { type: Number, attribute: "max-size" },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    size: { type: String, reflect: true },
    files: { type: Array, attribute: false },
    buttonLabel: { type: String, attribute: "button-label" },
    dropLabel: { type: String, attribute: "drop-label" },
  };

  declare name: string;
  declare label: string;
  declare hint: string;
  declare error: string;
  declare accept: string;
  declare multiple: boolean;
  declare maxSize: number;
  declare disabled: boolean;
  declare required: boolean;
  declare size: string;
  declare files: File[];
  declare buttonLabel: string;
  declare dropLabel: string;

  private readonly ids: { input: string; hint: string; error: string; list: string };
  private dragging = false;
  private defaultFiles: File[] = [];
  private defaultCaptured = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  constructor() {
    super();
    const id = nextId("anga-file-upload");
    this.ids = {
      input: id,
      hint: `${id}-hint`,
      error: `${id}-error`,
      list: `${id}-list`,
    };
    this.name = "";
    this.label = "";
    this.hint = "";
    this.error = "";
    this.accept = "";
    this.multiple = false;
    this.maxSize = 0;
    this.disabled = false;
    this.required = false;
    this.size = "md";
    this.files = [];
    this.buttonLabel = "Choose files";
    this.dropLabel = "or drop files here";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.defaultCaptured) {
      this.defaultFiles = [...(this.files ?? [])];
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

      .dropzone {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        padding-block: var(--anga-space-6, 1.5rem);
        padding-inline: var(--anga-space-4, 1rem);
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) dashed
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0rem);
        cursor: pointer;
        text-align: center;
        transition:
          border-color 120ms ease,
          background 120ms ease;
      }

      .dropzone:hover {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .dropzone[data-dragging] {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        background: var(--anga-color-bg-subtle, #f0f0f0);
      }

      .dropzone:focus-within {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, 2px);
      }

      .dropzone[data-invalid] {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .browse {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-space-3, 0.75rem);
        color: var(--anga-color-accent-fg, #fff);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        border-radius: var(--anga-radius-md, 0rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1.4;
      }

      .drop-label {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-1, 0.25rem);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .item {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        padding-block: var(--anga-space-1, 0.25rem);
        padding-inline: var(--anga-space-2, 0.5rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.929 0.013 264.5));
        border-radius: var(--anga-radius-sm, 0rem);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .name {
        flex: 1;
        min-inline-size: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .size {
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-variant-numeric: tabular-nums;
      }

      .remove {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inline-size: var(--anga-control-height-sm, 2rem);
        block-size: var(--anga-control-height-sm, 2rem);
        padding: 0;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        background: transparent;
        border: 0;
        border-radius: var(--anga-radius-sm, 0rem);
        cursor: pointer;
      }

      .remove:hover {
        color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      .remove svg {
        inline-size: 0.875rem;
        block-size: 0.875rem;
      }

      .empty {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      :host([size="sm"]) .dropzone {
        padding-block: var(--anga-space-4, 1rem);
      }

      :host([size="lg"]) .dropzone {
        padding-block: var(--anga-space-8, 2rem);
      }

      :host([disabled]) .dropzone,
      :host([data-anga-form-disabled]) .dropzone {
        cursor: not-allowed;
        opacity: 0.5;
      }

      [hidden] {
        display: none !important;
      }

      @media (forced-colors: active) {
        .dropzone {
          border: 1px dashed ButtonText;
        }
        .dropzone[data-dragging] {
          outline: 2px solid Highlight;
        }
        .browse {
          color: ButtonText;
          background: ButtonFace;
          border: 1px solid ButtonText;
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
    const files = this.files ?? [];

    return html`
      <div class="field" part="field">
        <label class="label" part="label" for=${this.ids.input} ?hidden=${!this.label}>
          ${this.label}${
            this.required ? html`<span class="required" aria-hidden="true"> *</span>` : nothing
          }
        </label>
        <label
          class="dropzone"
          part="dropzone"
          for=${this.ids.input}
          data-dragging=${this.dragging ? "true" : nothing}
          data-invalid=${invalid ? "true" : nothing}
          @dragenter=${this.onDragEnter}
          @dragover=${this.onDragOver}
          @dragleave=${this.onDragLeave}
          @drop=${this.onDrop}
        >
          <input
            class="visually-hidden"
            part="input"
            id=${this.ids.input}
            type="file"
            accept=${this.accept || nothing}
            ?multiple=${this.multiple}
            ?disabled=${this.isDisabled}
            aria-describedby=${describedBy}
            aria-invalid=${invalid ? "true" : nothing}
            aria-required=${this.required ? "true" : nothing}
            @change=${this.onInputChange}
          />
          <span class="browse" part="browse">${this.buttonLabel}</span>
          <span class="drop-label">${this.dropLabel}</span>
        </label>
        <ul class="list" part="list" id=${this.ids.list}>
          ${files.map(
            (file) => html`
              <li class="item" part="item">
                <span class="name" part="name">${file.name}</span>
                <span class="size" part="size">${formatSize(file.size)}</span>
                <button
                  class="remove"
                  part="remove"
                  type="button"
                  ?disabled=${this.isDisabled}
                  aria-label=${`Remove ${file.name}`}
                  @click=${() => this.removeFile(file)}
                >
                  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
                    <path
                      d="M3 3l6 6M9 3 3 9"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                    />
                  </svg>
                </button>
              </li>
            `,
          )}
        </ul>
        <div class="empty" part="empty" ?hidden=${files.length > 0}>No files selected</div>
        <div class="hint" part="hint" id=${this.ids.hint} ?hidden=${!this.hint}>${this.hint}</div>
        <div class="error" part="error" id=${this.ids.error} role="alert" ?hidden=${!this.error}>
          ${this.error}
        </div>
      </div>
    `;
  }

  private onInputChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    // Allow the same file to be chosen again after a remove.
    input.value = "";
  };

  private onDragEnter = (event: DragEvent): void => {
    if (this.isDisabled) return;
    event.preventDefault();
    this.setDragging(true);
  };

  private onDragOver = (event: DragEvent): void => {
    if (this.isDisabled) return;
    event.preventDefault();
    this.setDragging(true);
  };

  private onDragLeave = (event: DragEvent): void => {
    if (this.isDisabled) return;
    event.preventDefault();
    this.setDragging(false);
  };

  private onDrop = (event: DragEvent): void => {
    if (this.isDisabled) return;
    event.preventDefault();
    this.setDragging(false);
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  };

  private setDragging(dragging: boolean): void {
    if (this.dragging === dragging) return;
    this.dragging = dragging;
    this.requestUpdate();
  }

  private addFiles(incoming: File[]): void {
    if (this.isDisabled || incoming.length === 0) return;

    const candidates = this.multiple ? incoming : incoming.slice(0, 1);
    const accepted: File[] = [];

    for (const file of candidates) {
      if (!matchesAccept(file, this.accept)) {
        this.emit("reject", { file, reason: "type" as const });
        continue;
      }
      if (this.maxSize > 0 && file.size > this.maxSize) {
        this.emit("reject", { file, reason: "size" as const });
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length === 0) return;

    this.files = this.multiple ? [...this.files, ...accepted] : accepted;
    this.sync();
    this.emit("change", { files: this.files });
  }

  private removeFile(file: File): void {
    if (this.isDisabled) return;
    this.files = this.files.filter((item) => item !== file);
    this.sync();
    this.emit("remove", { file });
    this.emit("change", { files: this.files });
  }

  private sync(): void {
    if (!this.internals) return;

    const files = this.files ?? [];
    const data = new FormData();
    for (const file of files) data.append(this.name || "file", file);
    this.setFormValue(files.length > 0 ? data : null);

    const input = this.renderRoot.querySelector<HTMLInputElement>("input") ?? undefined;
    const flags: ValidityStateFlags = {};
    let message = "";

    if (this.required && files.length === 0) {
      flags.valueMissing = true;
      message = "Please select a file.";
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
  }

  formResetCallback(): void {
    this.files = [...this.defaultFiles];
    this.sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (state instanceof FormData) {
      this.files = [...state.values()].filter((value): value is File => value instanceof File);
    }
  }
}

defineElement("anga-file-upload", AngaFileUpload);
