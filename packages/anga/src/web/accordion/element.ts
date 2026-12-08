import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import type { AngaAccordionItem } from "../accordion-item/element.ts";
import { accordionManifest } from "./manifest.ts";

const TRIGGER = "[data-anga-accordion-trigger]";

/**
 * An accordion.
 *
 * The wrapper is presentational. Items own their panel and emit change; the
 * accordion turns those events into one `value` in single mode or an array of
 * values in multiple mode.
 */
export class AngaAccordion extends AngaElement {
  static override manifest = accordionManifest;

  static override properties = {
    type: { type: String, reflect: true },
    collapsible: { type: Boolean },
    value: { type: String },
    label: { type: String },
  };

  declare type: "single" | "multiple";
  declare collapsible: boolean;
  declare value: string | string[];
  declare label: string;

  private hasItems = false;

  constructor() {
    super();
    this.type = "single";
    this.collapsible = true;
    this.value = "";
    this.label = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        display: block;
        background: var(--anga-color-bg, transparent);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        border-radius: var(--anga-radius-md, 0rem);
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }
    `,
  ];

  private get items(): AngaAccordionItem[] {
    return Array.from(this.querySelectorAll<AngaAccordionItem>("anga-accordion-item")).filter(
      (item) => item.closest("anga-accordion") === this,
    );
  }

  private get enabledItems(): AngaAccordionItem[] {
    return this.items.filter((item) => !item.disabled);
  }

  private currentValues(): string[] {
    if (Array.isArray(this.value)) return this.value;
    return this.value ? [this.value] : [];
  }

  private syncItems(): void {
    const values = this.currentValues();
    for (const item of this.items) {
      const open = values.includes(item.value);
      if (item.open !== open) item.open = open;
    }
  }

  /** Keep `value` in step with an item that was opened as a property. */
  itemOpened(item: AngaAccordionItem): void {
    if (item.closest("anga-accordion") !== this || !item.open) return;

    if (this.type === "single") {
      if (this.value !== item.value) this.value = item.value;
      return;
    }

    const values = this.currentValues();
    if (!values.includes(item.value)) this.value = [...values, item.value];
  }

  private itemFromEvent(event: Event): AngaAccordionItem | undefined {
    return event
      .composedPath()
      .find(
        (node): node is AngaAccordionItem =>
          node instanceof HTMLElement && node.localName === "anga-accordion-item",
      );
  }

  private onItemChange = (event: Event): void => {
    const item = this.itemFromEvent(event);
    if (!item || item.closest("anga-accordion") !== this) return;

    // The item event is an implementation detail. Consumers listen to the
    // accordion's own change event, which carries the shared value.
    event.stopImmediatePropagation();

    const detail = (event as CustomEvent<{ open: boolean; value: string }>).detail;
    if (!detail) return;

    if (this.type === "single") {
      if (detail.open) {
        for (const other of this.items) {
          if (other !== item) other.open = false;
        }
        this.value = item.value;
      } else if (this.collapsible) {
        this.value = "";
      } else {
        item.open = true;
        return;
      }
    } else {
      const values = new Set(this.currentValues());
      if (detail.open) values.add(item.value);
      else values.delete(item.value);
      this.value = Array.from(values);
    }

    this.emit("change", { value: this.value });
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const path = event.composedPath();
    if (!path.some((node) => node instanceof HTMLElement && node.matches(TRIGGER))) return;

    const items = this.enabledItems;
    if (items.length === 0) return;

    const current = this.itemFromEvent(event);
    const index = current ? items.indexOf(current) : -1;
    if (current && index < 0) return;

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        const next = index < 0 ? 0 : (index + 1) % items.length;
        items[next]?.focusTrigger();
        return;
      }
      case "ArrowUp": {
        event.preventDefault();
        const next = index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length;
        items[next]?.focusTrigger();
        return;
      }
      case "Home":
        event.preventDefault();
        items[0]?.focusTrigger();
        return;
      case "End":
        event.preventDefault();
        items.at(-1)?.focusTrigger();
        return;
      default:
    }
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("change", this.onItemChange);
    this.addEventListener("keydown", this.onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("change", this.onItemChange);
    this.removeEventListener("keydown", this.onKeydown);
  }

  override willUpdate(): void {
    this.hasItems = slotHasContent(this);
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (this.type === "multiple" && !Array.isArray(this.value)) {
      this.value = this.value ? [this.value] : [];
      return;
    }

    if (this.type === "single" && Array.isArray(this.value)) {
      this.value = this.value[0] ?? "";
      return;
    }

    if (changed.has("value") || changed.has("type")) this.syncItems();
  }

  override render() {
    return html`
      <div
        part="root"
        class="root"
        role="presentation"
        aria-label=${this.label || nothing}
        data-empty=${this.hasItems ? nothing : ""}
      >
        <slot></slot>
      </div>
    `;
  }
}

defineElement("anga-accordion", AngaAccordion);
