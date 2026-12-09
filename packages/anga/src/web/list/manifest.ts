import { defineManifest } from "../../core/manifest.ts";

export const listManifest = defineManifest({
  tag: "anga-list",
  name: "List",
  summary: "A vertical list of rows with links, actions or single and multiple selection.",
  status: "experimental",
  props: [
    {
      name: "items",
      type: "array",
      attribute: false,
      description:
        "Rows ({ id, title, description?, meta?, href?, disabled?, selected? }). The element renders every row.",
    },
    {
      name: "selectionMode",
      type: "string",
      attribute: "selection-mode",
      reflect: true,
      default: "none",
      description: "none | single | multiple. Adds a native radio or checkbox per row.",
    },
    {
      name: "selected",
      type: "array",
      attribute: false,
      description: "Ids of the selected rows. Update it from the select event.",
    },
    {
      name: "bordered",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Adds a border around the list and rules between rows.",
    },
    {
      name: "dense",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Reduces the row padding.",
    },
    {
      name: "label",
      type: "string",
      default: "List",
      description: "Accessible name for the list.",
    },
  ],
  events: [
    {
      name: "select",
      react: "onSelect",
      detail: "{ selected: string[] }",
      description: "Fired when a row or its selection control changes.",
    },
  ],
  slots: [],
  parts: [
    { name: "root", description: "Outer wrapper." },
    { name: "list", description: "The native list." },
    { name: "item", description: "A row." },
    { name: "content", description: "The row text block." },
    { name: "title", description: "The row title." },
    { name: "description", description: "The optional row description." },
    { name: "meta", description: "The optional trailing text." },
    { name: "action", description: "The selection control wrapper." },
    { name: "empty", description: "The empty row. It is hidden when items exist." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Selected row background." },
    { name: "--anga-color-border", description: "List border and row rules." },
    { name: "--anga-color-fg", description: "Row title and action text." },
    { name: "--anga-color-fg-muted", description: "Description, meta and empty text." },
    { name: "--anga-color-accent", description: "Selection control accent." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "List corner radius." },
    { name: "--anga-space-2", description: "Gap inside a row and list padding." },
    { name: "--anga-space-3", description: "Row padding." },
    { name: "--anga-font-size-sm", description: "Title text size." },
    { name: "--anga-font-size-xs", description: "Description and meta text size." },
  ],
  a11y: {
    role: "list",
    aria: ["aria-label", "aria-pressed", "aria-disabled"],
    keyboard: [
      {
        keys: "Tab / Shift+Tab",
        action: "Moves focus through row links, buttons and selection controls.",
      },
      { keys: "Enter", action: "Follows a link row or activates a selectable row." },
      {
        keys: "Space",
        action: "Activates a selectable row or toggles its native checkbox or radio.",
      },
    ],
    notes: [
      "Uses a native <ul>. Each row is a link, a button or a plain block, so the platform supplies focus and activation.",
      "A disabled row keeps its place in the list but ignores activation.",
      "Selection updates the selected array and emits select. The app can store the value or pass it back.",
    ],
  },
});
