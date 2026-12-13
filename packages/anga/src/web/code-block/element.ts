import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { codeBlockManifest } from "./manifest.ts";

/**
 * A code surface.
 *
 * The element owns the header, the focusable scroll region and the copy
 * attempt. It does not highlight: the app can slot highlighted markup or use
 * the plain `code` prop.
 */
export class AngaCodeBlock extends AngaElement {
  static override manifest = codeBlockManifest;

  static override properties = {
    code: { type: String },
    language: { type: String },
    filename: { type: String },
    label: { type: String },
    copyable: { type: Boolean, reflect: true },
    wrap: { type: Boolean, reflect: true },
    copyLabel: { type: String, attribute: "copy-label" },
    copiedLabel: { type: String, attribute: "copied-label" },
  };

  declare code: string;
  declare language: string;
  declare filename: string;
  declare label: string;
  declare copyable: boolean;
  declare wrap: boolean;
  declare copyLabel: string;
  declare copiedLabel: string;

  private copied = false;
  private copyTimer: number | undefined;

  constructor() {
    super();
    this.code = "";
    this.language = "";
    this.filename = "";
    this.label = "";
    this.copyable = true;
    this.wrap = false;
    this.copyLabel = message("copy");
    this.copiedLabel = message("copied");
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        overflow: clip;
        border: var(--anga-border-width, 1px) solid
          var(--anga-code-border, var(--anga-color-border, currentColor));
        border-radius: var(--anga-code-radius, var(--anga-radius-md, 0));
        background: var(--anga-code-bg, Canvas);
        color: var(--anga-color-fg, CanvasText);
      }

      .header {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        border-block-end: var(--anga-border-width, 1px) solid
          var(--anga-code-border, var(--anga-color-border, currentColor));
        background: var(--anga-code-header-bg, var(--anga-color-bg-subtle, transparent));
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .filename {
        overflow: hidden;
        font-weight: 500;
        line-height: 1.2;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .language {
        color: var(--anga-color-fg-muted, currentColor);
        font-size: var(--anga-font-size-sm, 0.875rem);
        letter-spacing: 0.04em;
        line-height: 1.2;
        text-transform: uppercase;
      }

      .actions {
        display: flex;
        flex: none;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        margin-inline-start: auto;
      }

      .copy {
        padding: 0.25rem 0.5rem;
        border: var(--anga-border-width, 1px) solid
          var(--anga-code-border, var(--anga-color-border, currentColor));
        border-radius: var(--anga-radius-md, 0);
        background: transparent;
        color: var(--anga-color-fg, currentColor);
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.2;
        cursor: pointer;
      }

      .copy:hover {
        background: color-mix(in oklab, currentColor 8%, transparent);
      }

      .copy:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: 1px;
      }

      .pre {
        margin: 0;
        padding: var(--anga-code-padding, var(--anga-space-3, 0.75rem));
        overflow: auto;
        background: var(--anga-code-bg, Canvas);
        color: var(--anga-code-fg, CanvasText);
        tab-size: 2;
      }

      .pre:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: -2px;
      }

      .code {
        display: block;
        margin: 0;
        font-family: var(--anga-font-mono, ui-monospace, SFMono-Regular, monospace);
        font-size: var(--anga-font-size-sm, 0.875rem);
        line-height: 1.6;
        white-space: pre;
      }

      :host([wrap]) .code {
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private get resolvedLabel(): string {
    return this.label || this.filename || this.language || "Code";
  }

  private get codeText(): string {
    if (this.code) return this.code;
    const slot = this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])");
    const nodes = slot?.assignedNodes({ flatten: true }) ?? [];
    return nodes.map((node) => node.textContent ?? "").join("");
  }

  private onCopy = async (): Promise<void> => {
    const code = this.codeText;
    let copied = false;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }

    this.emit("copy", { code, copied });
    if (!copied) return;

    this.copied = true;
    this.requestUpdate();
    if (typeof window !== "undefined") {
      window.clearTimeout(this.copyTimer);
      this.copyTimer = window.setTimeout(() => {
        this.copied = false;
        this.requestUpdate();
      }, 2000);
    }
  };

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof window !== "undefined") window.clearTimeout(this.copyTimer);
  }

  override render() {
    const copyAria = `${this.copyLabel} code${this.filename ? ` from ${this.filename}` : ""}`;

    return html`
      <div class="root" part="root" role="group" aria-label=${this.resolvedLabel}>
        <div class="header" part="header">
          <span class="filename" part="filename" ?hidden=${!this.filename}> ${this.filename} </span>
          <span class="language" part="language" ?hidden=${!this.language}> ${this.language} </span>
          <div class="actions" part="actions">
            <slot name="actions"></slot>
            ${
              this.copyable
                ? html`<button
                    class="copy"
                    part="copy"
                    type="button"
                    aria-label=${copyAria}
                    @click=${this.onCopy}
                  >
                    ${this.copied ? this.copiedLabel : this.copyLabel}
                  </button>`
                : nothing
            }
          </div>
        </div>

        <pre class="pre" part="pre" tabindex="0"><code class="code" part="code">${
          this.code ? this.code : html`<slot></slot>`
        }</code></pre>

        <span class="visually-hidden" role="status" aria-live="polite"
          >${this.copied ? "Copied to clipboard." : ""}</span
        >
      </div>
    `;
  }
}

defineElement("anga-code-block", AngaCodeBlock);
