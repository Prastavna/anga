import { css, html, nothing } from "lit";
import "../attachment/element.ts";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { promptInputManifest } from "./manifest.ts";

function hasSlotContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) return true;
    return node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim());
  });
}

/** `image/*,.pdf` matches a `image/png` file or a name ending in `.pdf`. */
function acceptsFile(accept: string, file: File): boolean {
  if (!accept) return true;
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  return tokens.some((token) => {
    if (token.startsWith(".")) return file.name.toLowerCase().endsWith(token);
    if (token.endsWith("/*")) return file.type.toLowerCase().startsWith(token.slice(0, -1));
    return file.type.toLowerCase() === token;
  });
}

/**
 * The composer.
 *
 * A labelled textarea that grows to `max-rows`, attachment chips above the
 * field, a send/stop control and paste/drop handling. It is a `role="group"`,
 * never a nested form, and it is transport-agnostic: the app listens for
 * `submit` and `stop` and owns the streaming state.
 */
export class AngaPromptInput extends AngaElement {
  static override manifest = promptInputManifest;
  static override shadowRootOptions: ShadowRootInit = { mode: "open", delegatesFocus: true };

  static override properties = {
    value: { type: String },
    placeholder: { type: String },
    status: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    maxRows: { type: Number, attribute: "max-rows", reflect: true },
    accept: { type: String },
    multiple: { type: Boolean, reflect: true },
    label: { type: String },
  };

  declare value: string;
  declare placeholder: string;
  declare status: "idle" | "submitting" | "streaming" | "error";
  declare disabled: boolean;
  declare maxRows: number;
  declare accept: string;
  declare multiple: boolean;
  declare label: string;

  private attachedFiles: File[] = [];
  private composing = false;
  private hasSendSlot = false;

  private get isDisabled(): boolean {
    return this.disabled || this.disabledByForm;
  }

  /** Attached files, in order. A copy so callers cannot mutate internal state. */
  get files(): File[] {
    return [...this.attachedFiles];
  }

  constructor() {
    super();
    this.value = "";
    this.placeholder = "";
    this.status = "idle";
    this.disabled = false;
    this.maxRows = 8;
    this.accept = "";
    this.multiple = true;
    this.label = "Message";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        inline-size: 100%;
      }

      .group {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: 100%;
        max-inline-size: var(--anga-chat-max-width, 48rem);
        margin-inline: auto;
      }

      .attachments {
        display: flex;
        flex-wrap: wrap;
        gap: var(--anga-space-2, 0.5rem);
      }

      .field {
        display: flex;
        padding: var(--anga-control-padding, 0.625rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
        transition:
          border-color var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease),
          box-shadow var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .field:focus-within {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
      }

      .field:has(textarea:focus-visible) {
        border-color: var(--anga-color-ring, oklch(0.548 0.085 267.5));
        box-shadow: 0 0 0 var(--anga-focus-ring-width, 2px)
          var(--anga-focus-ring-color, rgb(0 0 0 / 0.18));
      }

      :host([status="error"]) .field {
        border-color: var(--anga-color-danger, oklch(0.53 0.207 22.3));
      }

      :host([disabled]) .field,
      :host([data-anga-form-disabled]) .field {
        background: color-mix(in oklab, var(--anga-color-bg, #fff) 70%, currentColor 6%);
      }

      :host([data-dragover]) .field {
        border-color: var(--anga-color-accent, currentColor);
        border-style: dashed;
      }

      textarea {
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
        line-height: 1.5;
        outline: none;
        resize: none;
      }

      textarea::placeholder {
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        opacity: 1;
      }

      textarea:disabled {
        cursor: not-allowed;
        -webkit-text-fill-color: currentColor;
        opacity: 0.5;
      }

      .footer {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--anga-space-2, 0.5rem);
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        min-inline-size: 0;
      }

      .send {
        display: flex;
        flex: none;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      .attach {
        display: inline-grid;
        place-items: center;
        inline-size: 2rem;
        block-size: 2rem;
        padding: 0;
        border: 0;
        border-radius: var(--anga-radius-md, 0);
        background: transparent;
        color: var(--anga-color-fg-muted, currentColor);
        cursor: pointer;
      }

      .attach:hover:not(:disabled) {
        background: color-mix(in oklab, currentColor 10%, transparent);
        color: var(--anga-color-fg, currentColor);
      }

      .attach:disabled {
        cursor: not-allowed;
        opacity: 0.45;
      }

      .attach svg {
        inline-size: 1.125rem;
        block-size: 1.125rem;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--anga-space-2, 0.5rem);
        min-block-size: 2rem;
        padding-inline: var(--anga-space-3, 0.75rem);
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-accent-fg, oklch(1 0 0));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        font-weight: 500;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
      }

      .button:hover:not(:disabled) {
        background: color-mix(
          in oklab,
          var(--anga-color-accent, oklch(0.289 0.062 263.9)) 90%,
          transparent
        );
      }

      .button:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }

