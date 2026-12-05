import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { messageItemManifest } from "./manifest.ts";

/**
 * A measured row in an `<anga-message-scroller>`.
 *
 * The scroller owns the behaviour; this element only gives it a stable box and
 * the two pieces of metadata it needs: a message id and an anchor flag.
 */
export class AngaMessageItem extends AngaElement {
  static override manifest = messageItemManifest;

  static override properties = {
    messageId: { type: String, reflect: true, attribute: "message-id" },
    scrollAnchor: { type: Boolean, reflect: true, attribute: "scroll-anchor" },
  };

  declare messageId: string;
  declare scrollAnchor: boolean;

  constructor() {
    super();
    this.messageId = "";
    this.scrollAnchor = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        /*
         * Keep rows in the DOM for selection, find-in-page and assistive tech,
         * but let the browser skip paint work far outside the viewport. The
         * "auto" keyword remembers the real size after first render, so
         * anchors stay accurate.
         */
        content-visibility: auto;
        contain-intrinsic-size: auto 6rem;
      }

      .item {
        display: block;
      }
    `,
  ];

  override render() {
    return html`<div class="item" part="item"><slot></slot></div>`;
  }
}

defineElement("anga-message-item", AngaMessageItem);
