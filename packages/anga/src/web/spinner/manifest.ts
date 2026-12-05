import { defineManifest } from "../../core/manifest.ts";

export const spinnerManifest = defineManifest({
  tag: "anga-spinner",
  name: "Spinner",
  summary: "A small indeterminate progress indicator for loading and streaming states.",
  status: "stable",
  props: [
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg. Scales the ring through --anga-spinner-size.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description:
        "Accessible label. When set, the spinner is a role=status; when empty it is decorative and aria-hidden.",
    },
  ],
  events: [],
  slots: [],
  parts: [{ name: "spinner", description: "The animated ring." }],
  tokens: [
    { name: "--anga-spinner-size", description: "Ring diameter. Also set by the size property." },
    { name: "--anga-spinner-color", description: "Active arc colour." },
    { name: "--anga-spinner-track", description: "Track colour behind the arc." },
    { name: "--anga-spinner-duration", description: "One rotation duration." },
  ],
  a11y: {
    role: "status (when labelled), otherwise presentational",
    aria: ["aria-label", "aria-hidden"],
    keyboard: [],
    notes: [
      "A spinner inside a control that already sets aria-busy should be decorative: leave label empty.",
      "A standalone loading state should pass label so assistive technology hears what is happening.",
      "The ring keeps its shape under prefers-reduced-motion; the rotation stops.",
    ],
  },
});
