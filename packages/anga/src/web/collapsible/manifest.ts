import { defineManifest } from "../../core/manifest.ts";

export const collapsibleManifest = defineManifest({
  tag: "anga-collapsible",
  name: "Collapsible",
  summary: "A disclosure that shows or hides content from an author-provided trigger.",
  status: "stable",
  props: [
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the content is shown.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description:
        "Blocks toggling, sets aria-disabled and removes the trigger from the tab order.",
    },
    { name: "label", type: "string", description: "Accessible name for the disclosure group." },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ open: boolean }",
      description: "Fired when the reader expands or collapses the content.",
    },
  ],
  slots: [
    { name: "trigger", description: "The author-provided button that toggles the content." },
    { name: "", description: "(default) The content revealed when open." },
  ],
  parts: [
    { name: "root", description: "The disclosure wrapper." },
    { name: "trigger", description: "Wrapper around the trigger slot." },
    { name: "panel", description: "The content region. It stays in the DOM when closed." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Content text." },
    { name: "--anga-font-size-sm", description: "Content text size." },
    { name: "--anga-space-2", description: "Space above the content." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-expanded", "aria-controls", "aria-disabled"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves focus to the author-provided trigger." },
      { keys: "Enter / Space", action: "Toggle the content." },
      { keys: "Escape", action: "Does not close. This is a disclosure, not a popover." },
    ],
    notes: [
      "The trigger is a light-DOM button. The element binds aria-expanded and aria-controls to it.",
      "The panel remains in the DOM so aria-controls always points at a real node.",
      "When disabled, the trigger sets aria-disabled and leaves the tab order.",
    ],
  },
});
