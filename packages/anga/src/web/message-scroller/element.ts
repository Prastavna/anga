import { css, html, nothing, type PropertyValues } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import type { AngaMessageItem } from "./item-element.ts";
import { messageScrollerManifest } from "./manifest.ts";

export interface MessageScrollerScrollState {
  start: boolean;
  end: boolean;
}

export interface MessageScrollerVisibility {
  currentAnchorId: string | null;
  visibleMessageIds: string[];
}

type ScrollPosition = "start" | "end" | "last-anchor";

const END_THRESHOLD = 2;
const PROGRAMMATIC_SETTLE = 150;

/**
 * A streaming transcript.
 *
 * The element owns the scroll viewport and the row behaviour, never the
 * messages. Rows are slotted light DOM so the app keeps its own markup,
 * markdown and components; the scroller measures them across the shadow
 * boundary and mirrors its state onto data attributes for CSS.
 *
 * The contract follows the shadcn MessageScroller rules: follow only while the
 * reader is at the live edge, release on any sign of intent, anchor new turns
 * with a peek of the previous row, preserve the reader's place when history is
 * prepended, and reopen a saved thread at the last anchor.
 */
export class AngaMessageScroller extends AngaElement {
  static override manifest = messageScrollerManifest;

  static override properties = {
    autoScroll: { type: Boolean, reflect: true, attribute: "auto-scroll" },
    defaultScrollPosition: { type: String, reflect: true, attribute: "default-scroll-position" },
    scrollPreviousItemPeek: { type: Number, attribute: "scroll-previous-item-peek" },
    preserveScrollOnPrepend: {
      type: Boolean,
      attribute: "preserve-scroll-on-prepend",
      converter: {
        fromAttribute: (value: string | null) => value === null || value !== "false",
        toAttribute: (value: boolean) => (value ? "" : null),
      },
    },
    label: { type: String },
    busy: { type: Boolean, reflect: true },
    showButton: {
      type: Boolean,
      attribute: "show-button",
      converter: {
        fromAttribute: (value: string | null) => value === null || value !== "false",
        toAttribute: (value: boolean) => (value ? "" : null),
      },
    },
    buttonLabel: { type: String, attribute: "button-label" },
  };

  declare autoScroll: boolean;
  declare defaultScrollPosition: ScrollPosition;
  declare scrollPreviousItemPeek: number;
  declare preserveScrollOnPrepend: boolean;
  declare label: string;
  declare busy: boolean;
  declare showButton: boolean;
  declare buttonLabel: string;

  /** Private view state. Kept out of `properties` so it stays undocumented. */
  private ready = false;
  private canStart = false;
  private canEnd = false;
  private customButton = false;

  private initialised = false;
  private settling = true;
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private atLiveEdge = false;
  private programmatic = false;
  private programmaticTarget: number | null = null;
  private programmaticTimer: ReturnType<typeof setTimeout> | null = null;
  private visibilityFrame: number | null = null;

  private mutation: MutationObserver | null = null;
  private resize: ResizeObserver | null = null;
  private intersection: IntersectionObserver | null = null;

  private knownItems = new Set<AngaMessageItem>();
  private observed = new Set<AngaMessageItem>();
  private visible = new Set<string>();
  private visibleIds: string[] = [];
  private currentAnchorId: string | null = null;
  private firstItemId: string | null = null;
  private prependAnchor: { id: string; top: number } | null = null;

  constructor() {
    super();
    this.autoScroll = false;
    this.defaultScrollPosition = "last-anchor";
    this.scrollPreviousItemPeek = 64;
    this.preserveScrollOnPrepend = true;
    this.label = message("messages");
    this.busy = false;
    this.showButton = true;
    this.buttonLabel = message("jumpToLatest");
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        position: relative;
        min-block-size: 0;
      }

      .frame {
        position: relative;
        min-block-size: 0;
        block-size: 100%;
      }

      .viewport {
        block-size: 100%;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        scrollbar-gutter: stable;
        outline: none;
      }

      .viewport:focus-visible {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: calc(-1 * var(--anga-focus-ring-width, 2px));
      }

