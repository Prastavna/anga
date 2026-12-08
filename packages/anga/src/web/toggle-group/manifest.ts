import { defineManifest } from "../../core/manifest.ts";

export const toggleGroupManifest = defineManifest({
  tag: "anga-toggle-group",
  name: "ToggleGroup",
  summary: "A group of toggles in single or multiple selection mode.",
  status: "stable",
  props: [
    {
      name: "value",
      type: "string",
      model: true,
      modelEvent: "change",
      description: "Selected value. An array in multiple mode.",
    },
    {
      name: "multiple",
      type: "boolean",
      default: false,
      description: "Allows more than one pressed toggle.",
    },
    { name: "label", type: "string", description: "Accessible name for the group." },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Disables every toggle in the group.",
    },
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "horizontal",
      description: "horizontal | vertical",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ value: string | string[] }",
      description: "Fired when the selection changes.",
    },
  ],
  slots: [{ name: "", description: "The anga-toggle children." }],
  parts: [
    { name: "root", description: "The group element." },
    { name: "group", description: "Layout wrapper around the toggles." },
  ],
  tokens: [{ name: "--anga-space-2", description: "Gap between toggles." }],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-orientation"],
    keyboard: [
      {
        keys: "ArrowRight / ArrowDown",
        action: "Moves focus to the next toggle. Single mode also selects it.",
      },
      {
        keys: "ArrowLeft / ArrowUp",
        action: "Moves focus to the previous toggle. Single mode also selects it.",
      },
      { keys: "Home / End", action: "Moves focus to the first or last toggle." },
      {
        keys: "Space / Enter",
        action: "Activates the focused toggle (native button behaviour).",
      },
    ],
    notes: ["Roving tabindex keeps one toggle in the page tab sequence."],
  },
});
