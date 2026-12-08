import { defineManifest } from "../../core/manifest.ts";

export const separatorManifest = defineManifest({
  tag: "anga-separator",
  name: "Separator",
  summary: "A hairline rule between regions, with optional inline label.",
  status: "stable",
  props: [
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "horizontal",
      description: "horizontal | vertical.",
    },
    {
      name: "decorative",
      type: "boolean",
      reflect: true,
      default: true,
      description:
        "Hides the rule from assistive technology. Set false when it conveys a real break.",
    },
    {
      name: "label",
      type: "string",
      description: "Optional text in the middle of a horizontal rule.",
    },
  ],
  events: [],
  slots: [{ name: "(default)", description: "Custom label content for a horizontal rule." }],
  parts: [
    { name: "root", description: "The rule container." },
    { name: "line", description: "The leading line." },
    { name: "label", description: "The label wrapper." },
    { name: "trailing", description: "The trailing line." },
  ],
  tokens: [
    { name: "--anga-color-border", description: "Rule colour." },
    { name: "--anga-border-width", description: "Rule weight." },
    { name: "--anga-color-fg-muted", description: "Label colour." },
    { name: "--anga-font-size-xs", description: "Label size." },
  ],
  a11y: {
    role: "separator",
    aria: ["aria-orientation"],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "A decorative rule is presentational: it has role=none and no aria-orientation.",
      "A rule that separates two named regions can stay non-decorative; assistive technology then exposes the orientation.",
    ],
  },
});
