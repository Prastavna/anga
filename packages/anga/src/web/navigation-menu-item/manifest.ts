import { defineManifest } from "../../core/manifest.ts";

export const navigationMenuItemManifest = defineManifest({
  tag: "anga-navigation-menu-item",
  name: "NavigationMenuItem",
  summary: "A navigation trigger and its top-layer panel of links.",
  status: "stable",
  props: [
    { name: "label", type: "string", default: "", description: "Text on the trigger button." },
    {
      name: "value",
      type: "string",
      description: "Value reported through the open-change event.",
    },
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the panel is open. Attribute-free; set it as a property.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Blocks opening and the trigger.",
    },
  ],
  events: [
    {
      name: "open-change",
      react: "onOpenChange",
      detail: "{ open: boolean }",
      description: "Fired when the panel opens or closes.",
    },
  ],
  slots: [
    {
      name: "",
      description: "(default) The links and controls shown inside the panel.",
    },
  ],
  parts: [
    { name: "root", description: "The item wrapper." },
    { name: "trigger", description: "The native button that toggles the panel." },
    { name: "indicator", description: "The chevron that shows the panel state." },
    { name: "panel", description: "The top-layer popover surface." },
    { name: "content", description: "The wrapper around the default slot." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Trigger text." },
    { name: "--anga-color-fg-muted", description: "Indicator and secondary text." },
    { name: "--anga-color-bg", description: "Panel surface." },
    { name: "--anga-color-border-strong", description: "Panel border." },
    { name: "--anga-border-width", description: "Panel border weight." },
    { name: "--anga-radius-md", description: "Panel corner radius." },
    { name: "--anga-shadow-popover", description: "Panel shadow." },
    { name: "--anga-space-1", description: "Gap between the label and the indicator." },
    { name: "--anga-space-2", description: "Trigger block padding." },
    { name: "--anga-space-3", description: "Trigger inline padding and panel padding." },
    { name: "--anga-font-size-sm", description: "Trigger text size." },
    { name: "--anga-focus-ring-width", description: "Trigger focus ring width." },
    { name: "--anga-focus-ring-color", description: "Trigger focus ring colour." },
  ],
  a11y: {
    role: "group (trigger button plus panel)",
    aria: ["aria-haspopup", "aria-expanded", "aria-controls", "aria-disabled"],
    keyboard: [
      { keys: "Enter / Space", action: "Toggle the panel." },
      { keys: "ArrowDown", action: "Open the panel and focus the first link or button." },
      { keys: "Escape", action: "Close the panel and return focus to the trigger." },
    ],
    notes: [
      "The panel is a top-layer popover so it is not clipped by an ancestor.",
      "The panel does not trap focus. Selecting a link or button inside it closes the panel.",
      "A pointerdown outside the item and a focus move outside the item also close the panel.",
    ],
  },
});
