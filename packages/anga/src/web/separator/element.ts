import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { slotHasContent } from "../../core/slots.ts";
import { separatorManifest } from "./manifest.ts";

/** A horizontal or vertical rule with an optional inline label. */
export class AngaSeparator extends AngaElement {
  static override manifest = separatorManifest;

  static override properties = {
    orientation: { type: String, reflect: true },
    decorative: { type: Boolean, reflect: true },
    label: { type: String },
  };

  declare orientation: string;
  declare decorative: boolean;
  declare label: string;

  private hasLabelContent = false;

  constructor() {
    super();
    this.orientation = "horizontal";
    this.decorative = true;
    this.label = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      :host([orientation="vertical"]) {
        display: inline-block;
        align-self: stretch;
        block-size: 100%;
      }

      .root {
        display: flex;
        align-items: center;
        gap: var(--anga-space-3, 0.75rem);
        inline-size: 100%;
        block-size: var(--anga-border-width, 1px);
      }

      :host([orientation="vertical"]) .root {
        inline-size: var(--anga-border-width, 1px);
        block-size: 100%;
        min-block-size: 1.5rem;
        flex-direction: column;
      }

      .line,
      .trailing {
        flex: 1;
        block-size: var(--anga-border-width, 1px);
        background: var(--anga-color-border, oklch(0.891 0.016 266.3));
      }

      :host([orientation="vertical"]) .line,
      :host([orientation="vertical"]) .trailing {
        inline-size: var(--anga-border-width, 1px);
        block-size: auto;
        align-self: stretch;
      }

      .trailing[hidden] {
        display: none;
      }

      .label {
        flex: none;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
        white-space: nowrap;
      }

      :host([orientation="vertical"]) .label {
        display: none;
      }

      .label[hidden] {
        display: none;
      }
    `,
  ];

  override willUpdate(): void {
    this.hasLabelContent = slotHasContent(this);
  }

  override render() {
    const decorative = this.decorative;
    const hasLabel =
      this.orientation !== "vertical" && (Boolean(this.label) || this.hasLabelContent);

    return html`
      <div
        part="root"
        class="root"
        role=${decorative ? "none" : "separator"}
        aria-orientation=${decorative ? nothing : this.orientation}
      >
        <span part="line" class="line"></span>
        <span part="label" class="label" ?hidden=${!hasLabel}>
          ${this.label || nothing}<slot @slotchange=${this.onSlot}></slot>
        </span>
        <span part="trailing" class="trailing" ?hidden=${!hasLabel}></span>
      </div>
    `;
  }

  private onSlot = (event: Event) => {
    const slot = event.target as HTMLSlotElement;
    this.hasLabelContent = slot.assignedNodes({ flatten: true }).length > 0;
    this.requestUpdate();
  };
}

defineElement("anga-separator", AngaSeparator);
