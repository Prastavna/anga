import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { renderIcon } from "../../core/icon-render.ts";
import { resolveIcon } from "../../core/icons.ts";
import { baseStyles } from "../../core/styles.ts";
import { iconManifest } from "./manifest.ts";

/**
 * An inline SVG icon from the ANGA registry.
 *
 * The icon is decorative by default. A visible label on the parent control is
 * the accessible name; pass `label` only when the icon carries meaning alone.
 */
export class AngaIcon extends AngaElement {
  static override manifest = iconManifest;

  static override properties = {
    name: { type: String, reflect: true },
    label: { type: String },
    size: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    mirror: { type: Boolean, reflect: true },
  };

  declare name: string;
  declare label: string;
  declare size: string;
  declare variant: string;
  declare mirror: boolean;

  private warned = "";

  constructor() {
    super();
    this.name = "";
    this.label = "";
    this.size = "md";
    this.variant = "outline";
    this.mirror = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        --anga-icon-size: 1rem;

        display: inline-flex;
        inline-size: var(--anga-icon-size, 1rem);
        block-size: var(--anga-icon-size, 1rem);
        flex: none;
        vertical-align: middle;
        color: var(--anga-icon-color, currentColor);
      }

      :host([size="sm"]) {
        --anga-icon-size: 0.875rem;
      }

      :host([size="md"]) {
        --anga-icon-size: 1rem;
      }

      :host([size="lg"]) {
        --anga-icon-size: 1.25rem;
      }

      :host([size="xl"]) {
        --anga-icon-size: 1.5rem;
      }

      .icon {
        display: inline-flex;
        inline-size: 100%;
        block-size: 100%;
      }

      svg {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        stroke-width: var(--anga-icon-stroke-width, 2);
      }

      :host([mirror]) .icon {
        transform: scaleX(-1);
      }

      ::slotted(svg) {
        display: block;
        inline-size: 100%;
        block-size: 100%;
      }

      @media (forced-colors: active) {
        :host {
          color: CanvasText;
        }
      }
    `,
  ];

  override render() {
    const icon = resolveIcon(this.name, this.variant);
    const labelled = Boolean(this.label);

    return html`<span
      class="icon"
      part="icon"
      role=${labelled ? "img" : nothing}
      aria-label=${labelled ? this.label : nothing}
      aria-hidden=${labelled ? nothing : "true"}
    >
      ${icon ? renderIcon(icon, { part: "svg" }) : html`<slot></slot>`}
    </span>`;
  }

  override updated(): void {
    const missing = Boolean(this.name) && !resolveIcon(this.name, this.variant);
    this.toggleAttribute("data-missing", missing);

    if (missing && this.warned !== this.name) {
      this.warned = this.name;
      console.warn(
        `[anga-icon] "${this.name}" is not registered. Register it with registerIcon() or import its category from @prastavna/icons.`,
      );
    }
  }
}

defineElement("anga-icon", AngaIcon);
