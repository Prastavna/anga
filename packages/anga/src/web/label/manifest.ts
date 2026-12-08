import { defineManifest } from "../../core/manifest.ts";

export const labelManifest = defineManifest({
  tag: "anga-label",
  name: "Label",
  summary: "A standalone field label, with required and disabled states.",
  status: "stable",
  props: [
    {
      name: "for",
      type: "string",
      description: "id of the control this label describes.",
    },
    {
      name: "required",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Marks the field as required and announces it.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Dims the label and removes it from pointer activation.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
  ],
  events: [],
  slots: [{ name: "(default)", description: "Label text." }],
  parts: [
    { name: "label", description: "The label element." },
    { name: "text", description: "Wrapper around the label text." },
    { name: "required", description: "The required marker." },
  ],
  tokens: [
    { name: "--anga-color-fg", description: "Label text." },
    { name: "--anga-color-danger", description: "Required marker." },
    { name: "--anga-font-size-sm", description: "Label size." },
  ],
  a11y: {
    role: "label",
    aria: [],
    keyboard: [
      { keys: "Click", action: "Moves focus to the control named by for." },
      { keys: "Tab / Shift+Tab", action: "The label itself is not in the tab order." },
    ],
    notes: [
      "The label renders a native <label> inside the shadow root. A for attribute cannot cross that boundary, so a click forwards focus with document.getElementById(). Controls that read their own label should also point at the label with aria-labelledby.",
      "The required marker is decorative; the control must also set aria-required or required.",
    ],
  },
});
