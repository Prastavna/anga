import { defineManifest } from "../../core/manifest.ts";

export const hoverCardManifest = defineManifest({
  tag: "anga-hover-card",
  name: "HoverCard",
  summary: "A non-modal card that opens on hover or focus after a delay.",
  status: "stable",
  props: [
    {
      name: "open",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Whether the card is visible.",
    },
    {
      name: "delay",
      type: "number",
      default: 400,
      description: "Milliseconds before the card opens.",
    },
    {
      name: "closeDelay",
      type: "number",
      attribute: "close-delay",
      default: 200,
      description: "Milliseconds before the card closes.",
    },
    {
      name: "placement",
      type: "string",
      reflect: true,
      default: "bottom-start",
      description: "Preferred placement; flips when it would overflow.",
    },
    {
      name: "label",
      type: "string",
      description: "Accessible name. Makes the panel a dialog.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the card stays closed.",
    },
  ],
  events: [],
  slots: [
    { name: "trigger", description: "The element that opens the card. Required." },
    { name: "", description: "(default) Card content." },
  ],
  parts: [
    { name: "trigger", description: "Wrapper around the trigger slot." },
    { name: "panel", description: "The top-layer card surface." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Card background." },
    { name: "--anga-color-fg", description: "Card text colour." },
    { name: "--anga-color-border-strong", description: "Card border." },
    { name: "--anga-radius-md", description: "Card corner radius." },
    { name: "--anga-shadow-popover", description: "Card shadow." },
    { name: "--anga-hover-card-max-width", description: "Maximum card width." },
  ],
  a11y: {
    role: "dialog or group",
    aria: ["aria-label"],
    keyboard: [
      { keys: "Escape", action: "Closes the card and restores focus to the trigger." },
      { keys: "Tab", action: "Moves into the card without trapping focus." },
    ],
    notes: [
      "The panel is a manual top-layer popover so it is never clipped.",
      "The card has role=dialog when label is set, otherwise role=group.",
      "Focus is not trapped; Tab reaches the first focusable element in the card and can leave it.",
    ],
  },
});