      .button--stop {
        border-color: var(--anga-color-border-strong, currentColor);
        background: var(--anga-color-bg, #fff);
        color: var(--anga-color-fg, CanvasText);
      }

      .button--stop:hover:not(:disabled) {
        background: color-mix(in oklab, currentColor 8%, transparent);
      }

      .button:focus-visible,
      .attach:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: 1px;
      }

      .spinner {
        inline-size: 0.875rem;
        block-size: 0.875rem;
        border: 2px solid currentColor;
        border-block-start-color: transparent;
        border-radius: 50%;
        animation: anga-prompt-spin var(--anga-duration-slower, 700ms)
          var(--anga-ease-linear, linear) infinite;
      }

      @keyframes anga-prompt-spin {
        to {
          transform: rotate(360deg);
        }
      }

      .file-input {
        display: none;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  /** Add files programmatically. Applies `accept` and `multiple`. */
  addFiles(files: Iterable<File>): void {
    if (this.isDisabled) return;
    const incoming = Array.from(files).filter((file) => acceptsFile(this.accept, file));
    if (incoming.length === 0) return;

    if (!this.multiple) {
      this.attachedFiles = incoming.slice(0, 1);
      this.requestUpdate();
      return;
    }

    const merged = [...this.attachedFiles];
    for (const file of incoming) {
      const duplicate = merged.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );
      if (!duplicate) merged.push(file);
    }
    this.attachedFiles = merged;
    this.requestUpdate();
  }

  /** Clear the text and every attachment. Emits `change` with an empty value. */
  clear(): void {
    this.value = "";
    this.attachedFiles = [];
    this.emit("change", { value: "" });
    this.requestUpdate();
  }

  private get canSubmit(): boolean {
    return (
      !this.isDisabled &&
      this.status !== "submitting" &&
      this.status !== "streaming" &&
      (this.value.trim().length > 0 || this.attachedFiles.length > 0)
    );
  }

  private onSendSlotChange = (event: Event): void => {
    const next = hasSlotContent(event.target as HTMLSlotElement);
    if (next === this.hasSendSlot) return;
    this.hasSendSlot = next;
    this.requestUpdate();
  };

  private onInput = (event: Event): void => {
    const textarea = event.target as HTMLTextAreaElement;
    this.value = textarea.value;
    this.emit("change", { value: this.value });
    this.resize();
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter during composition belongs to the IME, not to the composer.
    if (event.isComposing || this.composing) return;
    if (!this.canSubmit) return;
    event.preventDefault();
    this.submit();
  };

  private onPaste = (event: ClipboardEvent): void => {
    const files = event.clipboardData?.files;
    if (!files || files.length === 0) return;
    event.preventDefault();
    this.addFiles(files);
  };

  private onDragOver = (event: DragEvent): void => {
    event.preventDefault();
    if (this.isDisabled) return;
    this.toggleAttribute("data-dragover", true);
  };

  private onDragLeave = (): void => {
    this.toggleAttribute("data-dragover", false);
  };

