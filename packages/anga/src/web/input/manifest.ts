import { defineManifest } from "../../core/manifest.ts";

export const inputManifest = defineManifest({
  tag: "anga-input",
  name: "Input",
  summary: "A single-line text field with label, hint and error wiring.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "input",
      description: "Current value. Two-way in Vue via v-model.",
    },
    {
      name: "type",
      type: "string",
      reflect: true,
      default: "text",
      description: "Native input type.",
    },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    { name: "label", type: "string", description: "Visible label." },
    {
      name: "hint",
      type: "string",
      description: "Helper text, exposed as the accessible description.",
    },
    { name: "error", type: "string", description: "Error message. Also marks the field invalid." },
    {
      name: "placeholder",
      type: "string",
      description: "Placeholder text. Never a substitute for a label.",
    },
    { name: "autocomplete", type: "string", description: "Native autocomplete hint." },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires a value.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the control.",
    },
    {
      name: "readonly",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Makes the value read-only.",
    },
    {
      name: "invalid",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Force the invalid state.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [
    {
      name: "input",
      react: "onInput",
      detail: "{ value: string }",
      description: "Fired on every keystroke.",
    },
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the value is committed.",
    },
    { name: "focus", react: "onFocus", description: "Standard focus event, composed." },
    { name: "blur", react: "onBlur", description: "Standard blur event, composed." },
  ],
  slots: [
    { name: "prefix", description: "Content before the input (icon, currency symbol)." },
    { name: "suffix", description: "Content after the input (unit, clear button)." },
  ],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "label", description: "The label element." },
    { name: "control", description: "The input row, including prefix/suffix." },
    { name: "input", description: "The native input." },
    { name: "hint", description: "Hint text." },
    { name: "error", description: "Error text." },
  ],
  tokens: [
    { name: "--anga-control-height", description: "Height of the control." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-color-border-strong", description: "Control border colour." },
    { name: "--anga-color-ring", description: "Border/focus colour when active." },
  ],
  a11y: {
    role: "textbox",
    aria: ["aria-invalid", "aria-required", "aria-describedby"],
    keyboard: [
      { keys: "Any printable key", action: "Updates the value and fires input." },
      {
        keys: "Tab / Shift+Tab",
        action: "Moves focus. The host delegates focus to the native input.",
      },
    ],
    notes: [
      "Uses ElementInternals so the field participates in native <form> submission and validation.",
      "The label is a real <label> inside the same shadow root as the input, so it is announced natively.",
    ],
  },
});
