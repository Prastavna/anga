import { css, html, nothing, type TemplateResult } from "lit";
import { AngaElement } from "../../core/base.ts";
import { defineElement } from "../../core/define.ts";
import { iconTemplate } from "../../core/icon-render.ts";
import { nextId } from "../../core/ids.ts";
import { message } from "../../core/messages.ts";
import { baseStyles } from "../../core/styles.ts";
import { treeManifest } from "./manifest.ts";

export interface TreeItem {
  id: string;
  label: string;
  children?: TreeItem[];
  disabled?: boolean;
  expanded?: boolean;
  selected?: boolean;
  checked?: boolean;
  /** Marks a lazy branch: children arrive after the `load` event. */
  hasChildren?: boolean;
}

export type TreeDropPosition = "before" | "after" | "inside";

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
    checkable: { type: Boolean, reflect: true },
    checked: { type: Array, attribute: false },
    dragAndDrop: { type: Boolean, attribute: "drag-and-drop", reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  declare items: TreeItem[];
  declare selectionMode: string;
  declare selected: string[];
  declare expanded: string[];
  declare label: string;
  declare indent: number;
  declare showLines: boolean;
  declare checkable: boolean;
  declare checked: string[];
  declare dragAndDrop: boolean;
  declare disabled: boolean;

  private readonly helpId = nextId("anga-tree-help");
  private expandSet = new Set<string>();
  private selectSet = new Set<string>();
  private checkedSet = new Set<string>();
  private loadingSet = new Set<string>();
  private stateInitialized = false;
  private focusedId = "";
  private dragId = "";
  private dropTarget: { id: string; position: TreeDropPosition } | null = null;

  constructor() {
    super();
    this.items = [];
    this.selectionMode = "single";
    this.selected = [];
    this.expanded = [];
    this.label = "Tree";
    this.indent = 16;
    this.showLines = false;
    this.checkable = false;
    this.checked = [];
    this.dragAndDrop = false;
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
        transition: transform var(--anga-duration-fast, 120ms) var(--anga-ease-standard, ease);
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

      .checkbox {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        inline-size: 1rem;
        block-size: 1rem;
        background: var(--anga-color-bg, #fff);
        border: var(--anga-border-width, 1px) solid
          var(--anga-color-border-strong, oklch(0.829 0.025 265.6));
        border-radius: var(--anga-radius-sm, 0rem);
        color: var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .checkbox[data-state="true"],
      .checkbox[data-state="mixed"] {
        background: var(--anga-color-accent, oklch(0.289 0.062 263.9));
        color: var(--anga-color-bg, #fff);
      }

      .checkbox svg {
        inline-size: 0.75rem;
        block-size: 0.75rem;
      }

      .loading {
        margin: 0;
        padding-block: 0.25rem;
        padding-inline-start: calc(var(--anga-tree-indent, 16px) * 2);
        color: var(--anga-color-fg-muted, oklch(0.475 0.048 265.2));
        font-size: var(--anga-font-size-xs, 0.75rem);
      }

      .item[data-dragging="true"] > .row {
        opacity: 0.5;
      }

      .item[data-drop="inside"] > .row {
        outline: var(--anga-focus-ring-width, 2px) dashed
          var(--anga-color-accent, oklch(0.289 0.062 263.9));
        outline-offset: -2px;
      }

      .item[data-drop="before"] > .row {
        box-shadow: inset 0 2px 0 var(--anga-color-accent, oklch(0.289 0.062 263.9));
      }

      .item[data-drop="after"] > .row {
        box-shadow: inset 0 -2px 0 var(--anga-color-accent, oklch(0.289 0.062 263.9));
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

      @media (forced-colors: active) {
        .checkbox {
          border-color: ButtonText;
        }

        .checkbox[data-state="true"],
        .checkbox[data-state="mixed"] {
          background: Highlight;
          color: HighlightText;
          forced-color-adjust: none;
        }

        .item[aria-selected="true"] > .row {
          background: Highlight;
          color: HighlightText;
          forced-color-adjust: none;
        }

        .item[data-drop] > .row {
          outline: 2px solid Highlight;
          outline-offset: -2px;
        }

        .toggle {
          color: ButtonText;
        }

        .loading {
          color: CanvasText;
        }
      }
    `,
  ];

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (!this.stateInitialized) {
      this.seedSets(this.normalizedItems());
      for (const id of this.idsFrom(this.expanded)) this.expandSet.add(id);
      for (const id of this.idsFrom(this.selected)) this.selectSet.add(id);
      for (const id of this.idsFrom(this.checked)) this.checkedSet.add(id);
      this.stateInitialized = true;
      return;
    }

    if (changed.has("items")) {
      // Async branches arrive as new items. Keep the open and checked state,
      // seed flags from the new data and forget ids that left the tree.
      this.seedSets(this.normalizedItems());
      const live = new Set(this.allIds(this.normalizedItems()));
      for (const set of [this.expandSet, this.selectSet, this.checkedSet]) {
        for (const id of set) {
          if (!live.has(id)) set.delete(id);
        }
      }
      for (const id of this.loadingSet) {
        const item = this.findItem(id);
        if (!item || this.childrenOf(item).length > 0) this.loadingSet.delete(id);
      }
      // A lazy branch that now has children derives its check state from them.
      for (const id of this.checkedSet) {
        const item = this.findItem(id);
        if (item && this.childrenOf(item).length > 0) this.checkedSet.delete(id);
      }
      if (changed.has("expanded")) this.expandSet = new Set(this.idsFrom(this.expanded));
      if (changed.has("selected")) this.selectSet = new Set(this.idsFrom(this.selected));
      if (changed.has("checked")) this.checkedSet = new Set(this.idsFrom(this.checked));
      return;
    }

    if (changed.has("expanded")) this.expandSet = new Set(this.idsFrom(this.expanded));
    if (changed.has("selected")) this.selectSet = new Set(this.idsFrom(this.selected));
    if (changed.has("checked")) this.checkedSet = new Set(this.idsFrom(this.checked));
  }

  private seedSets(list: TreeItem[]): void {
    for (const item of list) {
      if (!item || typeof item.id !== "string") continue;
      if (item.expanded) this.expandSet.add(item.id);
      if (item.selected) this.selectSet.add(item.id);
      if (item.checked) this.checkedSet.add(item.id);
      if (Array.isArray(item.children)) this.seedSets(item.children);
    }
  }

  private allIds(list: TreeItem[]): string[] {
    const ids: string[] = [];
    const walk = (nodes: TreeItem[]): void => {
      for (const node of nodes) {
        if (!node || typeof node.id !== "string") continue;
        ids.push(node.id);
        if (Array.isArray(node.children)) walk(node.children);
      }
    };
    walk(list);
    return ids;
  }

  private findItem(id: string): TreeItem | undefined {
    let found: TreeItem | undefined;
    const walk = (list: TreeItem[]): void => {
      for (const item of list) {
        if (found) return;
        if (item?.id === id) {
          found = item;
          return;
        }
        if (Array.isArray(item?.children)) walk(item.children);
      }
    };
    walk(this.normalizedItems());
    return found;
  }

  private childrenOf(item: TreeItem): TreeItem[] {
    return Array.isArray(item.children) ? item.children : [];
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

  /** Enabled leaf ids under an item; lazy branches count as leaves. */
  private leafIds(item: TreeItem): string[] {
    const ids: string[] = [];
    const walk = (node: TreeItem): void => {
      if (!node || typeof node.id !== "string" || node.disabled) return;
      const children = this.childrenOf(node);
      if (children.length === 0) {
        ids.push(node.id);
        return;
      }
      for (const child of children) walk(child);
    };
    walk(item);
    return ids;
  }

  private checkState(item: TreeItem): "true" | "false" | "mixed" {
    const ids = this.leafIds(item);
    if (ids.length === 0) return "false";
    const hits = ids.filter((id) => this.checkedSet.has(id)).length;
    if (hits === 0) return "false";
    return hits === ids.length ? "true" : "mixed";
  }

  private toggleCheck(item: TreeItem): void {
    if (!this.checkable || this.itemDisabled(item)) return;
    const ids = this.leafIds(item);
    if (ids.length === 0) return;
    const next = new Set(this.checkedSet);
    if (this.checkState(item) === "true") {
      for (const id of ids) next.delete(id);
    } else {
      for (const id of ids) next.add(id);
    }
    this.checkedSet = next;
    this.checked = [...next];
    this.emit("check", { checked: [...next] });
  }

  private isDescendant(item: TreeItem, id: string): boolean {
    return this.childrenOf(item).some((child) => child?.id === id || this.isDescendant(child, id));
  }

  private canDrop(targetId: string): boolean {
    if (!this.dragId || this.dragId === targetId) return false;
    const dragged = this.findItem(this.dragId);
    if (!dragged) return false;
    return !this.isDescendant(dragged, targetId);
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
        const children = this.childrenOf(item);
        nodes.push({
          item,
          level,
          parentId,
          hasChildren: children.length > 0 || item.hasChildren === true,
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
    if (expanded) this.maybeLoad(id);
    this.emit("expand", { id, expanded });
  }

  /** Ask for lazy children once, when a marked branch opens for the first time. */
  private maybeLoad(id: string): void {
    const item = this.findItem(id);
    if (!item || !item.hasChildren) return;
    if (this.childrenOf(item).length > 0 || this.loadingSet.has(id)) return;
    this.loadingSet.add(id);
    this.emit("load", { id, item });
  }

  private selectNode(node: VisibleNode): void {
    if (this.disabled || node.item.disabled) return;
    if (this.checkable) {
      this.toggleCheck(node.item);
      return;
    }
    if (this.selectionMode === "none") return;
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

  private onDragStart = (event: DragEvent, node: VisibleNode): void => {
    if (!this.dragAndDrop || this.itemDisabled(node.item)) {
      event.preventDefault();
      return;
    }
    this.dragId = node.item.id;
    this.dropTarget = null;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", node.item.id);
    }
    this.requestUpdate();
  };

  private onDragOver = (event: DragEvent, node: VisibleNode): void => {
    if (!this.dragAndDrop || !this.canDrop(node.item.id)) return;
    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();
    const ratio = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
    const branch = node.hasChildren || this.childrenOf(node.item).length > 0;
    let position: TreeDropPosition;
    if (ratio < 0.25) position = "before";
    else if (ratio > 0.75) position = "after";
    else position = branch ? "inside" : "after";

    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    if (this.dropTarget?.id !== node.item.id || this.dropTarget.position !== position) {
      this.dropTarget = { id: node.item.id, position };
      this.requestUpdate();
    }
  };

  private onDrop = (event: DragEvent, node: VisibleNode): void => {
    if (!this.dragAndDrop || !this.canDrop(node.item.id)) return;
    event.preventDefault();
    const position = this.dropTarget?.id === node.item.id ? this.dropTarget.position : "after";
    const id = this.dragId;
    this.dragId = "";
    this.dropTarget = null;
    this.emit("move", { id, targetId: node.item.id, position });
    this.requestUpdate();
  };

  private onDragEnd = (): void => {
    if (!this.dragId && !this.dropTarget) return;
    this.dragId = "";
    this.dropTarget = null;
    this.requestUpdate();
  };

  private onDragLeave = (event: DragEvent, node: VisibleNode): void => {
    if (this.dropTarget?.id !== node.item.id) return;
    const row = event.currentTarget as HTMLElement;
    const related = event.relatedTarget;
    if (related instanceof Node && row.contains(related)) return;
    this.dropTarget = null;
    this.requestUpdate();
  };

  /** Keyboard fallback for drag-and-drop: Alt+Arrow moves among siblings. */
  private moveAmongSiblings(node: VisibleNode, direction: 1 | -1): void {
    const siblings = this.visibleNodes().filter(
      (candidate) => candidate.level === node.level && candidate.parentId === node.parentId,
    );
    const index = siblings.findIndex((candidate) => candidate.item.id === node.item.id);
    const target = siblings[index + direction];
    if (!target) return;
    this.emit("move", {
      id: node.item.id,
      targetId: target.item.id,
      position: direction < 0 ? "before" : "after",
    });
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const node = this.nodeFromEvent(event);
    if (!node) return;

    if (
      this.dragAndDrop &&
      event.altKey &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      event.preventDefault();
      this.moveAmongSiblings(node, event.key === "ArrowUp" ? -1 : 1);
      return;
    }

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
      const children = this.childrenOf(item);
      const hasChildren = children.length > 0 || item.hasChildren === true;
      const expanded = hasChildren && this.isExpanded(item.id);
      const selected = this.selectSet.has(item.id);
      const disabled = this.itemDisabled(item);
      const indent = Number.isFinite(this.indent) ? Math.max(0, this.indent) : 16;
      const checkState = this.checkable ? this.checkState(item) : null;
      const drop = this.dropTarget?.id === item.id ? this.dropTarget.position : null;
      const loading = this.loadingSet.has(item.id) && children.length === 0;

      return html`
        <div
          part="item"
          class="item"
          role="treeitem"
          data-tree-id=${item.id}
          data-drop=${drop ?? nothing}
          data-dragging=${this.dragId === item.id ? "true" : nothing}
          aria-level=${level}
          aria-setsize=${nodes.length}
          aria-posinset=${index + 1}
          aria-expanded=${hasChildren ? String(expanded) : nothing}
          aria-selected=${
            this.checkable || this.selectionMode === "none" ? nothing : String(selected)
          }
          aria-checked=${checkState ?? nothing}
          aria-disabled=${disabled ? "true" : nothing}
          tabindex=${focusId === item.id ? "0" : "-1"}
        >
          <div
            part="row"
            class="row"
            style="padding-inline-start: ${(level - 1) * indent}px"
            draggable=${this.dragAndDrop && !disabled ? "true" : "false"}
            @click=${(event: MouseEvent) =>
              this.onRowClick(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
            @dragstart=${(event: DragEvent) =>
              this.onDragStart(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
            @dragover=${(event: DragEvent) =>
              this.onDragOver(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
            @dragleave=${(event: DragEvent) =>
              this.onDragLeave(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
            @drop=${(event: DragEvent) =>
              this.onDrop(event, {
                item,
                level,
                parentId,
                hasChildren,
              })}
            @dragend=${this.onDragEnd}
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
              ${iconTemplate("chevron-right")}
            </span>
            ${
              this.checkable
                ? html`<span
                    part="checkbox"
                    class="checkbox"
                    data-state=${checkState}
                    aria-hidden="true"
                  >
                    ${
                      checkState === "true"
                        ? iconTemplate("check", { strokeWidth: 3 })
                        : checkState === "mixed"
                          ? iconTemplate("minus", { strokeWidth: 3 })
                          : nothing
                    }
                  </span>`
                : nothing
            }
            <span part="label" class="label">${item.label}</span>
          </div>
          <div
            part="group"
            class="group ${this.showLines && hasChildren ? "has-lines" : ""}"
            role="group"
            ?hidden=${!expanded}
            style="--anga-tree-indent: ${indent}px"
          >
            ${
              expanded
                ? loading
                  ? html`<p part="loading" class="loading" role="status">${message("loading")}</p>`
                  : this.renderNodes(children, level + 1, item.id, focusId)
                : nothing
            }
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
        aria-multiselectable=${
          this.selectionMode === "multiple" && !this.checkable ? "true" : nothing
        }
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
