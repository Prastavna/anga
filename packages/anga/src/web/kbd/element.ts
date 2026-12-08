import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { kbdManifest } from "./manifest.ts";

/** A keyboard key. Static, so it is not focusable. */
export class AngaKbd extends AngaElement {
  static override manifest = kbdManifest;

  static override properties = {
    size: { type: String, reflect: true },
    variant: { type: String, reflect: true },
  };

  declare size: string;
  declare variant: string;

  constructor() {
    super();
    this.size = "md";
    this.variant = "default";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: inline-block;
        vertical-align: middle;
      }

      .kbd {
        display: inline-block;
        padding-block: 0.125rem;
        padding-inline: var(--anga-space-2, 0.5rem);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0);
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
        color: var(--anga-color-fg, oklch(0.251 0.05 265));
        font-family: var(--anga-font-mono, ui-monospace, monospace);
        font-size: var(--anga-font-size-xs, 0.75rem);
        line-height: 1.4;
        white-space: nowrap;
      }

      :host([size="sm"]) .kbd {
        padding-block: 0.0625rem;
        padding-inline: var(--anga-space-1, 0.25rem);
        font-size: 0.6875rem;
      }

      :host([variant="outline"]) .kbd {
        background: transparent;
      }
    `,
  ];

  override render() {
    return html` <kbd part="kbd" class="kbd"><slot></slot></kbd> `;
  }
}

defineElement("anga-kbd", AngaKbd);
