import { defineManifest } from "../../core/manifest.ts";

export const kbdManifest = defineManifest({
  tag: "anga-kbd",
  name: "Kbd",
  summary: "A keyboard key or shortcut label.",
  status: "stable",
  props: [
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md.",
    },
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "default",
      description: "default | outline.",
    },
  ],
  events: [],
  slots: [{ name: "(default)", description: "Key or shortcut text." }],
  parts: [{ name: "kbd", description: "The key surface." }],
  tokens: [
    { name: "--anga-font-mono", description: "Key text font." },
    { name: "--anga-font-size-xs", description: "Key text size." },
    { name: "--anga-color-fg", description: "Key text." },
    { name: "--anga-color-bg-subtle", description: "Default key surface." },
    { name: "--anga-color-border-strong", description: "Key border." },
    { name: "--anga-radius-sm", description: "Key corner radius." },
    { name: "--anga-space-1", description: "Small key padding." },
    { name: "--anga-space-2", description: "Default key padding." },
    { name: "--anga-border-width", description: "Key border weight." },
  ],
  a11y: {
    role: "none (native kbd)",
    aria: [],
    keyboard: [{ keys: "None", action: "Static text. Not focusable." }],
    notes: [
      "The component renders a native `<kbd>` element. Use it for a key or a shortcut, not for an action.",
    ],
  },
});
