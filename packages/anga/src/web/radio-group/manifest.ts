import { defineManifest } from "../../core/manifest.ts";

export const radioGroupManifest = defineManifest({
  tag: "anga-radio-group",
  name: "RadioGroup",
  summary: "A data-driven set of radios with native arrow-key selection.",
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
        "Options ({ value, label, description?, disabled? }). Data rather than slotted markup keeps every radio in one shadow tree, which is what makes arrow-key grouping work.",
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
      description: "Requires a selection.",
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
      description: "vertical | horizontal. Layout only; arrow keys follow the browser.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string }",
      description: "Fired when the selected option changes.",
    },
  ],
  slots: [],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "label", description: "The group label." },
    { name: "group", description: "The element carrying role=radiogroup." },
    { name: "option", description: "One label row." },
    { name: "radio", description: "The drawn radio circle." },
    { name: "option-label", description: "An option's label text." },
    { name: "option-description", description: "An option's description text." },
    { name: "hint", description: "Hint text." },
    { name: "error", description: "Error text." },
  ],
  tokens: [
    { name: "--anga-radio-size", description: "Diameter of the radio circle." },
    { name: "--anga-color-accent", description: "Selected circle colour." },
    { name: "--anga-color-border-strong", description: "Circle border when unselected." },
  ],
  a11y: {
    role: "radiogroup",
    aria: ["aria-labelledby", "aria-describedby", "aria-invalid", "aria-required"],
    keyboard: [
      {
        keys: "ArrowRight / ArrowDown",
        action: "Moves to and selects the next radio, wrapping. Reversed in RTL.",
      },
      {
        keys: "ArrowLeft / ArrowUp",
        action: "Moves to and selects the previous radio, wrapping. Reversed in RTL.",
      },
      { keys: "Space", action: "Selects the focused radio (native radio behaviour)." },
      { keys: "Tab / Shift+Tab", action: "Moves into and out of the group." },
    ],
    notes: [
      "Radios are native inputs sharing one name inside the element's shadow root, so the browser provides roving focus and arrow-key selection.",
      "Options are data rather than slotted markup: radios in separate shadow roots do not form a native group.",
    ],
  },
});
