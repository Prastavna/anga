import { css, html, nothing } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { slotHasContent } from "../../core/slots.ts";
import { baseStyles } from "../../core/styles.ts";
import { collapsibleManifest } from "./manifest.ts";

/**
 * A disclosure with an author-provided trigger.
 *
 * The trigger stays in the light DOM, so authors keep their own button. The
 * element binds ARIA to it, toggles it on activation and hides the panel. The
 * panel stays in the DOM so aria-controls always points at a real node.
 */
export class AngaCollapsible extends AngaElement {
  static override manifest = collapsibleManifest;

  static override properties = {
    open: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    label: { type: String },
  };

  declare open: boolean;
  declare disabled: boolean;
  declare label: string;

  private readonly panelId = nextId("anga-collapsible-panel");
  private triggerEl: HTMLElement | null = null;
  private savedTabindex: string | null = null;
  private tabindexCaptured = false;
  private hasTrigger = false;
  private hasContent = false;

  constructor() {
    super();
    this.open = false;
    this.disabled = false;
    this.label = "";
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      .root {
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .trigger {
        display: contents;
      }

      .panel {
        padding-block-start: var(--anga-space-2, 0.5rem);
      }

      .panel[hidden] {
        display: none;
      }
    `,
  ];

  private setOpen(open: boolean): void {
    if (this.disabled) return;
    if (this.open === open) return;
    this.open = open;
    this.emit("change", { open: this.open });
  }

  private syncTrigger(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;

    trigger.setAttribute("aria-expanded", String(this.open));
    trigger.setAttribute("aria-controls", this.panelId);

    if (this.disabled) {
      if (!this.tabindexCaptured) {
        this.savedTabindex = trigger.getAttribute("tabindex");
        this.tabindexCaptured = true;
      }
      trigger.setAttribute("aria-disabled", "true");
      trigger.setAttribute("tabindex", "-1");
      return;
    }

    trigger.removeAttribute("aria-disabled");
    if (this.tabindexCaptured) {
      if (this.savedTabindex === null) trigger.removeAttribute("tabindex");
      else trigger.setAttribute("tabindex", this.savedTabindex);
      this.tabindexCaptured = false;
      this.savedTabindex = null;
    }
  }

  private releaseTrigger(): void {
    const trigger = this.triggerEl;
    if (!trigger) return;
    trigger.removeEventListener("click", this.onTriggerClick);
    trigger.removeEventListener("keydown", this.onTriggerKeydown);
    trigger.removeAttribute("aria-expanded");
    trigger.removeAttribute("aria-controls");
    trigger.removeAttribute("aria-disabled");
    if (this.tabindexCaptured) {
      if (this.savedTabindex === null) trigger.removeAttribute("tabindex");
      else trigger.setAttribute("tabindex", this.savedTabindex);
      this.tabindexCaptured = false;
      this.savedTabindex = null;
    }
    this.triggerEl = null;
  }

  private bindTrigger(trigger: HTMLElement | null): void {
    if (this.triggerEl === trigger) {
      this.syncTrigger();
      return;
    }

    this.releaseTrigger();
    this.triggerEl = trigger;
    if (!trigger) return;

    trigger.addEventListener("click", this.onTriggerClick);
    trigger.addEventListener("keydown", this.onTriggerKeydown);
    this.syncTrigger();
  }

  private bindTriggerFromSlot = (): void => {
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    const trigger = slot?.assignedElements({ flatten: true })[0];
    this.bindTrigger(trigger instanceof HTMLElement ? trigger : null);
  };

  private onTriggerClick = (event: MouseEvent): void => {
    event.preventDefault();
    if (this.disabled) return;
    this.setOpen(!this.open);
  };

  private onTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (this.disabled) return;
    this.setOpen(!this.open);
  };

  private onTriggerSlotChange = (): void => {
    this.bindTriggerFromSlot();
    const next = slotHasContent(this, "trigger");
    if (next !== this.hasTrigger) {
      this.hasTrigger = next;
      this.requestUpdate();
    }
  };

  private onContentSlotChange = (): void => {
    const next = slotHasContent(this);
    if (next === this.hasContent) return;
    this.hasContent = next;
    this.requestUpdate();
  };

  protected override firstUpdated(): void {
    queueMicrotask(this.bindTriggerFromSlot);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.releaseTrigger();
  }

  override willUpdate(): void {
    this.hasTrigger = slotHasContent(this, "trigger");
    this.hasContent = slotHasContent(this);
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("open") || changed.has("disabled")) this.syncTrigger();
  }

  override render() {
    return html`
      <div part="root" class="root" role="group" aria-label=${this.label || nothing}>
        <div part="trigger" class="trigger" data-empty=${this.hasTrigger ? nothing : ""}>
          <slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
        </div>

        <div
          part="panel"
          class="panel"
          id=${this.panelId}
          data-empty=${this.hasContent ? nothing : ""}
          ?hidden=${!this.open}
        >
          <slot @slotchange=${this.onContentSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

defineElement("anga-collapsible", AngaCollapsible);
