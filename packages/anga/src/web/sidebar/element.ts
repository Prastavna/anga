import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { sidebarManifest } from "./manifest.ts";

/** A collapsible side panel. */
export class AngaSidebar extends AngaElement {
  static override manifest = sidebarManifest;

  static override properties = {
    collapsed: { type: Boolean, reflect: true },
    collapsible: { type: String, reflect: true },
    side: { type: String, reflect: true },
    sticky: { type: Boolean, reflect: true },
    label: { type: String },
    toggleLabel: { type: String, attribute: "toggle-label" },
  };

  declare collapsed: boolean;
  declare collapsible: string;
  declare side: string;
  declare sticky: boolean;
  declare label: string;
  declare toggleLabel: string;

  private hasHeader = false;
  private hasFooter = false;

  constructor() {
    super();
    this.collapsed = false;
    this.collapsible = "icon";
    this.side = "left";
    this.sticky = false;
    this.label = "Sidebar";
    this.toggleLabel = message("toggleSidebar");
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: flex;
        flex-direction: column;
        gap: var(--anga-space-2, 0.5rem);
        inline-size: var(--anga-sidebar-width, 16rem);
        block-size: 100%;
        padding: var(--anga-space-3, 0.75rem);
        overflow: hidden;
        background: var(--anga-color-bg, oklch(1 0 0));
        border-inline-end: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        transition: inline-size var(--anga-duration-medium, 160ms) var(--anga-ease-standard, ease);
      }

      :host([side="right"]) .root {
        border-inline-end: 0;
        border-inline-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      :host([sticky]) .root {
        position: sticky;
        inset-block-start: 0;
        max-block-size: 100dvh;
      }

      :host([collapsed][collapsible="icon"]) .root {
        inline-size: var(--anga-sidebar-width-collapsed, 3.5rem);
      }

      :host([collapsed][collapsible="offcanvas"]) .root {
        inline-size: var(--anga-sidebar-toggle-width, 2.25rem);
        padding-inline: var(--anga-space-1, 0.25rem);
      }

      .header,
      .content,
      .footer {
        min-inline-size: 0;
      }

      .content {
        flex: 1;
        overflow: auto;
      }

      .header[hidden],
      .footer[hidden] {
        display: none;
      }

      .toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        align-self: flex-end;
        inline-size: 1.75rem;
        block-size: 1.75rem;
        padding: 0;
        flex: none;
        background: transparent;
        color: inherit;
        border: var(--anga-border-width, 1px) solid transparent;
        border-radius: var(--anga-radius-sm, 0);
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
      }

      .toggle:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .toggle[hidden] {
        display: none;
      }

      :host([side="right"]) .toggle {
        align-self: flex-start;
      }

      svg {
        inline-size: 0.875rem;
        block-size: 0.875rem;
      }
    `,
  ];

  override willUpdate(): void {
    this.hasHeader = slotHasContent(this, "header");
    this.hasFooter = slotHasContent(this, "footer");
  }

  override render() {
    const offcanvas = this.collapsed && this.collapsible === "offcanvas";
    return html`
      <aside part="root" class="root" aria-label=${this.label || "Sidebar"}>
        <button
          part="toggle"
          class="toggle"
          type="button"
          ?hidden=${this.collapsible === "none"}
          aria-expanded=${String(!this.collapsed)}
          aria-label=${this.toggleLabel}
          @click=${this.onToggle}
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d=${
                this.side === "right"
                  ? this.collapsed
                    ? "M6 3l5 5-5 5"
                    : "M10 3L5 8l5 5"
                  : this.collapsed
                    ? "M10 3L5 8l5 5"
                    : "M6 3l5 5-5 5"
              }
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <div part="header" class="header" ?hidden=${!this.hasHeader || offcanvas}>
          <slot name="header"></slot>
        </div>
        <div part="content" class="content" ?hidden=${offcanvas}>
          <slot></slot>
        </div>
        <div part="footer" class="footer" ?hidden=${!this.hasFooter || offcanvas}>
          <slot name="footer"></slot>
        </div>
      </aside>
    `;
  }

  private onToggle = (): void => {
    this.collapsed = !this.collapsed;
    this.emit("toggle", { collapsed: this.collapsed });
  };
}

defineElement("anga-sidebar", AngaSidebar);
