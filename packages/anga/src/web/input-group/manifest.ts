import { defineManifest } from "../../core/manifest.ts";

export const inputGroupManifest = defineManifest({
  tag: "anga-input-group",
  name: "InputGroup",
  summary: "A bordered row that joins an input with leading or trailing addons.",
  status: "stable",
  props: [
    { name: "label", type: "string", description: "Accessible name for the group." },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [],
  slots: [
    { name: "prefix", description: "Content before the input (icon, currency symbol)." },
    { name: "", description: "The input." },
    { name: "suffix", description: "Content after the input (unit, button)." },
  ],
  parts: [
    { name: "root", description: "The bordered row." },
    { name: "prefix", description: "Leading addon wrapper." },
    { name: "control", description: "Wrapper around the default slot." },
    { name: "suffix", description: "Trailing addon wrapper." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Row background." },
    { name: "--anga-color-bg-subtle", description: "Addon background." },
    { name: "--anga-color-border-strong", description: "Row border." },
    { name: "--anga-color-ring", description: "Border colour when focused." },
    { name: "--anga-color-fg-muted", description: "Addon text colour." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "Corner radius." },
    { name: "--anga-control-height", description: "Row height at size=md." },
    { name: "--anga-control-height-sm", description: "Row height at size=sm." },
    { name: "--anga-control-height-lg", description: "Row height at size=lg." },
    { name: "--anga-control-padding", description: "Inline padding." },
    { name: "--anga-space-2", description: "Gap between addon content." },
    { name: "--anga-font-size-sm", description: "Addon text size." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label"],
    keyboard: [
      { keys: "Tab", action: "Moves focus into the input." },
      { keys: "Shift+Tab", action: "Moves focus out of the group." },
    ],
    notes: ["The group does not own a value. The input inside it does."],
  },
});
