import { defineManifest } from "../../core/manifest.ts";

export const maskedInputManifest = defineManifest({
  tag: "anga-masked-input",
  name: "MaskedInput",
  summary:
    "A form-associated text field that applies a fixed mask while typing, with caret preservation and paste support.",
  status: "experimental",
  formAssociated: true,
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description: "Current formatted value. Two-way in Vue via v-model.",
    },
    {
      name: "mask",
      type: "string",
      description:
        "Required mask pattern. 9 is a digit, A a letter, S an alphanumeric and * any character; other characters are literals.",
    },
    { name: "label", type: "string", description: "Visible label and accessible name." },
    {
      name: "hint",
      type: "string",
      description: "Helper text, wired through aria-describedby.",
    },
    {
      name: "error",
      type: "string",
      description: "Error text. Also marks the field invalid through ElementInternals.",
    },
    {
      name: "placeholder",
      type: "string",
      description: "Placeholder text. Never a substitute for a label.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires at least one entered character.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the field.",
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
      description: "Forces the invalid visual and aria-invalid state.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg. Changes the control height.",
    },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    {
      name: "unmask",
      type: "boolean",
      default: true,
      description:
        "Submit only the entered characters, without mask literals. Set false to submit the formatted value.",
    },
  ],
  events: [
    {
      name: "input",
      react: "onInput",
      detail: "{ value: string }",
      description: "Fired on every formatted edit, including paste.",
    },
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the value is committed.",
    },
  ],
  slots: [],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "label", description: "The label element. Hidden when label is empty." },
    { name: "control", description: "The bordered control surface." },
    { name: "input", description: "The native text input that holds the masked value." },
    { name: "hint", description: "Hint text. Hidden when hint is empty." },
    { name: "error", description: "Error text. Hidden when error is empty." },
  ],
  tokens: [
    { name: "--anga-space-2", description: "Gap inside the control row." },
    { name: "--anga-control-height", description: "Control height." },
    { name: "--anga-control-height-sm", description: "Control height at size sm." },
    { name: "--anga-control-height-lg", description: "Control height at size lg." },
    { name: "--anga-control-padding", description: "Horizontal control padding." },
    { name: "--anga-color-bg", description: "Control surface." },
    { name: "--anga-color-bg-subtle", description: "Control surface when disabled." },
    { name: "--anga-color-fg", description: "Control text." },
    { name: "--anga-color-fg-muted", description: "Placeholder text colour." },
    { name: "--anga-color-border-strong", description: "Control border." },
    { name: "--anga-border-width", description: "Control border weight." },
    { name: "--anga-radius-md", description: "Control corner radius." },
    { name: "--anga-color-ring", description: "Focus border." },
    { name: "--anga-focus-ring-width", description: "Keyboard focus ring width." },
    { name: "--anga-focus-ring-color", description: "Keyboard focus ring colour." },
    { name: "--anga-focus-ring-danger", description: "Focus ring colour for an invalid field." },
    { name: "--anga-color-danger", description: "Invalid border and error colour." },
    { name: "--anga-font-size-sm", description: "Control text size." },
  ],
  a11y: {
    role: "textbox",
    aria: ["aria-invalid", "aria-required", "aria-describedby"],
    keyboard: [
      {
        keys: "Any accepted character",
        action: "Formats the value on the fly and fires input.",
      },
      {
        keys: "Backspace / Delete",
        action: "Removes a character and reformats the remaining value.",
      },
      { keys: "Paste", action: "Formats the pasted text and keeps the caret in place." },
      {
        keys: "Tab / Shift+Tab",
        action: "Moves focus. The host delegates focus to the native input.",
      },
      {
        keys: "Enter",
        action: "Submits the owning form when one is present.",
      },
    ],
    notes: [
      "Literal characters in the mask are inserted automatically; characters no token accepts are rejected.",
      "value and the events carry the formatted string. FormData follows unmask.",
      "Uses ElementInternals so the field participates in native form submission and validation.",
      "The label is a real <label> inside the same shadow root as the input, so it is announced natively.",
    ],
  },
});
