import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { getDirection } from "../../core/direction.ts";
import { baseStyles } from "../../core/styles.ts";
import { directionManifest } from "./manifest.ts";

export { getDirection };

/** A direction provider. It adds no role. */
export class AngaDirection extends AngaElement {
  static override manifest = directionManifest;

  static override properties = {
    dir: { type: String, reflect: true },
    as: { type: String, reflect: true },
  };

  declare dir: string;
  declare as: string;

  constructor() {
    super();
    this.dir = "ltr";
    this.as = "div";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: block;
      }
    `,
  ];

  override render() {
    const content = html`<slot></slot>`;

    if (this.as === "span") {
      return html`<span part="root" class="root">${content}</span>`;
    }

    if (this.as === "section") {
      return html`<section part="root" class="root">${content}</section>`;
    }

    return html`<div part="root" class="root">${content}</div>`;
  }
}

defineElement("anga-direction", AngaDirection);
