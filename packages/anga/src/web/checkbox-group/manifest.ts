import { defineManifest } from "../../core/manifest.ts";

export const checkboxGroupManifest = defineManifest({
  tag: "anga-checkbox-group",
  name: "CheckboxGroup",
  summary: "A data-driven set of checkboxes with one label, hint, error and form value.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "value",
      type: "array",
      attribute: false,
      model: true,
      modelEvent: "change",
      description:
        "Selected values. Two-way in Vue via v-model; submits one FormData entry per value.",
    },
    {
      name: "options",
      type: "array",
      attribute: false,
      description:
        "Options ({ value, label, description?, disabled? }). Data keeps every checkbox in one shadow tree, matching the radio group.",
    },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    { name: "label", type: "string", description: "Visible group label." },
    {
      name: "hint",
      type: "string",
      description: "Helper text, exposed as the accessible description.",
    },
    { name: "error", type: "string", description: "Error message. Also marks the group invalid." },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires at least one checked option.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables every option.",
    },
    {
      name: "invalid",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Force the invalid state.",
    },
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "vertical",
      description: "vertical | horizontal. Layout only.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string[] }",
      description: "Fired when any option is checked or unchecked.",
    },
  ],
  slots: [],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "label", description: "The group label." },
    { name: "group", description: "The element carrying role=group." },
    { name: "option", description: "One label row." },
    { name: "checkbox", description: "The drawn checkbox square." },
    { name: "option-label", description: "An option's label text." },
    { name: "option-description", description: "An option's description text." },
    { name: "hint", description: "Hint text." },
    { name: "error", description: "Error text." },
  ],
  tokens: [
    { name: "--anga-checkbox-size", description: "Side length of the checkbox square." },
    { name: "--anga-color-accent", description: "Box colour when checked." },
    { name: "--anga-color-accent-fg", description: "Check mark colour." },
    { name: "--anga-color-bg", description: "Box background when unchecked." },
    { name: "--anga-color-border-strong", description: "Box border when unchecked." },
    { name: "--anga-radius-sm", description: "Box corner radius." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-labelledby", "aria-describedby", "aria-invalid", "aria-required"],
    keyboard: [
      { keys: "Space", action: "Toggles the focused checkbox (native checkbox behaviour)." },
      { keys: "Tab / Shift+Tab", action: "Moves through the checkboxes and out of the group." },
    ],
    notes: [
      "Every option is a native checkbox in one shadow root, so clicking the label, form reset and screen-reader state are the platform's.",
      "`required` means at least one option must be checked. Native HTML cannot express that for a group, so the element reports it through ElementInternals.",
      "Checked values are submitted as repeated FormData entries under `name`, as native same-named checkboxes would.",
    ],
  },
});
