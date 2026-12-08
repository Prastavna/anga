import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { directionManifest } from "./manifest.ts";

/**
 * Read the resolved direction of an element.
 *
 * The computed style handles CSS and inherited `dir` values. The attribute walk
 * is a fallback for DOM shims that do not resolve direction.
 */
export function getDirection(element: Element): "ltr" | "rtl" {
  let node: Element | null = element;
  while (node) {
    const value = node.getAttribute("dir");
    if (value === "rtl") return "rtl";
    if (value === "ltr") return "ltr";

    const root = node.getRootNode?.();
    if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot) {
      node = root.host;
      continue;
    }

    node = node.parentElement;
  }

  if (typeof getComputedStyle === "function" && getComputedStyle(element).direction === "rtl") {
    return "rtl";
  }

  return "ltr";
}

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
