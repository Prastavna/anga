import { defineManifest } from "../../core/manifest.ts";

export const toggleManifest = defineManifest({
  tag: "anga-toggle",
  name: "Toggle",
  summary: "A two-state button. A group can own the value for segmented controls.",
  status: "stable",
  props: [
    {
      name: "pressed",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the toggle is pressed.",
    },
    { name: "value", type: "string", description: "Value reported by the change event." },
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "default",
      description: "default | outline.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the button.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ pressed: boolean, value: string }",
      description: "Fired when the user flips the pressed state.",
    },
  ],
  slots: [
    { name: "", description: "The toggle label." },
    { name: "icon", description: "Leading icon." },
    { name: "prefix", description: "Content before the label." },
    { name: "suffix", description: "Content after the label." },
  ],
  parts: [
    { name: "button", description: "The native button." },
    { name: "icon", description: "Wrapper around the icon slot." },
    { name: "label", description: "Wrapper around the default slot." },
  ],
  tokens: [
    { name: "--anga-space-2", description: "Gap between icon, prefix, label and suffix." },
    { name: "--anga-control-height", description: "Height at size=md." },
    { name: "--anga-control-height-sm", description: "Height at size=sm." },
    { name: "--anga-control-height-lg", description: "Height at size=lg." },
    { name: "--anga-control-padding", description: "Inline padding." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "Corner radius." },
    { name: "--anga-color-fg", description: "Label colour." },
    { name: "--anga-color-bg", description: "Outline background." },
    { name: "--anga-color-bg-subtle", description: "Hover background." },
    { name: "--anga-color-border-strong", description: "Outline border." },
    { name: "--anga-color-accent", description: "Pressed background." },
    { name: "--anga-color-accent-fg", description: "Pressed label colour." },
    { name: "--anga-font-size-sm", description: "Label size." },
  ],
  a11y: {
    role: "button",
    aria: ["aria-pressed"],
    keyboard: [
      { keys: "Enter / Space", action: "Toggles the pressed state (native button behaviour)." },
      { keys: "Tab", action: "Moves focus to the button." },
    ],
    notes: ["The toggle is not form-associated. A toggle group owns the selected value."],
  },
});
