import { defineManifest } from "../../core/manifest.ts";

export const tooltipManifest = defineManifest({
  tag: "anga-tooltip",
  name: "Tooltip",
  summary: "A short description shown on hover or focus, dismissed with Escape.",
  status: "experimental",
  props: [
    { name: "content", type: "string", reflect: true, description: "Tooltip text. Required." },
    {
      name: "placement",
      type: "string",
      reflect: true,
      default: "top",
      description: "Preferred placement; flips when it would overflow.",
    },
    {
      name: "delay",
      type: "number",
      default: 300,
      description: "Hover delay in ms. Focus shows the tooltip immediately.",
    },
    { name: "disabled", type: "boolean", reflect: true, description: "Never show the tooltip." },
  ],
  events: [],
  slots: [{ name: "", description: "(default) The single trigger element." }],
  parts: [{ name: "bubble", description: "The role=tooltip bubble." }],
  tokens: [
    { name: "--anga-color-tooltip-bg", description: "Bubble background (defaults to foreground)." },
    { name: "--anga-color-tooltip-fg", description: "Bubble text (defaults to background)." },
  ],
  a11y: {
    role: "tooltip",
    aria: ["aria-describedby"],
    keyboard: [
      { keys: "Focus", action: "Shows the tooltip immediately." },
      { keys: "Escape", action: "Hides the tooltip without moving focus." },
    ],
    notes: [
      "The bubble is never focusable and ignores pointer events, per the APG tooltip pattern.",
      "The trigger's aria-describedby is extended rather than replaced.",
    ],
  },
});
