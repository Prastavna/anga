import { css, html, nothing, type TemplateResult } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { nextId } from "../../core/ids.ts";
import { baseStyles } from "../../core/styles.ts";
import { treeManifest } from "./manifest.ts";

export interface TreeItem {
  id: string;
  label: string;
  children?: TreeItem[];
  disabled?: boolean;
  expanded?: boolean;
  selected?: boolean;
}

interface VisibleNode {
  item: TreeItem;
  level: number;
  parentId: string | null;
  hasChildren: boolean;
}

/**
 * A tree rendered from data.
 *
 * Rendering the whole hierarchy in one shadow root keeps focus, ids and ARIA
 * relationships in a single tree, so roving tabindex works without cross-root
 * references. Only visible branches are rendered; collapsed groups stay in the
 * DOM behind `hidden`, which keeps the documented parts unconditional.
 */
export class AngaTree extends AngaElement {
  static override manifest = treeManifest;

  static override properties = {
    items: { type: Array, attribute: false },
    selectionMode: { type: String, attribute: "selection-mode", reflect: true },
    selected: { type: Array, attribute: false },
    expanded: { type: Array, attribute: false },
    label: { type: String },
    indent: { type: Number },
    showLines: { type: Boolean, attribute: "show-lines", reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare items: TreeItem[];
  declare selectionMode: string;
  declare selected: string[];
  declare expanded: string[];
  declare label: string;
  declare indent: number;
  declare showLines: boolean;
  declare disabled: boolean;

  private readonly helpId = nextId("anga-tree-help");
  private expandSet = new Set<string>();
  private selectSet = new Set<string>();
  private stateInitialized = false;
  private focusedId = "";

  constructor() {
    super();
    this.items = [];
    this.selectionMode = "single";
    this.selected = [];
    this.expanded = [];
    this.label = "Tree";
    this.indent = 16;
    this.showLines = false;
    this.disabled = false;
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
      }

      [hidden] {
        display: none !important;
      }

      .root {
        display: block;
        color: var(--anga-color-fg, inherit);
        font-size: var(--anga-font-size-sm, 0.875rem);
      }

      .item {
        display: block;
        outline: none;
      }

      .row {
        display: flex;
        align-items: center;
        gap: var(--anga-space-1, 0.25rem);
        padding-block: 0.25rem;
        padding-inline-end: var(--anga-space-1, 0.25rem);
        border-radius: var(--anga-radius-sm, 0rem);
        cursor: pointer;
        user-select: none;
      }

      .row:hover {
        background: var(--anga-color-bg-subtle, oklch(0.927 0.012 264.5));
      }

      .item[aria-selected="true"] > .row {
        background: color-mix(
          in oklab,
          var(--anga-color-accent, oklch(0.289 0.062 263.9)) 14%,
          transparent
        );
      }

      .item[aria-disabled="true"] > .row {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .item:focus-visible > .row {
        outline: var(--anga-focus-ring-width, 2px) solid var(--anga-focus-ring-color, currentColor);
        outline-offset: var(--anga-focus-ring-offset, -2px);
      }

      .toggle {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        padding: 0;
        background: transparent;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        border: 0;
        cursor: pointer;
        transition: transform 120ms ease;
      }

      .toggle.expanded {
        transform: rotate(90deg);
      }

      .toggle[hidden] {
        display: none;
      }

      .toggle svg {
        inline-size: 0.75rem;
        block-size: 0.75rem;
      }

      .label {
        flex: 1;
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .group.has-lines {
        margin-inline-start: calc(var(--anga-tree-indent, 16px) / 2);
        border-inline-start: var(--anga-border-width, 1px) solid
          var(--anga-color-border, oklch(0.891 0.016 266.3));
        padding-inline-start: calc(var(--anga-tree-indent, 16px) / 2);
      }

      .empty {
        margin: 0;
        padding-block: 0.5rem;
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
      }
    `,
  ];

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (!this.stateInitialized || changed.has("items")) {
      this.expandSet = new Set();
      this.selectSet = new Set();
      this.seedSets(this.normalizedItems());
      for (const id of this.idsFrom(this.expanded)) this.expandSet.add(id);
      for (const id of this.idsFrom(this.selected)) this.selectSet.add(id);
      this.stateInitialized = true;
      return;
    }

    if (changed.has("expanded")) this.expandSet = new Set(this.idsFrom(this.expanded));
    if (changed.has("selected")) this.selectSet = new Set(this.idsFrom(this.selected));
  }

  private seedSets(list: TreeItem[]): void {
    for (const item of list) {
      if (!item || typeof item.id !== "string") continue;
      if (item.expanded) this.expandSet.add(item.id);
      if (item.selected) this.selectSet.add(item.id);
      if (Array.isArray(item.children)) this.seedSets(item.children);
    }
  }

  private idsFrom(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  }

  private normalizedItems(): TreeItem[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  private itemDisabled(item: TreeItem): boolean {
    return this.disabled || Boolean(item.disabled);
  }

  private isExpanded(id: string): boolean {
    return this.expandSet.has(id);
  }

  /** Depth-first list of rendered nodes, in reading order. */
  private visibleNodes(): VisibleNode[] {
    const nodes: VisibleNode[] = [];
    const walk = (list: TreeItem[], level: number, parentId: string | null): void => {
      list.forEach((item) => {
        if (!item || typeof item.id !== "string") return;
        const children = Array.isArray(item.children) ? item.children : [];
        nodes.push({
          item,
          level,
          parentId,
          hasChildren: children.length > 0,
        });
        if (children.length > 0 && this.isExpanded(item.id)) {
          walk(children, level + 1, item.id);
        }
      });
    };
    walk(this.normalizedItems(), 1, null);
    return nodes;
  }

  private effectiveFocusId(nodes: VisibleNode[]): string {
    const current = nodes.find(
      (node) => node.item.id === this.focusedId && !this.itemDisabled(node.item),
    );
    if (current) return current.item.id;
    return nodes.find((node) => !this.itemDisabled(node.item))?.item.id ?? "";
  }

  private nodeFromEvent(event: Event): VisibleNode | undefined {
    const host = event
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.hasAttribute("data-tree-id"),
      );
    const id = host?.dataset.treeId;
    if (!id) return undefined;
    return this.visibleNodes().find((node) => node.item.id === id);
  }

  private focusNode(id: string): void {
    this.focusedId = id;
    this.requestUpdate();
    void this.updateComplete.then(() => {
      const target = Array.from(
        this.renderRoot.querySelectorAll<HTMLElement>("[data-tree-id]"),
      ).find((element) => element.dataset.treeId === id);
      target?.focus();
    });
  }

  private setExpanded(id: string, expanded: boolean): void {
    if (this.isExpanded(id) === expanded) return;
    if (expanded) this.expandSet.add(id);
    else this.expandSet.delete(id);
    this.expanded = [...this.expandSet];
    this.emit("expand", { id, expanded });
  }

  private selectNode(node: VisibleNode): void {
    if (this.disabled || node.item.disabled || this.selectionMode === "none") return;
    const id = node.item.id;

    if (this.selectionMode === "multiple") {
      if (this.selectSet.has(id)) this.selectSet.delete(id);
      else this.selectSet.add(id);
      this.selected = [...this.selectSet];
    } else {
      this.selectSet = new Set([id]);
      this.selected = [id];
    }

    this.emit("select", { selected: [...this.selectSet] });
  }

  private focusFirstEnabled(
    nodes: VisibleNode[],
    from: number,
    direction: 1 | -1,
    event: KeyboardEvent,
  ): void {
    for (let index = from + direction; index >= 0 && index < nodes.length; index += direction) {
      const candidate = nodes[index];
      if (candidate && !this.itemDisabled(candidate.item)) {
        event.preventDefault();
        this.focusNode(candidate.item.id);
        return;
      }
    }
    event.preventDefault();
  }

  private expandSiblings(node: VisibleNode): void {
    const siblings = this.visibleNodes().filter(
      (candidate) => candidate.level === node.level && candidate.parentId === node.parentId,
    );
    let changed = false;
    for (const sibling of siblings) {
      if (
        !sibling.hasChildren ||
        this.itemDisabled(sibling.item) ||
        this.isExpanded(sibling.item.id)
      ) {
        continue;
      }
      this.expandSet.add(sibling.item.id);
      this.emit("expand", { id: sibling.item.id, expanded: true });
      changed = true;
    }
    if (changed) this.expanded = [...this.expandSet];
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const node = this.nodeFromEvent(event);
    if (!node) return;

    const nodes = this.visibleNodes();
    const current = nodes.findIndex((candidate) => candidate.item.id === node.item.id);
    if (current < 0) return;

    switch (event.key) {
      case "ArrowDown":
        this.focusFirstEnabled(nodes, current, 1, event);
        return;
      case "ArrowUp":
        this.focusFirstEnabled(nodes, current, -1, event);
        return;
      case "ArrowRight": {
        event.preventDefault();
        if (!node.hasChildren) return;
        if (!this.isExpanded(node.item.id)) {
          this.setExpanded(node.item.id, true);
          return;
        }
        const child = nodes.find(
          (candidate) =>
            candidate.parentId === node.item.id &&
            candidate.level === node.level + 1 &&
            !this.itemDisabled(candidate.item),
        );
        if (child) this.focusNode(child.item.id);
        return;
      }
      case "ArrowLeft": {
        event.preventDefault();
        if (node.hasChildren && this.isExpanded(node.item.id)) {
          this.setExpanded(node.item.id, false);
          return;
        }
        const parent = nodes.find(
          (candidate) => candidate.item.id === node.parentId && !this.itemDisabled(candidate.item),
        );
        if (parent) this.focusNode(parent.item.id);
        return;
      }
      case "Home": {
        event.preventDefault();
        const first = nodes.find((candidate) => !this.itemDisabled(candidate.item));
        if (first) this.focusNode(first.item.id);
        return;
      }
      case "End": {
        event.preventDefault();
        const last = [...nodes].reverse().find((candidate) => !this.itemDisabled(candidate.item));
        if (last) this.focusNode(last.item.id);
        return;
      }
      case "Enter":
      case " ":
        event.preventDefault();
        this.selectNode(node);
        return;
      case "*":
        event.preventDefault();
        this.expandSiblings(node);
        return;
      default:
    }
  };

  private onRowClick = (event: MouseEvent, node: VisibleNode): void => {
    if (this.itemDisabled(node.item)) return;
    event.preventDefault();
    this.focusNode(node.item.id);
    this.selectNode(node);
  };

  private onToggleClick = (event: MouseEvent, node: VisibleNode): void => {
    event.preventDefault();
    event.stopPropagation();
    if (this.itemDisabled(node.item) || !node.hasChildren) return;
    this.focusNode(node.item.id);
    this.setExpanded(node.item.id, !this.isExpanded(node.item.id));
  };

  private renderNodes(
    nodes: TreeItem[],
    level: number,
    parentId: string | null,
    focusId: string,
  ): Array<TemplateResult | typeof nothing> {
    return nodes.map((item, index) => {
      if (!item || typeof item.id !== "string") return nothing;
      const children = Array.isArray(item.children) ? item.children : [];
      const hasChildren = children.length > 0;
      const expanded = hasChildren && this.isExpanded(item.id);
      const selected = this.selectSet.has(item.id);
      const disabled = this.itemDisabled(item);
      const indent = Number.isFinite(this.indent) ? Math.max(0, this.indent) : 16;

      return html`
        <div
          part="item"
          class="item"
          role="treeitem"
          data-tree-id=${item.id}
          aria-level=${level}
          aria-setsize=${nodes.length}
          aria-posinset=${index + 1}
          aria-expanded=${hasChildren ? String(expanded) : nothing}
          aria-selected=${this.selectionMode === "none" ? nothing : String(selected)}
          aria-disabled=${disabled ? "true" : nothing}
          tabindex=${focusId === item.id ? "0" : "-1"}
        >
          <div
            part="row"
            class="row"
            style="padding-inline-start: ${(level - 1) * indent}px"
            @click=${(event: MouseEvent) =>
              this.onRowClick(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
          >
            <span
              part="toggle"
              class="toggle ${expanded ? "expanded" : ""}"
              aria-hidden="true"
              ?hidden=${!hasChildren}
              @click=${(event: MouseEvent) =>
                this.onToggleClick(event, {
                  item,
                  level,
                  parentId,
                  hasChildren,
                })}
            >
              <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
                <path
                  d="M4.5 2.5 8 6l-3.5 3.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span part="label" class="label">${item.label}</span>
          </div>
          <div
            part="group"
            class="group ${this.showLines && hasChildren ? "has-lines" : ""}"
            role="group"
            ?hidden=${!expanded}
            style="--anga-tree-indent: ${indent}px"
          >
            ${expanded ? this.renderNodes(children, level + 1, item.id, focusId) : nothing}
          </div>
        </div>
      `;
    });
  }

  override render() {
    const nodes = this.visibleNodes();
    const focusId = this.effectiveFocusId(nodes);
    const hasItems = this.normalizedItems().length > 0;

    return html`
      <div
        part="root"
        class="root"
        role="tree"
        aria-label=${this.label || nothing}
        aria-multiselectable=${this.selectionMode === "multiple" ? "true" : nothing}
        aria-disabled=${this.disabled ? "true" : nothing}
        aria-describedby=${this.helpId}
        @keydown=${this.onKeydown}
      >
        ${this.renderNodes(this.normalizedItems(), 1, null, focusId)}
        <p part="empty" class="empty" ?hidden=${hasItems}>No items</p>
        <span id=${this.helpId} class="visually-hidden">
          Use the arrow keys to move between items. Right expands a branch, Left collapses it. Enter
          or Space selects the focused item.
        </span>
      </div>
    `;
  }
}

defineElement("anga-tree", AngaTree);
