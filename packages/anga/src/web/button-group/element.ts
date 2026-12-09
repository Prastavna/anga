import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { buttonGroupManifest } from "./manifest.ts";

/**
 * A group of buttons.
 *
 * The group is layout only: it labels the native buttons for assistive
 * technology and, when attached, removes the seams between them. Buttons stay
 * real `anga-button` elements with their own behaviour and form semantics.
 */
export class AngaButtonGroup extends AngaElement {
  static override manifest = buttonGroupManifest;

  static override properties = {
    orientation: { type: String, reflect: true },
    label: { type: String },
    attached: { type: Boolean, reflect: true },
  };

  declare orientation: string;
  declare label: string;
  declare attached: boolean;

  constructor() {
    super();
    this.orientation = "horizontal";
    this.label = "Actions";
    this.attached = true;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-button-group-radius: var(--anga-radius-md, 0);

        display: inline-block;
      }

      .root {
        display: inline-flex;
        flex-direction: row;
        align-items: stretch;
        gap: var(--anga-space-2, 0.5rem);
      }

      :host([orientation="vertical"]) .root {
        flex-direction: column;
        align-items: stretch;
      }

      /* The inner native button reads this token, so the host is the seam
         between neighbouring buttons. */
      ::slotted(anga-button) {
        --anga-radius-md: 0;
      }

      :host([attached]) ::slotted(anga-button:first-child),
      :host([attached]) ::slotted(anga-button:last-child) {
        --anga-radius-md: var(--anga-button-group-radius);
      }

      :host([attached]) .root {
        gap: 0;
      }

      :host([attached]) ::slotted(anga-button:not(:first-child)) {
        margin-inline-start: calc(-1 * var(--anga-border-width, 1px));
      }

      :host([attached][orientation="vertical"]) ::slotted(anga-button:not(:first-child)) {
        margin-inline-start: 0;
        margin-block-start: calc(-1 * var(--anga-border-width, 1px));
      }
    `,
  ];

  override render() {
    return html`
      <div
        part="root"
        class="root ${this.attached ? "attached" : ""}"
        role="group"
        aria-label=${this.label || nothing}
        aria-orientation=${this.orientation}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-button-group", AngaButtonGroup);
