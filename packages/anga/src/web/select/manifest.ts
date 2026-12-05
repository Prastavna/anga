import { defineManifest } from "../../core/manifest.ts";

export const selectManifest = defineManifest({
  tag: "anga-select",
  name: "Select",
  summary: "A native select with a styled surface, driven by an options array.",
  status: "stable",
  formAssociated: true,
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description: "Selected option value. Two-way in Vue via v-model.",
    },
    {
      name: "options",
      type: "array",
      attribute: false,
      description:
        "Options ({ value, label, disabled? }). Data rather than slotted <option> elements, because a native select only reads options inside its own tree.",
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
      description: "Disabled first option shown until a choice is made.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Requires a selection.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables the control.",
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
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the selection changes.",
    },
  ],
  slots: [],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "label", description: "The label element." },
    { name: "control", description: "The bordered surface around the select." },
    { name: "select", description: "The native select." },
    { name: "chevron", description: "The dropdown chevron." },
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
    role: "combobox (native select)",
    aria: ["aria-invalid", "aria-required", "aria-describedby"],
    keyboard: [
      { keys: "ArrowDown / ArrowUp", action: "Moves through options when the popup is open." },
      { keys: "Enter / Space", action: "Opens the popup; Enter confirms." },
      { keys: "A–Z", action: "Jumps to the next option starting with the letter." },
      { keys: "Escape", action: "Closes the popup without changing the selection." },
    ],
    notes: [
      "The native select provides the popup, mobile picker, type-ahead and keyboard model. Options are data because a native select cannot read slotted <option> children from the light DOM.",
      "On a full-size viewport without a placeholder the browser selects the first enabled option, matching native <select> behaviour.",
    ],
  },
});
