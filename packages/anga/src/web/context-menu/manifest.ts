import { defineManifest } from "../../core/manifest.ts";

export const contextMenuManifest = defineManifest({
  tag: "anga-context-menu",
  name: "ContextMenu",
  summary: "A top-layer menu that opens at the pointer or from the keyboard.",
  status: "stable",
  props: [
    {
      name: "label",
      type: "string",
      default: "Context menu",
      description: "Accessible name for the menu.",
    },
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the menu is open. Attribute-free; set it as a property.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the menu stays closed.",
    },
  ],
  events: [
    {
      name: "select",
      react: "onSelect",
      detail: "{ value: string }",
      description: "Fired when an enabled item is chosen.",
    },
    {
      name: "close",
      react: "onClose",
      detail: "{}",
      description: "Fired after the menu closes.",
    },
  ],
  slots: [
    { name: "", description: "(default) The target area for the context menu." },
    {
      name: "items",
      description: "<anga-menu-item>, <anga-menu-separator> and <anga-submenu> children.",
    },
  ],
  parts: [
    { name: "trigger", description: "Wrapper around the target area." },
    { name: "panel", description: "The top-layer role=menu surface." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Menu surface." },
    { name: "--anga-color-fg", description: "Menu text colour." },
    { name: "--anga-color-border-strong", description: "Menu border." },
    { name: "--anga-radius-md", description: "Menu corner radius." },
    { name: "--anga-shadow-popover", description: "Menu shadow." },
    { name: "--anga-context-menu-max-height", description: "Maximum menu height." },
  ],
  a11y: {
    role: "menu / menuitem",
    aria: ["aria-label", "aria-disabled"],
    keyboard: [
      { keys: "Shift+F10 / ContextMenu", action: "Open the menu at the centre of the target." },
      { keys: "ArrowDown / ArrowUp", action: "Move between items, wrapping." },
      { keys: "Home / End", action: "Move to the first/last enabled item." },
      { keys: "Enter / Space", action: "Choose the focused item." },
      { keys: "Escape", action: "Close the menu." },
    ],
    notes: [
      "The native context menu is prevented only while this component handles the event.",
      "The panel is a manual top-layer popover, positioned at the pointer coordinates.",
      "Items are real <anga-menu-item> elements, so they keep their roles and states.",
    ],
  },
});
