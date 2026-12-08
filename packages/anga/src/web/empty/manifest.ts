import { defineManifest } from "../../core/manifest.ts";

export const emptyManifest = defineManifest({
  tag: "anga-empty",
  name: "Empty",
  summary: "An empty-state block with media, title, description and actions.",
  status: "stable",
  props: [
    { name: "title", type: "string", description: "Short headline. The title slot replaces it." },
    {
      name: "description",
      type: "string",
      description: "One or two sentences of guidance. The description slot replaces it.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
    {
      name: "bordered",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Draws a dashed frame around the block.",
    },
  ],
  events: [],
  slots: [
    { name: "icon", description: "Illustration or icon above the title." },
    { name: "title", description: "Custom headline content." },
    { name: "description", description: "Custom supporting content." },
    { name: "actions", description: "Buttons or links that resolve the empty state." },
  ],
  parts: [
    { name: "root", description: "The empty-state block." },
    { name: "icon", description: "Wrapper around the icon slot." },
    { name: "title", description: "Title wrapper." },
    { name: "description", description: "Description wrapper." },
    { name: "actions", description: "Actions wrapper." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Title text." },
    { name: "--anga-color-fg-muted", description: "Description and icon." },
    { name: "--anga-color-border", description: "Bordered frame." },
    { name: "--anga-border-width", description: "Frame weight." },
    { name: "--anga-radius-md", description: "Frame radius." },
    { name: "--anga-space-4", description: "Block padding." },
    { name: "--anga-font-size-lg", description: "Title size." },
  ],
  a11y: {
    role: "group",
    aria: [],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves through any actions in the actions slot." },
    ],
    notes: [
      "The block is a labelled group. When the empty state appears after an action, put it in a live region or move focus to its heading.",
      "The description should tell the reader what to do next, not restate that the list is empty.",
    ],
  },
});
