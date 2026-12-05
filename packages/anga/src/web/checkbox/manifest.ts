import { defineManifest } from "../../core/manifest.ts";

export const checkboxManifest = defineManifest({
  tag: "anga-checkbox",
  name: "Checkbox",
  summary: "A single checkbox for independent opt-ins, with an indeterminate state.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "checked",
      type: "boolean",
      reflect: true,
      model: true,
      modelEvent: "change",
      default: false,
      description: "Checked state. Two-way in Vue via v-model.",
    },
    {
      name: "indeterminate",
      type: "boolean",
      attribute: false,
      default: false,
      description: "Mixed state, set from script. The native checkbox exposes it as mixed.",
    },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    {
      name: "value",
      type: "string",
      default: "on",
      description: "Value submitted when checked. Defaults to 'on'.",
    },
    { name: "label", type: "string", description: "Visible label." },
    {
      name: "hint",
      type: "string",
      description: "Helper text, exposed as the accessible description.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the control.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires the checkbox to be checked.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ checked: boolean }",
      description: "Fired when checked state changes.",
    },
  ],
  slots: [
    { name: "label", description: "Rich label content. Overrides the label attribute." },
    { name: "hint", description: "Rich hint content. Overrides the hint attribute." },
  ],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "box", description: "The drawn checkbox square." },
    { name: "label", description: "Label text." },
    { name: "hint", description: "Hint text." },
  ],
  tokens: [
    { name: "--anga-checkbox-size", description: "Side length of the box." },
    { name: "--anga-color-accent", description: "Box colour when checked." },
    { name: "--anga-color-border-strong", description: "Box border when unchecked." },
  ],
  a11y: {
    role: "checkbox",
    aria: ["aria-checked (via native checkbox)", "aria-describedby", "aria-required"],
    keyboard: [
      { keys: "Space", action: "Toggles the checkbox (native checkbox behaviour)." },
      { keys: "Enter", action: "Submits the enclosing form, matching a native checkbox." },
    ],
    notes: [
      "Built on a native checkbox, so Space, form submission and screen-reader state come for free.",
      "An indeterminate checkbox is announced as mixed by assistive technology because the native `indeterminate` property is set.",
    ],
  },
});
