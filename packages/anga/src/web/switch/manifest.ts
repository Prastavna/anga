import { defineManifest } from "../../core/manifest.ts";

export const switchManifest = defineManifest({
  tag: "anga-switch",
  name: "Switch",
  summary: "A two-state toggle for settings that apply immediately.",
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
      description: "On/off state. Two-way in Vue via v-model.",
    },
    { name: "name", type: "string", reflect: true, description: "Form field name." },
    {
      name: "value",
      type: "string",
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
      description: "Requires the switch to be on.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ checked: boolean }",
      description: "Fired when toggled.",
    },
  ],
  slots: [
    { name: "label", description: "Rich label content. Overrides the label attribute." },
    { name: "hint", description: "Rich hint content. Overrides the hint attribute." },
  ],
  parts: [
    { name: "field", description: "Outer wrapper." },
    { name: "track", description: "The switch track." },
    { name: "thumb", description: "The moving thumb." },
    { name: "label", description: "Label text." },
    { name: "hint", description: "Hint text." },
  ],
  tokens: [
    { name: "--anga-color-accent", description: "Track colour when on." },
    { name: "--anga-switch-width", description: "Track width." },
  ],
  a11y: {
    role: "switch",
    aria: ["aria-checked (via native checkbox)", "aria-describedby", "aria-required"],
    keyboard: [
      { keys: "Space", action: "Toggles the switch (native checkbox behaviour)." },
      { keys: "Enter", action: "Does not toggle. Matches the APG switch pattern." },
    ],
    notes: [
      "Built on a native checkbox with role=switch, so Space, form submission and screen reader state come for free.",
      "Enter is intentionally not handled: the APG switch pattern uses Space only.",
    ],
  },
});