  private onDrop = (event: DragEvent): void => {
    this.toggleAttribute("data-dragover", false);
    // Always stop the browser from opening the dropped file.
    event.preventDefault();
    if (this.isDisabled) return;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) this.addFiles(files);
  };

  private onCompositionStart = (): void => {
    this.composing = true;
  };

  private onCompositionEnd = (): void => {
    this.composing = false;
  };

  private onFileChange = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    if (input.files) this.addFiles(input.files);
    // Reset so choosing the same file again fires change.
    input.value = "";
  };

  private openFilePicker = (): void => {
    if (this.isDisabled) return;
    this.renderRoot.querySelector<HTMLInputElement>(".file-input")?.click();
  };

  private onAttachmentRemove = (file: File): void => {
    this.attachedFiles = this.attachedFiles.filter((existing) => existing !== file);
    this.requestUpdate();
  };

  private submit = (): void => {
    if (!this.canSubmit) return;
    const text = this.value.trim();
    const files = [...this.attachedFiles];

    this.emit("submit", { text, files });

    // The composer clears after a send; the submit detail carries everything the
    // app needs for an optimistic turn. Set the value back on error.
    this.value = "";
    this.attachedFiles = [];
    this.emit("change", { value: "" });
    this.requestUpdate();
  };

  private stop = (): void => {
    this.emit("stop", { value: this.value });
  };

  private onDefaultClick = (): void => {
    if (this.status === "streaming") this.stop();
    else this.submit();
  };

  private resize = (): void => {
    if (typeof window === "undefined") return;
    const textarea = this.renderRoot.querySelector<HTMLTextAreaElement>("textarea");
    if (!textarea) return;

    textarea.style.height = "auto";
    const maxRows = this.maxRows > 0 ? this.maxRows : 8;
    const computed = getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(computed.lineHeight);
    const fontSize = Number.parseFloat(computed.fontSize) || 14;
    const line = Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : fontSize * 1.5;
    const maxHeight = line * maxRows;
    const next = textarea.scrollHeight;

    textarea.style.height = next > 0 ? `${Math.min(next, maxHeight)}px` : "";
    textarea.style.overflowY = next > maxHeight ? "auto" : "hidden";
  };

  protected override updated(): void {
    this.resize();
  }

  override render() {
    const streaming = this.status === "streaming";
    const sending = this.status === "submitting";
    const invalid = this.status === "error";
    const label = this.label || "Message";
    const sendDisabled = this.isDisabled || sending || (!streaming && !this.canSubmit);
    const buttonLabel = streaming ? "Stop generating" : sending ? "Sending" : "Send message";

    return html`
      <div
        class="group"
        part="group"
        role="group"
        aria-label=${label}
        aria-busy=${streaming || sending ? "true" : nothing}
        @dragover=${this.onDragOver}
        @dragleave=${this.onDragLeave}
        @drop=${this.onDrop}
      >
        <div class="attachments" part="attachments" ?hidden=${this.attachedFiles.length === 0}>
          ${this.attachedFiles.map(
            (file) => html`
              <anga-attachment
                name=${file.name}
                .size=${file.size}
                .type=${file.type}
                status="done"
                removable
                @remove=${() => this.onAttachmentRemove(file)}
              ></anga-attachment>
            `,
          )}
        </div>

        <div class="field" part="field">
          <textarea
            part="textarea"
            .value=${this.value ?? ""}
            rows="1"
            placeholder=${this.placeholder || nothing}
            aria-label=${label}
            aria-invalid=${invalid ? "true" : nothing}
            style=${`max-block-size: ${(this.maxRows > 0 ? this.maxRows : 8) * 1.5}em`}
            ?disabled=${this.isDisabled}
            @input=${this.onInput}
            @keydown=${this.onKeyDown}
            @paste=${this.onPaste}
            @compositionstart=${this.onCompositionStart}
            @compositionend=${this.onCompositionEnd}
          ></textarea>
        </div>

        <div class="footer">
          <div class="actions" part="actions">
            <button
              class="attach"
              part="attach"
              type="button"
              aria-label=${message("attachFiles")}
              ?disabled=${this.isDisabled}
              @click=${this.openFilePicker}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 1 1 5.7 5.7l-9.2 9.2a2 2 0 1 1-2.8-2.8l8.5-8.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <slot name="actions"></slot>
          </div>

          <div class="send" part="send">
            <slot name="send" @slotchange=${this.onSendSlotChange}></slot>
            ${
              !this.hasSendSlot
                ? html`<button
                    class="button ${streaming ? "button--stop" : ""}"
                    part="button"
                    type="button"
                    aria-label=${buttonLabel}
                    ?disabled=${sendDisabled}
                    @click=${this.onDefaultClick}
                  >
                    ${sending ? html`<span class="spinner" aria-hidden="true"></span>` : nothing}
                    ${streaming ? "Stop" : "Send"}
                  </button>`
                : nothing
            }
          </div>
        </div>

        <input
          class="file-input"
          type="file"
          accept=${this.accept || nothing}
          ?multiple=${this.multiple}
          @change=${this.onFileChange}
        />
      </div>
    `;
  }
}

defineElement("anga-prompt-input", AngaPromptInput);
