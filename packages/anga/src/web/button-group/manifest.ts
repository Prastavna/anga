import { defineManifest } from "../../core/manifest.ts";

export const buttonGroupManifest = defineManifest({
  tag: "anga-button-group",
  name: "ButtonGroup",
  summary: "A labelled row or column of buttons that can share one border.",
  status: "experimental",
  props: [
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "horizontal",
      description: "horizontal | vertical. Layout only.",
    },
    {
      name: "label",
      type: "string",
      default: "Actions",
      description: "Accessible name for the group.",
    },
    {
      name: "attached",
      type: "boolean",
      reflect: true,
      default: true,
      description: "Collapses neighbouring borders and removes inner corner radii.",
    },
  ],
  events: [],
  slots: [{ name: "", description: "The buttons in the group." }],
  parts: [{ name: "root", description: "The element carrying role=group." }],
  tokens: [
    { name: "--anga-space-2", description: "Gap between buttons when not attached." },
    { name: "--anga-border-width", description: "Border overlap in an attached group." },
    { name: "--anga-radius-md", description: "Outer corner radius, read by each button." },
    {
      name: "--anga-button-group-radius",
      description: "Radius applied to the first and last button in an attached group.",
    },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label", "aria-orientation"],
    keyboard: [
      {
        keys: "Tab / Shift+Tab",
        action: "Moves through the buttons in DOM order; the group itself is not focusable.",
      },
      { keys: "Enter / Space", action: "Activates the focused button (native button behaviour)." },
    ],
    notes: [
      "The group labels the buttons; each button keeps its own role and keyboard behaviour.",
      "Use a short label that describes the set, such as Save actions or Text style.",
    ],
  },
});
