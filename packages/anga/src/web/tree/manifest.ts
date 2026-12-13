import { defineManifest } from "../../core/manifest.ts";

export const treeManifest = defineManifest({
  tag: "anga-tree",
  name: "Tree",
  summary:
    "A hierarchical list with roving focus, expandable branches and single or multiple selection.",
  status: "experimental",
  props: [
    {
      name: "items",
      type: "array",
      attribute: false,
      description:
        "Tree data ({ id, label, children?, disabled?, expanded?, selected?, checked?, hasChildren? }[]). Children are rendered as nested groups; hasChildren marks a lazy branch.",
    },
    {
      name: "selectionMode",
      type: "string",
      attribute: "selection-mode",
      reflect: true,
      default: "single",
      description: "single | multiple | none. none keeps the tree navigable without selection.",
    },
    {
      name: "selected",
      type: "array",
      attribute: false,
      description: "Ids of the selected items. Updated and reported through the select event.",
    },
    {
      name: "expanded",
      type: "array",
      attribute: false,
      description: "Ids of the expanded branches. Updated and reported through the expand event.",
    },
    {
      name: "label",
      type: "string",
      default: "Tree",
      description: "Accessible name for the tree.",
    },
    {
      name: "indent",
      type: "number",
      default: 16,
      description: "Indent of each nesting level in pixels.",
    },
    {
      name: "showLines",
      type: "boolean",
      attribute: "show-lines",
      reflect: true,
      default: false,
      description: "Draws a guide line beside nested groups.",
    },
    {
      name: "checkable",
      type: "boolean",
      reflect: true,
      default: false,
      description:
        "Renders a tri-state checkbox on every item. Parent state is derived from its enabled leaves; toggling a parent checks or clears all of them. Checkable trees use aria-checked instead of aria-selected.",
    },
    {
      name: "checked",
      type: "array",
      attribute: false,
      description: "Ids of the checked leaves. Updated and reported through the check event.",
    },
    {
      name: "dragAndDrop",
      type: "boolean",
      attribute: "drag-and-drop",
      reflect: true,
      default: false,
      description:
        "Makes rows draggable and droppable. The element never moves data: it reports a move event. Alt+ArrowUp/Down is the keyboard equivalent.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables selection, expansion and keyboard navigation for the whole tree.",
    },
  ],
  events: [
    {
      name: "select",
      react: "onSelect",
      detail: "{ selected: string[] }",
      description: "Fired when the selection changes.",
    },
    {
      name: "expand",
      react: "onExpand",
      detail: "{ id: string, expanded: boolean }",
      description: "Fired when a branch is expanded or collapsed.",
    },
    {
      name: "load",
      react: "onLoad",
      detail: "{ id: string, item: TreeItem }",
      description:
        "Fired once when a lazy branch opens. Set items with the loaded children; the loading row clears itself.",
    },
    {
      name: "check",
      react: "onCheck",
      detail: "{ checked: string[] }",
      description: "Fired when a checkbox or a parent checkbox changes.",
    },
    {
      name: "move",
      react: "onMove",
      detail: '{ id: string, targetId: string, position: "before" | "after" | "inside" }',
      description:
        "Fired on drop and on Alt+Arrow reordering. Update items yourself; the tree does not mutate the data.",
    },
  ],
  slots: [],
  parts: [
    { name: "root", description: "The element carrying role=tree." },
    { name: "item", description: "One treeitem, including its row and nested group." },
    { name: "row", description: "The clickable row inside a treeitem." },
    {
      name: "toggle",
      description: "The expand/collapse affordance. Decorative; the treeitem owns aria-expanded.",
    },
    { name: "label", description: "The item text." },
    {
      name: "checkbox",
      description: "The decorative tri-state box; the treeitem owns aria-checked.",
    },
    { name: "loading", description: "The status row shown while a lazy branch loads." },
    {
      name: "group",
      description: "A nested group of child treeitems. Hidden when the branch is collapsed.",
    },
    { name: "empty", description: "Message shown when the tree has no items." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Hover surface for a row." },
    { name: "--anga-color-bg", description: "Checkbox surface." },
    { name: "--anga-color-border-strong", description: "Checkbox border." },
    { name: "--anga-color-accent", description: "Selected row tint and expander colour." },
    { name: "--anga-color-fg", description: "Item text." },
    { name: "--anga-color-fg-muted", description: "Expander icon and empty message." },
    { name: "--anga-color-border", description: "Guide line beside nested groups." },
    { name: "--anga-border-width", description: "Guide line weight." },
    { name: "--anga-radius-sm", description: "Row corner radius." },
    { name: "--anga-space-1", description: "Gap between the expander and the label." },
    { name: "--anga-font-size-sm", description: "Item text size." },
    { name: "--anga-font-size-xs", description: "Loading row text size." },
    { name: "--anga-focus-ring-width", description: "Focus ring weight." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
    { name: "--anga-focus-ring-offset", description: "Focus ring offset." },
  ],
  a11y: {
    role: "tree / treeitem / group",
    aria: [
      "aria-label",
      "aria-expanded",
      "aria-selected",
      "aria-level",
      "aria-setsize",
      "aria-posinset",
      "aria-disabled",
      "aria-multiselectable",
      "aria-checked",
      "aria-describedby",
    ],
    keyboard: [
      {
        keys: "ArrowDown / ArrowUp",
        action: "Move to the next/previous visible item. Disabled items are skipped.",
      },
      { keys: "ArrowRight", action: "Expand a collapsed branch, or move to its first child." },
      { keys: "ArrowLeft", action: "Collapse an expanded branch, or move to the parent." },
      { keys: "Home / End", action: "Move to the first/last visible item." },
      {
        keys: "Enter / Space",
        action:
          "Select the focused item, toggle it in multiple mode, or toggle its checkbox in a checkable tree.",
      },
      {
        keys: "Alt + ArrowUp / ArrowDown",
        action:
          "With dragAndDrop, reports a move before/after the previous or next sibling. The app applies it.",
      },
      { keys: "*", action: "Expand all siblings of the focused item." },
      { keys: "Tab", action: "Leaves the tree. Exactly one treeitem is in the tab sequence." },
    ],
    notes: [
      "Roving tabindex: the focused treeitem has tabindex=0 and every other treeitem has -1.",
      "The tree is rendered from data, so nesting, ids and ARIA relationships stay inside one shadow root.",
      "Parent items expose aria-expanded; leaves omit it. aria-selected is omitted in none mode and in checkable trees.",
      "Lazy branches expose aria-expanded before their children exist, show a status row while loading and emit load once.",
      "Drag and drop is pointer-only by default; Alt+ArrowUp/Down gives keyboard users the same move event.",
    ],
  },
});
