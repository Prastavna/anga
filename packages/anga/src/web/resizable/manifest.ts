import { defineManifest } from "../../core/manifest.ts";

export const resizableManifest = defineManifest({
  tag: "anga-resizable",
  name: "Resizable",
  summary: "A two-pane split with a draggable, keyboard-operable separator.",
  status: "stable",
  props: [
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "horizontal",
      description:
        "horizontal | vertical. Horizontal puts the panes side by side; vertical stacks them.",
    },
    {
      name: "value",
      type: "number",
      model: true,
      modelEvent: "change",
      default: 50,
      description: "Size of the start pane as a percentage, clamped to min..max.",
    },
    {
      name: "min",
      type: "number",
      default: 10,
      description: "Smallest percentage for the start pane.",
    },
    {
      name: "max",
      type: "number",
      default: 90,
      description: "Largest percentage for the start pane.",
    },
    { name: "step", type: "number", default: 1, description: "Percentage moved by an arrow key." },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: number }",
      description: "Fired on every keyboard or pointer update.",
    },
  ],
  slots: [
    { name: "start", description: "The pane sized by value." },
    { name: "end", description: "The pane that takes the remaining space." },
  ],
  parts: [
    { name: "root", description: "The split container." },
    { name: "start", description: "Start pane wrapper." },
    { name: "handle", description: "The role=separator drag handle." },
    { name: "end", description: "End pane wrapper." },
  ],
  tokens: [
    { name: "--anga-resizable-handle-size", description: "Thickness of the drag handle." },
    { name: "--anga-color-border", description: "Handle surface." },
    { name: "--anga-color-border-strong", description: "Handle grip." },
    { name: "--anga-color-accent", description: "Handle hover and focus surface." },
    { name: "--anga-color-bg", description: "Pane background." },
    { name: "--anga-radius-sm", description: "Handle grip radius." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
    { name: "--anga-focus-ring-offset", description: "Focus ring offset." },
  ],
  a11y: {
    role: "separator",
    aria: ["aria-orientation", "aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-controls"],
    keyboard: [
      { keys: "ArrowRight / ArrowDown", action: "Move the separator forward by step." },
      { keys: "ArrowLeft / ArrowUp", action: "Move the separator back by step." },
      { keys: "Home / End", action: "Move the separator to min / max." },
    ],
    notes: [
      "The handle is a real role=separator with a value, so assistive technology can announce the split.",
      "aria-orientation describes the separator itself: a side-by-side split has a vertical separator.",
      "The value is a percentage of the container and is clamped to min..max.",
    ],
  },
});
