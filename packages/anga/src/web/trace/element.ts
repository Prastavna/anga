import { css, html } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { baseStyles } from "../../core/styles.ts";
import { traceManifest } from "./manifest.ts";

/**
 * A trace container.
 *
 * The list is presentational: the app places trace items in the light DOM and
 * each item owns its status, duration and expanded state.
 */
export class AngaTrace extends AngaElement {
  static override manifest = traceManifest;

  static override properties = {
    label: { type: String },
  };

  declare label: string;

  constructor() {
    super();
    this.label = "Agent trace";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--anga-trace-gap, var(--anga-space-2, 0.5rem));
      }
    `,
  ];

  override render() {
    return html`
      <div class="list" part="list" role="list" aria-label=${this.label || "Agent trace"}>
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-trace", AngaTrace);
