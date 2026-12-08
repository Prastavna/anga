import { css, html, LitElement } from "lit";
import { defineElement } from "../../core/define.ts";
import { menuGroupManifest } from "./manifest.ts";

/** A labelled group of menu items. */
export class AngaMenuGroup extends LitElement {
  static manifest = menuGroupManifest;

  static override properties = {
    label: { type: String },
  };

  declare label: string;

  constructor() {
    super();
    this.label = "";
  }

  static override styles = css`
    :host {
      display: block;
    }

    .group {
      display: block;
    }
  `;

  override render() {
    return html`
      <div part="group" class="group" role="group" aria-label=${this.label || undefined}>
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-menu-group", AngaMenuGroup);
