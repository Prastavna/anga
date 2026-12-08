import { defineManifest } from "../../core/manifest.ts";

export const accordionItemManifest = defineManifest({
  tag: "anga-accordion-item",
  name: "AccordionItem",
  summary: "A titled section in an <anga-accordion>.",
  status: "stable",
  props: [
    { name: "value", type: "string", description: "Value reported to the parent accordion." },
    {
      name: "title",
      type: "string",
      description: "Visible trigger text. The title slot replaces it.",
    },
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the section is expanded.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Blocks toggling and sets aria-disabled on the trigger.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ open: boolean, value: string }",
      description: "Fired when the reader expands or collapses the section.",
    },
  ],
  slots: [
    { name: "title", description: "Custom trigger content, replacing the title prop." },
    { name: "", description: "(default) The content revealed when the section is open." },
  ],
  parts: [
    { name: "root", description: "The item wrapper." },
    { name: "header", description: "The row around the trigger." },
    { name: "trigger", description: "The native button that toggles the section." },
    { name: "icon", description: "The chevron that shows the section state." },
    { name: "panel", description: "The region that holds the content." },
    { name: "content", description: "The wrapper around the default slot." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Section text." },
    { name: "--anga-color-fg-muted", description: "Icon colour." },
    { name: "--anga-color-border", description: "Divider colour." },
    { name: "--anga-border-width", description: "Divider weight." },
    { name: "--anga-space-2", description: "Gap between the icon and the title." },
    { name: "--anga-space-3", description: "Trigger and panel padding." },
    { name: "--anga-font-size-sm", description: "Trigger text size." },
    { name: "--anga-focus-ring-width", description: "Trigger focus ring width." },
    { name: "--anga-focus-ring-color", description: "Trigger focus ring colour." },
  ],
  a11y: {
    role: "region",
    aria: ["aria-expanded", "aria-controls", "aria-labelledby", "aria-disabled"],
    keyboard: [
      { keys: "Enter / Space", action: "Toggle the section." },
      { keys: "Managed by parent", action: "Arrow keys move between items. See <anga-accordion>." },
    ],
    notes: [
      "The trigger is a native button with aria-expanded and aria-controls.",
      "The panel has role=region and is labelled by the trigger. It stays in the DOM and is hidden when closed.",
      "When disabled, the trigger sets aria-disabled and leaves the tab order.",
    ],
  },
});
