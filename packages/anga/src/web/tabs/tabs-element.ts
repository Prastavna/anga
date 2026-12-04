import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { tabsManifest } from "./manifest.ts";
import type { AngaTabPanel } from "./panel-element.ts";
import type { AngaTab } from "./tab-element.ts";

export class AngaTabs extends AngaElement {
  static override manifest = tabsManifest;

  static override properties = {
    value: { type: String },
    label: { type: String },
    activation: { type: String, reflect: true },
  };

  declare value: string;
  declare label: string;
  declare activation: string;

  private observer: MutationObserver | null = null;

  constructor() {
    super();
    this.value = "";
    this.label = "";
    this.activation = "automatic";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .tablist {
        display: flex;
        align-items: stretch;
        gap: var(--anga-space-6, 1.5rem);
        border-block-end: 1px solid var(--anga-color-border, oklch(0.891 0.016 266.3));
        overflow-x: auto;
        scrollbar-width: none;
      }

      .tablist::-webkit-scrollbar {
        display: none;
      }

      .tablist > slot {
        display: contents;
      }

      .panels {
        display: block;
      }

      .panels > slot {
        display: contents;
      }

      ::slotted(anga-tab) {
        flex: none;
      }
    `,
  ];

  private get tabs(): AngaTab[] {
    return Array.from(this.children).filter((el): el is AngaTab => el.localName === "anga-tab");
  }

  private get panels(): AngaTabPanel[] {
    return Array.from(this.children).filter(
      (el): el is AngaTabPanel => el.localName === "anga-tab-panel",
    );
  }

  private keyFor(tab: AngaTab, index: number): string {
    return tab.panel || String(index);
  }

  private get pairs(): Array<{ tab: AngaTab; panel: AngaTabPanel | undefined }> {
    const panels = this.panels;
    return this.tabs.map((tab, index) => ({
      tab,
      panel: panels.find((p) => p.name === this.keyFor(tab, index)) ?? panels[index],
    }));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Listen on the host: slotted tabs are light DOM, so their events reach the
    // host directly without relying on crossing a shadow boundary.
    this.addEventListener("keydown", this.onKeydown);
    this.addEventListener("click", this.onClick);
    this.observer = new MutationObserver(() => this.sync());
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["panel", "disabled", "name"],
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKeydown);
    this.removeEventListener("click", this.onClick);
    this.observer?.disconnect();
    this.observer = null;
  }

  protected override firstUpdated(): void {
    this.sync();
  }

  protected override updated(): void {
    this.sync();
  }

  /** Reconcile ARIA state from the current children and `value`. */
  sync(): void {
    const pairs = this.pairs;
    if (pairs.length === 0) return;

    let selected = pairs.findIndex(({ tab }, index) => this.keyFor(tab, index) === this.value);
    if (selected < 0 || pairs[selected]?.tab.disabled) {
      selected = pairs.findIndex(({ tab }) => !tab.disabled);
    }
    if (selected < 0) selected = 0;

    const selectedValue = this.keyFor(pairs[selected]!.tab, selected);
    if (this.value !== selectedValue) {
      // Defer so we never schedule an update from inside updated().
      queueMicrotask(() => {
        if (this.isConnected && this.value !== selectedValue) this.value = selectedValue;
      });
    }

    pairs.forEach(({ tab, panel }, index) => {
      if (!tab.id) tab.id = nextId("anga-tab");
      if (panel && !panel.id) panel.id = nextId("anga-tab-panel");

      const isSelected = index === selected;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (tab.disabled) tab.setAttribute("aria-disabled", "true");
      else tab.removeAttribute("aria-disabled");

      if (panel) {
        tab.setAttribute("aria-controls", panel.id);
        panel.setAttribute("aria-labelledby", tab.id);
        panel.hidden = !isSelected;
        panel.tabIndex = 0;
      }
    });

    const paired = new Set(pairs.map(({ panel }) => panel));
    for (const panel of this.panels) {
      if (!paired.has(panel)) panel.hidden = true;
    }
  }

  private select(index: number, focus: boolean): void {
    const pairs = this.pairs;
    const pair = pairs[index];
    if (!pair || pair.tab.disabled) return;
    this.value = this.keyFor(pair.tab, index);
    this.sync();
    this.emit("change", { value: this.value });
    if (focus) pair.tab.focus();
  }

  private step(from: number, direction: 1 | -1): number {
    const tabs = this.tabs;
    if (tabs.length === 0) return -1;
    for (let offset = 1; offset <= tabs.length; offset += 1) {
      const index = (from + direction * offset + tabs.length * offset) % tabs.length;
      if (!tabs[index]?.disabled) return index;
    }
    return from;
  }

  private onKeydown = (event: KeyboardEvent): void => {
    const tab = event
      .composedPath()
      .find(
        (node): node is AngaTab => node instanceof HTMLElement && node.localName === "anga-tab",
      );
    if (!tab) return;

    const index = this.tabs.indexOf(tab);
    if (index < 0) return;

    const rtl = getComputedStyle(this).direction === "rtl";
    const forward = rtl ? -1 : 1;
    let next = -1;

    switch (event.key) {
      case "ArrowRight":
        next = this.step(index, forward as 1 | -1);
        break;
      case "ArrowLeft":
        next = this.step(index, (forward * -1) as 1 | -1);
        break;
      case "Home":
        next = this.step(-1, 1);
        break;
      case "End":
        next = this.step(this.tabs.length, -1);
        break;
      case "Enter":
      case " ":
        if (this.activation !== "automatic") {
          event.preventDefault();
          this.select(index, true);
        }
        return;
      default:
        return;
    }

    event.preventDefault();
    if (next < 0) return;
    if (this.activation === "automatic") this.select(next, true);
    else this.tabs[next]?.focus();
  };

  private onClick = (event: MouseEvent): void => {
    const tab = event
      .composedPath()
      .find(
        (node): node is AngaTab => node instanceof HTMLElement && node.localName === "anga-tab",
      );
    if (!tab) return;
    const index = this.tabs.indexOf(tab);
    if (index >= 0) this.select(index, true);
  };

  override render() {
    return html`
      <div
        class="tablist"
        part="tablist"
        role="tablist"
        aria-label=${this.label || nothing}
        aria-orientation="horizontal"
      >
        <slot name="tab" @slotchange=${() => this.sync()}></slot>
      </div>
      <div class="panels" part="panels">
        <slot @slotchange=${() => this.sync()}></slot>
      </div>
    `;
  }
}

if (!customElements.get("anga-tabs")) {
  customElements.define("anga-tabs", AngaTabs);
}
