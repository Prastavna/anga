import { defineManifest } from "../../core/manifest.ts";

export const directionManifest = defineManifest({
  tag: "anga-direction",
  name: "Direction",
  summary: "A direction provider for a subtree.",
  status: "stable",
  props: [
    {
      name: "dir",
      type: "string",
      reflect: true,
      default: "ltr",
      description: "ltr | rtl | auto.",
    },
    {
      name: "as",
      type: "string",
      reflect: true,
      default: "div",
      description: "div | span | section.",
    },
  ],
  events: [],
  slots: [{ name: "(default)", description: "Content in the chosen direction." }],
  parts: [{ name: "root", description: "The wrapper that carries the content." }],
  tokens: [],
  a11y: {
    role: "none (direction provider)",
    aria: [],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "The component sets the native dir attribute on the host. It adds no role.",
      "Use getDirection(element) when script needs the resolved direction.",
    ],
  },
});
