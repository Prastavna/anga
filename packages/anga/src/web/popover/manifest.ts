import { defineManifest } from "../../core/manifest.ts";

export const popoverManifest = defineManifest({
  tag: "anga-popover",
  name: "Popover",
  summary:
    "A non-modal anchored surface in the top layer, for citations, context cards, model pickers and other disclosure content.",
  status: "experimental",
  props: [
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the panel is open. Attribute-free; set it as a property.",
    },
    {
      name: "placement",
      type: "string",
      reflect: true,
      default: "bottom-start",
      description: "Preferred placement; flips when it would overflow.",
    },
    {
      name: "offset",
      type: "number",
      default: 6,
      description: "Gap between the trigger and the panel in pixels.",
    },
    {
      name: "label",
      type: "string",
      default: "Popover",
      description: "Accessible name of the panel while it has a dialog or region role.",
    },
    {
      name: "panelRole",
      type: "string",
      attribute: "panel-role",
      reflect: true,
      default: "dialog",
      description: "dialog | region | none. `none` leaves the content's own semantics alone.",
    },
    {
      name: "focusOnOpen",
      type: "boolean",
      attribute: "focus-on-open",
      reflect: true,
      default: false,
      description: "Move focus to the first focusable element in the content, or to the panel.",
    },
    {
      name: "dismissible",
      type: "boolean",
      reflect: true,
      default: true,
      description: "Close on outside pointerdown and Escape.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ open: boolean }",
      description: "Fired when the reader opens or dismisses the popover.",
    },
  ],
  slots: [
    { name: "trigger", description: "The element that opens the popover. Required." },
    { name: "", description: "(default) The panel content." },
  ],
  parts: [
    { name: "trigger", description: "Wrapper around the trigger slot." },
    { name: "panel", description: "The top-layer surface." },
  ],
  tokens: [
    { name: "--anga-popover-max-width", description: "Maximum panel width." },
    { name: "--anga-popover-max-height", description: "Maximum panel height before it scrolls." },
    { name: "--anga-color-bg", description: "Panel surface." },
    { name: "--anga-color-fg", description: "Panel text." },
    { name: "--anga-color-border-strong", description: "Panel border." },
    { name: "--anga-border-width", description: "Panel border weight." },
    { name: "--anga-radius-md", description: "Panel corner radius." },
    { name: "--anga-shadow-popover", description: "Panel shadow." },
    { name: "--anga-space-3", description: "Panel padding." },
    { name: "--anga-font-size-sm", description: "Panel text size." },
  ],
  a11y: {
    role: "dialog (non-modal), region or none",
    aria: ["aria-label", "aria-expanded", "aria-haspopup"],
    keyboard: [
      { keys: "Enter / Space / Click", action: "Toggle the panel from the trigger." },
      { keys: "ArrowDown", action: "Open the panel and move focus to its first focusable item." },
      { keys: "Escape", action: "Close the panel and return focus to the trigger." },
      { keys: "Tab / Shift+Tab", action: "Move through the panel content. Focus is not trapped." },
    ],
    notes: [
      "The panel is a manual top-layer popover, so it is never clipped by a dialog or scroll container.",
      "The popover is non-modal. Use <anga-dialog> when the app needs a focus trap and inert background.",
      "The trigger receives aria-haspopup and aria-expanded. aria-controls is omitted because the panel lives in a shadow root and cross-root id references do not resolve.",
      "Set panel-role=none when the content already carries its own list, menu or region semantics.",
      "Setting open programmatically does not emit change; reader toggles do.",
    ],
  },
});
