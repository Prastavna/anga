import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import type { AngaToggle } from "../toggle/element.ts";
import { toggleGroupManifest } from "./manifest.ts";

/**
 * A group of toggles.
 *
 * The group owns the value. It listens to child `change` events, rewrites the
 * pressed state on every child and keeps one toggle in the tab sequence.
 */
export class AngaToggleGroup extends AngaElement {
  static override manifest = toggleGroupManifest;

  static override properties = {
    value: { type: String },
    multiple: { type: Boolean },
    label: { type: String },
    disabled: { type: Boolean, reflect: true },
    orientation: { type: String, reflect: true },
  };

  declare value: string | string[];
  declare multiple: boolean;
  declare label: string;
  declare disabled: boolean;
  declare orientation: string;

  private hasContent = false;
  private focusValue: string | null = null;
  private readonly known = new WeakSet<AngaToggle>();
  private readonly authorDisabled = new WeakSet<AngaToggle>();
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    this.value = "";
    this.multiple = false;
    this.label = "";
    this.disabled = false;
    this.orientation = "horizontal";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("change", this.onChildChange);
    this.addEventListener("keydown", this.onKeydown);
    if (typeof MutationObserver !== "undefined") {
      this.observer = new MutationObserver(() => this.requestUpdate());
      this.observer.observe(this, {
        childList: true,
        attributes: true,
        attributeFilter: ["disabled"],
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("change", this.onChildChange);
    this.removeEventListener("keydown", this.onKeydown);
    this.observer?.disconnect();
    this.observer = null;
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

      .group {
        display: flex;
        flex-wrap: wrap;
        gap: var(--anga-space-2, 0.5rem);
      }

      :host([orientation="vertical"]) .group {
        flex-direction: column;
        align-items: flex-start;
      }

      [hidden] {
        display: none !important;
      }
    `,
  ];

  protected override willUpdate(): void {
    this.hasContent = slotHasContent(this, "");
  }

  override render() {
    return html`
      <div
        part="root"
        class="root"
        role="group"
        aria-label=${this.label || nothing}
        aria-orientation=${this.orientation}
      >
        <div part="group" class="group" ?hidden=${!this.hasContent}>
          <slot @slotchange=${this.onSlotChange}></slot>
        </div>
      </div>
    `;
  }

  protected override updated(): void {
    this.bind();
  }

  private onSlotChange = (): void => {
    this.requestUpdate();
  };

  private toggles(): AngaToggle[] {
    return Array.from(this.querySelectorAll<AngaToggle>("anga-toggle"));
  }

  private selectedValues(): string[] {
    if (this.multiple) {
      if (Array.isArray(this.value)) return this.value;
      return this.value ? [this.value] : [];
    }
    return this.value ? [String(this.value)] : [];
  }

  private bind(): void {
    const toggles = this.toggles();
    const selected = this.selectedValues();
    const enabled = toggles.filter((toggle) => !toggle.disabled);

    let active = toggles.find(
      (toggle) => this.focusValue !== null && toggle.value === this.focusValue && !toggle.disabled,
    );
    if (!active) {
      active = toggles.find((toggle) => !toggle.disabled && selected.includes(toggle.value));
    }
    if (!active) active = enabled[0] ?? toggles[0];

    for (const toggle of toggles) {
      if (!this.known.has(toggle)) {
        this.known.add(toggle);
        if (toggle.disabled) this.authorDisabled.add(toggle);
      }
      toggle.pressed = selected.includes(toggle.value);
      toggle.disabled = this.disabled || this.authorDisabled.has(toggle);
      toggle.tabIndex = this.disabled || toggle !== active ? -1 : 0;
    }
  }

  private onChildChange = (event: Event): void => {
    if (event.target === this) return;
    const toggle = event.target as AngaToggle;
    if (!toggle || toggle.localName !== "anga-toggle") return;
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (this.disabled) return;

    const detail = (event as CustomEvent<{ pressed: boolean; value: string }>).detail;
    if (!detail) return;

    if (this.multiple) {
      const current = this.selectedValues();
      const next = detail.pressed
        ? Array.from(new Set([...current, toggle.value]))
        : current.filter((value) => value !== toggle.value);
      this.value = next;
      this.emit("change", { value: next });
      return;
    }

    if (!detail.pressed) {
      // Single mode keeps exactly one pressed toggle.
      this.requestUpdate();
      return;
    }

    this.focusValue = toggle.value;
    this.value = toggle.value;
    this.emit("change", { value: this.value });
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const toggles = this.toggles().filter((toggle) => !toggle.disabled);
    if (toggles.length === 0) return;

    const target = event.target as Element | null;
    const index = target
      ? toggles.findIndex((toggle) => toggle === target || toggle.contains(target))
      : -1;
    if (index < 0) return;

    let next = -1;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = (index + 1) % toggles.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = (index - 1 + toggles.length) % toggles.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = toggles.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const toggle = toggles[next];
    if (!toggle) return;

    this.focusValue = toggle.value;
    toggle.focus();

    if (!this.multiple) {
      this.value = toggle.value;
      this.emit("change", { value: this.value });
    }
    this.requestUpdate();
  };
}

defineElement("anga-toggle-group", AngaToggleGroup);