      .viewport[data-pending-scroll] {
        visibility: hidden;
      }

      .content {
        display: flex;
        flex-direction: column;
        gap: var(--anga-chat-gap, var(--anga-space-4, 1rem));
        max-inline-size: var(--anga-chat-max-width, 48rem);
        margin-inline: auto;
        padding: var(--anga-space-4, 1rem);
        padding-block-end: calc(var(--anga-space-4, 1rem) + 2.5rem);
      }

      .content > slot {
        display: contents;
      }

      .jump {
        position: absolute;
        inset-inline: 0;
        inset-block-end: var(--anga-space-3, 0.75rem);
        z-index: var(--anga-z-raised, 1);
        display: block;
        inline-size: max-content;
        max-inline-size: calc(100% - 2 * var(--anga-space-3, 0.75rem));
        margin-inline: auto;
        padding: 0.375rem 0.875rem;
        border: var(--anga-border-width, 1px) solid var(--anga-color-border, currentColor);
        border-radius: var(--anga-radius-md, 0);
        background: var(--anga-color-bg, Canvas);
        color: var(--anga-color-fg, CanvasText);
        box-shadow: var(--anga-shadow-popover, 0 12px 32px -8px rgb(0 0 0 / 0.24));
        font: inherit;
        font-size: var(--anga-font-size-sm, 0.875rem);
        cursor: pointer;
        transition: opacity var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
      }

      .jump:hover {
        background: var(--anga-color-bg-subtle, ButtonFace);
      }

