import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { attachmentManifest } from "./manifest.ts";

const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** `128000` -> `"125 KB"`. Small and dependency-free on purpose. */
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

/** `report.pdf` or `application/pdf` -> `"PDF"`. */
function badgeFor(name: string, type: string): string {
  const fromName = name.includes(".") ? name.split(".").pop() : "";
  const fromType = type.includes("/") ? type.split("/").pop() : type;
  return (fromName || fromType || "file").slice(0, 4).toUpperCase();
}

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * A file chip.
 *
 * The element owns the media fallback, the metadata line, the progress bar and
 * the remove/retry buttons. It does not upload: the app listens for `remove`
 * and `retry` and drives `status` and `progress`.
 */
export class AngaAttachment extends AngaElement {
  static override manifest = attachmentManifest;

  static override properties = {
    name: { type: String },
    size: { type: Number },
    type: { type: String },
    src: { type: String },
    status: { type: String, reflect: true },
    progress: { type: Number, reflect: true },
    removable: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare size: number;
  declare type: string;
  declare src: string;
  declare status: "uploading" | "done" | "error";
  declare progress: number;
  declare removable: boolean;

  constructor() {
    super();
    this.name = "";
    this.size = 0;
    this.type = "";
    this.src = "";
    this.status = "done";
    this.progress = 0;
    this.removable = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
        max-inline-size: 100%;
      }

      .attachment {
        display: flex;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
        max-inline-size: 100%;
        padding: var(--anga-space-2, 0.5rem) var(--anga-space-3, 0.75rem);
        border: var(--anga-border-width, 1px) solid var(--anga-color-border, currentColor);
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg-subtle, Canvas);
        color: var(--anga-color-fg, CanvasText);
      }

      :host([status="error"]) .attachment {
        border-color: var(--anga-color-danger, currentColor);
      }

      .media {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: 2.25rem;
        block-size: 2.25rem;
        overflow: hidden;
        border-radius: var(--anga-radius-md, 0);
        background: color-mix(in oklab, var(--anga-color-bg-subtle, #fff) 55%, currentColor 12%);
      }

      .media img {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      .badge {
        font-size: var(--anga-font-size-xs, 0.6875rem);
        font-weight: 700;
        letter-spacing: 0.04em;
      }

      .meta {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.125rem;
        min-inline-size: 0;
      }

      .name {
        overflow: hidden;
        font-size: var(--anga-font-size-sm, 0.8125rem);
        font-weight: 500;
        line-height: 1.25;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .detail {
        overflow: hidden;
        color: var(--anga-color-fg-muted, currentColor);
        font-size: var(--anga-font-size-xs, 0.6875rem);
        line-height: 1.25;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .progress {
        display: block;
        block-size: 0.25rem;
        margin-block-start: 0.125rem;
        overflow: hidden;
        border-radius: var(--anga-radius-pill, 999px);
        background: color-mix(in oklab, currentColor 16%, transparent);
      }

      .bar {
        display: block;
        block-size: 100%;
        background: var(--anga-color-accent, currentColor);
        transition: inline-size var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      .actions {
        display: flex;
        flex: none;
        align-items: center;
        gap: var(--anga-space-2, 0.5rem);
      }

      .actions button {
        display: inline-grid;
        place-items: center;
        padding: 0.25rem;
        border: 0;
        border-radius: var(--anga-radius-sm, 0);
        background: transparent;
        color: var(--anga-color-fg-muted, currentColor);
        font: inherit;
        font-size: var(--anga-font-size-xs, 0.6875rem);
        font-weight: 600;
        line-height: 1;
        cursor: pointer;
      }

      .actions button:hover {
        background: color-mix(in oklab, currentColor 10%, transparent);
      }

      .actions .retry {
        color: var(--anga-color-danger, currentColor);
      }

      .actions button:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: 1px;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  private onRemove = (): void => {
    this.emit("remove", { name: this.name });
  };

  private onRetry = (): void => {
    this.emit("retry", { name: this.name });
  };

  override render() {
    const uploading = this.status === "uploading";
    const errored = this.status === "error";
    const progress = clampProgress(this.progress);
    const size = formatSize(this.size);
    const detail = [this.type, size].filter(Boolean).join(" · ");
    const label = this.name || message("attachment");

    return html`
      <div class="attachment" role="group" aria-label=${label}>
        <div class="media" part="media">
          ${
            this.src
              ? html`<img src=${this.src} alt="" />`
              : html`<span class="badge" aria-hidden="true"
                  >${badgeFor(this.name, this.type)}</span
                >`
          }
        </div>

        <div class="meta" part="meta">
          <span class="name">${label}</span>
          ${detail ? html`<span class="detail">${detail}</span>` : nothing}
          <span
            class="progress"
            part="progress"
            ?hidden=${!uploading}
            role=${uploading ? "progressbar" : nothing}
            aria-label=${uploading ? message("uploadProgress", { label }) : nothing}
            aria-valuemin=${uploading ? "0" : nothing}
            aria-valuemax=${uploading ? "100" : nothing}
            aria-valuenow=${uploading && progress > 0 ? String(progress) : nothing}
          >
            <span class="bar" style=${`inline-size: ${progress}%`}></span>
          </span>
        </div>

        <div class="actions" part="actions">
          ${
            errored
              ? html`<button
                  class="retry"
                  type="button"
                  aria-label=${message("retryItem", { label })}
                  @click=${this.onRetry}
                >
                  ${message("retry")}
                </button>`
              : nothing
          }
          ${
            this.removable
              ? html`<button
                  class="remove"
                  type="button"
                  aria-label=${message("removeItem", { label })}
                  @click=${this.onRemove}
                >
                  ${message("remove")}
                </button>`
              : nothing
          }
        </div>
      </div>
    `;
  }
}

defineElement("anga-attachment", AngaAttachment);
