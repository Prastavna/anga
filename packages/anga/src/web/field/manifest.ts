import { defineManifest } from "../../core/manifest.ts";

export const fieldManifest = defineManifest({
  tag: "anga-field",
  name: "Field",
  summary: "A labelled wrapper that wires one light-DOM control to a label, hint and error.",
  status: "stable",
  props: [
    {
      name: "label",
      type: "string",
      description: "Visible label. Also becomes the control's aria-label.",
    },
    {
      name: "hint",
      type: "string",
      description: "Helper text. The control describes itself with it.",
    },
    {
      name: "error",
      type: "string",
      description: "Error message. Also marks the control invalid.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Marks the control as required.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the wrapper label.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [],
  slots: [
    { name: "label", description: "Custom label content." },
    { name: "hint", description: "Custom hint content." },
    { name: "error", description: "Custom error content." },
    { name: "", description: "The single control this field describes." },
  ],
  parts: [
    { name: "root", description: "Outer wrapper." },
    { name: "label", description: "The label element." },
    { name: "control", description: "Wrapper around the default slot." },
    { name: "hint", description: "Hint wrapper." },
    { name: "error", description: "Error wrapper." },
  ],
  tokens: [
    { name: "--anga-space-2", description: "Gap between the regions." },
    { name: "--anga-space-1", description: "Gap inside the label." },
    { name: "--anga-font-size-sm", description: "Label size." },
    { name: "--anga-font-size-xs", description: "Hint and error size." },
    { name: "--anga-color-fg", description: "Label colour." },
    { name: "--anga-color-fg-muted", description: "Hint colour." },
    { name: "--anga-color-danger", description: "Required marker and error colour." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-invalid", "aria-required", "aria-describedby"],
    keyboard: [
      { keys: "Click the label", action: "Moves focus to the control." },
      { keys: "Tab", action: "Moves focus to the control, not to the wrapper." },
    ],
    notes: [
      "The control stays in the light DOM. A shadow label cannot use `for` across the boundary, so the field copies the label into `aria-label`.",
    ],
  },
});