      .jump[data-active="false"] {
        opacity: 0;
        pointer-events: none;
      }
    `,
  ];

  /* ----------------------------------------------------------------------- */
  /* Public API                                                              */
  /* ----------------------------------------------------------------------- */

  scrollToStart(): void {
    const viewport = this.viewportEl;
    if (!viewport) return;
    this.stopSettling();
    this.setAutoScrolling(false);
    this.programmatic = true;
    viewport.scrollTop = 0;
    this.programmaticTarget = viewport.scrollTop;
    this.atLiveEdge = false;
    this.syncScrollState();
    this.scheduleProgrammaticClear();
  }

  scrollToEnd(): void {
    const viewport = this.viewportEl;
    if (!viewport) return;
    this.stopSettling();
    this.setAutoScrolling(true);
    this.programmatic = true;
    viewport.scrollTop = viewport.scrollHeight;
    this.programmaticTarget = viewport.scrollTop;
    this.atLiveEdge = true;
    this.syncScrollState();
    this.scheduleProgrammaticClear();
  }

  scrollToMessage(messageId: string): boolean {
    const item = this.getItems().find((entry) => entry.messageId === messageId);
    if (!item) return false;
    this.stopSettling();
    this.setAutoScrolling(false);
    this.positionItem(item, 0);
    this.atLiveEdge = this.isAtEnd();
    this.syncScrollState();
    return true;
  }

  getScrollable(): MessageScrollerScrollState {
    return { start: this.canStart, end: this.canEnd };
  }

  /* ----------------------------------------------------------------------- */
  /* Lifecycle                                                               */
  /* ----------------------------------------------------------------------- */

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncPendingAttribute();
    if (typeof document !== "undefined") {
      document.addEventListener("selectionchange", this.onSelectionChange);
    }
    if (this.hasUpdated) this.connectObservers();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (typeof document !== "undefined") {
      document.removeEventListener("selectionchange", this.onSelectionChange);
    }
    this.mutation?.disconnect();
    this.mutation = null;
    this.resize?.disconnect();
    this.resize = null;
    this.intersection?.disconnect();
    this.intersection = null;
    this.observed.clear();
    this.visible.clear();
    if (this.programmaticTimer !== null) clearTimeout(this.programmaticTimer);
    this.programmaticTimer = null;
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = null;
    this.cancelVisibilityFrame();
  }

  protected override firstUpdated(): void {
    this.connectObservers();
    this.applyInitialPosition();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has("defaultScrollPosition")) this.syncPendingAttribute();
  }

  /* ----------------------------------------------------------------------- */
  /* Rendering                                                               */
  /* ----------------------------------------------------------------------- */

  override render() {
    const pending = !this.ready && this.defaultScrollPosition !== "start";
    const showInternalButton = this.showButton && !this.customButton;

    return html`
      <div class="frame">
        <div
          class="viewport"
          part="viewport"
          role="region"
          aria-label=${this.label || "Messages"}
          tabindex="0"
          ?data-pending-scroll=${pending}
          @scroll=${this.onScroll}
          @wheel=${this.onIntent}
          @touchstart=${this.onIntent}
          @pointerdown=${this.onIntent}
          @keydown=${this.onKeydown}
        >
          <div
            class="content"
            part="content"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-busy=${this.busy ? "true" : nothing}
          >
            <slot @slotchange=${this.onSlotChange}></slot>
          </div>
        </div>
        ${
          showInternalButton
            ? html`<button
                class="jump"
                part="button"
                type="button"
                data-active=${this.canEnd ? "true" : "false"}
                ?inert=${!this.canEnd}
                tabindex=${this.canEnd ? 0 : -1}
                aria-label=${this.buttonLabel || "Jump to latest"}
                @click=${this.onJumpClick}
              >
                ${this.buttonLabel || "Jump to latest"}
              </button>`
            : nothing
        }
        <slot name="button" @slotchange=${this.onButtonSlotChange}></slot>
      </div>
    `;
  }

  /* ----------------------------------------------------------------------- */
  /* Scrolling                                                               */
  /* ----------------------------------------------------------------------- */

  private get viewportEl(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".viewport") ?? null;
  }

  private get contentEl(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".content") ?? null;
  }

  private getItems(): AngaMessageItem[] {
    return Array.from(this.children ?? []).filter(
      (element): element is AngaMessageItem => element.localName === "anga-message-item",
    );
  }

  private lastAnchor(): AngaMessageItem | null {
    return (
      this.getItems()
        .filter((item) => item.scrollAnchor)
        .at(-1) ?? null
    );
  }

  private isAtEnd(): boolean {
    const viewport = this.viewportEl;
    if (!viewport) return true;
    return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= END_THRESHOLD;
  }

  private applyInitialPosition(): void {
    if (this.initialised) return;
    const viewport = this.viewportEl;
    if (!viewport) return;

    this.initialised = true;
    this.knownItems = new Set(this.getItems());

    const position = this.defaultScrollPosition;
    if (position === "start") {
      viewport.scrollTop = 0;
    } else if (position === "end") {
      viewport.scrollTop = viewport.scrollHeight;
    } else {
      const anchor = this.lastAnchor();
      if (anchor) this.positionItem(anchor, 0);
      else viewport.scrollTop = viewport.scrollHeight;
    }

    this.ready = true;
    this.atLiveEdge = this.isAtEnd();
    this.firstItemId = this.getItems()[0]?.messageId ?? null;
    this.capturePrependAnchor();
    this.syncPendingAttribute();
    viewport.removeAttribute("data-pending-scroll");
    this.syncScrollState();
    this.observeItems();
    this.scheduleVisibility();

    // Content-visibility, fonts and images can change row heights after the
    // first measure. Re-apply the opening position while layout settles; only
    // then should ResizeObserver start following the live edge.
    this.settling = true;
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => {
      this.settleTimer = null;
      this.reapplyInitialPosition();
      this.settling = false;
      this.atLiveEdge = this.isAtEnd();
      this.syncScrollState();
    }, 120);
  }

  private reapplyInitialPosition(): void {
    const viewport = this.viewportEl;
    if (!viewport) return;

    const position = this.defaultScrollPosition;
    if (position === "start") {
      viewport.scrollTop = 0;
    } else if (position === "end") {
      viewport.scrollTop = viewport.scrollHeight;
    } else {
      const anchor = this.lastAnchor();
      if (anchor) this.positionItem(anchor, 0);
      else viewport.scrollTop = viewport.scrollHeight;
    }
  }

  private stopSettling(): void {
    if (!this.settling) return;
    this.settling = false;
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = null;
  }

  /**
   * Put a row near the top of the viewport, keeping `peek` pixels of the row
   * above it visible. Uses rects rather than offsetTop so it works across the
   * shadow boundary and with slotted content.
   */
  private positionItem(item: AngaMessageItem, peek: number): void {
    const viewport = this.viewportEl;
    if (!viewport) return;

    const viewportRect = viewport.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const max = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const desired = viewport.scrollTop + itemRect.top - viewportRect.top - Math.max(0, peek);
    const target = Math.min(Math.max(0, desired), max);

    this.programmatic = true;
    viewport.scrollTop = target;
    this.programmaticTarget = viewport.scrollTop;
    this.scheduleProgrammaticClear();
  }

  private scheduleProgrammaticClear(): void {
    if (this.programmaticTimer !== null) clearTimeout(this.programmaticTimer);
    this.programmaticTimer = setTimeout(() => {
      this.programmaticTimer = null;
      this.programmatic = false;
      this.programmaticTarget = null;
      this.setAutoScrolling(false);
      this.atLiveEdge = this.isAtEnd();
      this.syncScrollState();
    }, PROGRAMMATIC_SETTLE);
  }

  private setAutoScrolling(value: boolean): void {
    this.toggleAttribute("data-autoscrolling", value);
    this.viewportEl?.toggleAttribute("data-autoscrolling", value);
  }

  private syncScrollState(): void {
    const viewport = this.viewportEl;
    if (!viewport) return;

    const start = viewport.scrollTop > 1;
    const end = !this.isAtEnd();
    const changed = start !== this.canStart || end !== this.canEnd;

    this.canStart = start;
    this.canEnd = end;
    this.toggleAttribute("data-scrollable", start || end);
    this.toggleAttribute("data-scroll-start", start);
    this.toggleAttribute("data-scroll-end", end);
    this.toggleAttribute("data-live-edge", this.atLiveEdge);

    const button = this.renderRoot?.querySelector<HTMLButtonElement>(".jump");
    if (button) {
      button.toggleAttribute("inert", !end);
      button.tabIndex = end ? 0 : -1;
      button.dataset.active = end ? "true" : "false";
    }

    if (changed) {
      this.emit<MessageScrollerScrollState>("scroll-state", { start, end });
    }
  }

  private syncPendingAttribute(): void {
    const pending = !this.ready && this.defaultScrollPosition !== "start";
    this.toggleAttribute("data-pending-scroll", pending);
  }

  /* ----------------------------------------------------------------------- */
  /* Events                                                                  */
  /* ----------------------------------------------------------------------- */

  private onScroll = (): void => {
    const viewport = this.viewportEl;
    if (!viewport) return;

    if (this.programmatic) {
      // A programmatic write lands on its target; anything else is the reader
      // moving the transcript and must release follow immediately.
      const matches =
        this.programmaticTarget !== null &&
        Math.abs(viewport.scrollTop - this.programmaticTarget) <= END_THRESHOLD;
      this.programmatic = false;
      this.programmaticTarget = null;
      if (!matches) {
        this.stopSettling();
        this.setAutoScrolling(false);
        this.atLiveEdge = this.isAtEnd();
      }
    } else {
      this.stopSettling();
      this.atLiveEdge = this.isAtEnd();
    }

    this.syncScrollState();
    this.capturePrependAnchor();
    this.scheduleVisibility();
  };

  private onResize = (): void => {
    if (!this.initialised) return;
    if (this.settling) {
      this.reapplyInitialPosition();
      return;
    }
    const wasAtLiveEdge = this.atLiveEdge;

    if (this.autoScroll && wasAtLiveEdge) {
      const viewport = this.viewportEl;
      if (viewport) viewport.scrollTop = viewport.scrollHeight;
      this.atLiveEdge = true;
    } else {
      this.atLiveEdge = this.isAtEnd();
    }

    this.syncScrollState();
    this.capturePrependAnchor();
    this.scheduleVisibility();
  };

  private onIntent = (): void => {
    // Any wheel, touch or pointer interaction is a signal: stop following until
    // the reader deliberately returns to the live edge.
    this.stopSettling();
    this.atLiveEdge = false;
    this.syncScrollState();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    const path = event.composedPath();
    if (
      path.some(
        (node) =>
          node instanceof HTMLElement &&
          (node.tagName === "INPUT" ||
            node.tagName === "TEXTAREA" ||
            node.tagName === "SELECT" ||
            node.isContentEditable),
      )
    ) {
      return;
    }

    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "PageUp" ||
      event.key === "PageDown" ||
      event.key === "Home" ||
      event.key === "End" ||
      event.key === " "
    ) {
      this.atLiveEdge = false;
    }
  };

  private onSelectionChange = (): void => {
    if (typeof document === "undefined") return;
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed) return;
    const node = selection.anchorNode;
    if (!node) return;
    const root = node.getRootNode();
    if (this.contains(node) || root === this.shadowRoot) {
      this.atLiveEdge = false;
      this.syncScrollState();
    }
  };

  private onJumpClick = (): void => {
    this.scrollToEnd();
  };

  private onSlotChange = (): void => {
    this.syncItems();
  };

  private onButtonSlotChange = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    const hasCustom = slot.assignedElements({ flatten: true }).length > 0;
    if (hasCustom === this.customButton) return;
    this.customButton = hasCustom;
    this.requestUpdate();
  };

  /* ----------------------------------------------------------------------- */
  /* Observers and row bookkeeping                                           */
  /* ----------------------------------------------------------------------- */

  private connectObservers(): void {
    this.mutation?.disconnect();
    this.resize?.disconnect();
    this.intersection?.disconnect();
    this.observed.clear();

    if (typeof MutationObserver !== "undefined") {
      this.mutation = new MutationObserver(this.onMutations);
      this.mutation.observe(this, {
        childList: true,
        attributes: true,
        attributeFilter: ["scroll-anchor", "message-id"],
      });
    }

    if (typeof ResizeObserver !== "undefined") {
      this.resize = new ResizeObserver(this.onResize);
      const content = this.contentEl;
      const viewport = this.viewportEl;
      if (content) this.resize.observe(content);
      if (viewport) this.resize.observe(viewport);
    }

    const viewport = this.viewportEl;
    if (typeof IntersectionObserver !== "undefined" && viewport) {
      this.intersection = new IntersectionObserver(this.onIntersect, {
        root: viewport,
        threshold: 0,
      });
      this.observeItems();
    }
  }

  private onMutations = (records: MutationRecord[]): void => {
    const nextItems = this.getItems();
    const newItems = nextItems.filter((item) => !this.knownItems.has(item));
    const previousFirst = this.firstItemId;
    const nextFirst = nextItems[0]?.messageId ?? null;
    this.knownItems = new Set(nextItems);

    const prepended =
      previousFirst !== null &&
      nextFirst !== previousFirst &&
      nextItems.some((item) => item.messageId === previousFirst);

    this.firstItemId = nextFirst;
    this.observeItems(nextItems);

    if (prepended) this.restorePrepend();

    if (records.some((record) => record.type === "childList" && record.addedNodes.length > 0)) {
      const newAnchor = newItems.filter((item) => item.scrollAnchor).at(-1);
      if (!prepended && newAnchor && this.autoScroll && this.atLiveEdge) {
        this.positionItem(newAnchor, this.scrollPreviousItemPeek);
        this.atLiveEdge = this.isAtEnd();
      }
    }

    this.syncScrollState();
    this.capturePrependAnchor();
    this.scheduleVisibility();
  };

  private syncItems(): void {
    const items = this.getItems();
    this.knownItems = new Set(items);
    this.observeItems(items);

    if (!this.initialised) {
      this.applyInitialPosition();
      return;
    }

    this.syncScrollState();
    this.capturePrependAnchor();
    this.scheduleVisibility();
  }

  private observeItems(items: AngaMessageItem[] = this.getItems()): void {
    if (!this.intersection) return;
    const next = new Set(items.filter((item) => item.messageId));
    for (const item of next) {
      if (!this.observed.has(item)) this.intersection.observe(item);
    }
    for (const item of this.observed) {
      if (next.has(item)) continue;
      this.intersection.unobserve(item);
      this.visible.delete(item.messageId);
    }
    this.observed = next;
  }

  private onIntersect = (entries: IntersectionObserverEntry[]): void => {
    for (const entry of entries) {
      const item = entry.target as AngaMessageItem;
      if (!item.messageId) continue;
      if (entry.isIntersecting) this.visible.add(item.messageId);
      else this.visible.delete(item.messageId);
    }
    this.scheduleVisibility();
  };

  /**
   * Capture the first row that intersects the viewport. On the next child
   * mutation we can compare its position and undo the layout shift, which is
   * what keeps the reader in place when history is prepended.
   */
  private capturePrependAnchor(): void {
    const viewport = this.viewportEl;
    if (!viewport) return;

    const viewportTop = viewport.getBoundingClientRect().top;
    const items = this.getItems();
    const first = items.find((item) => item.getBoundingClientRect().bottom > viewportTop + 1);

    if (first?.messageId) {
      this.prependAnchor = {
        id: first.messageId,
        top: first.getBoundingClientRect().top - viewportTop,
      };
    } else {
      this.prependAnchor = null;
    }

    this.firstItemId = items[0]?.messageId ?? null;
  }

  private restorePrepend(): void {
    const viewport = this.viewportEl;
    const snapshot = this.prependAnchor;
    if (!viewport || !snapshot || !this.preserveScrollOnPrepend) return;

    const item = this.getItems().find((entry) => entry.messageId === snapshot.id);
    if (!item) return;

    const viewportTop = viewport.getBoundingClientRect().top;
    const top = item.getBoundingClientRect().top - viewportTop;
    const delta = top - snapshot.top;

    if (Math.abs(delta) > 0.5) {
      this.programmatic = true;
      viewport.scrollTop += delta;
      this.programmaticTarget = viewport.scrollTop;
      this.scheduleProgrammaticClear();
    }

    this.capturePrependAnchor();
  }

  /* ----------------------------------------------------------------------- */
  /* Visibility                                                              */
  /* ----------------------------------------------------------------------- */

  private computeCurrentAnchor(): string | null {
    const viewport = this.viewportEl;
    const anchors = this.getItems().filter((item) => item.scrollAnchor && item.messageId);
    if (!viewport || anchors.length === 0) return null;

    const viewportTop = viewport.getBoundingClientRect().top;
    let current: string | null = null;
    for (const anchor of anchors) {
      if (anchor.getBoundingClientRect().top <= viewportTop + 1) current = anchor.messageId;
      else break;
    }
    return current ?? anchors[0]?.messageId ?? null;
  }

  private scheduleVisibility(): void {
    if (this.visibilityFrame !== null) return;

    const run = (): void => {
      this.visibilityFrame = null;
      const visibleMessageIds = this.getItems()
        .filter((item) => item.messageId && this.visible.has(item.messageId))
        .map((item) => item.messageId);
      const currentAnchorId = this.computeCurrentAnchor();

      const idsChanged = visibleMessageIds.join("\u0000") !== this.visibleIds.join("\u0000");
      if (currentAnchorId === this.currentAnchorId && !idsChanged) return;

      this.currentAnchorId = currentAnchorId;
      this.visibleIds = visibleMessageIds;
      this.emit<MessageScrollerVisibility>("visibility-change", {
        currentAnchorId,
        visibleMessageIds,
      });
    };

    if (typeof requestAnimationFrame === "function") {
      this.visibilityFrame = requestAnimationFrame(run);
    } else {
      this.visibilityFrame = setTimeout(run, 0) as unknown as number;
    }
  }

  private cancelVisibilityFrame(): void {
    if (this.visibilityFrame === null) return;
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(this.visibilityFrame);
    else clearTimeout(this.visibilityFrame);
    this.visibilityFrame = null;
  }
}

defineElement("anga-message-scroller", AngaMessageScroller);
