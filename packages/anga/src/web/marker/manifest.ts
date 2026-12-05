import { defineManifest } from "../../core/manifest.ts";

export const markerManifest = defineManifest({
  tag: "anga-marker",
  name: "Marker",
  summary: "A status note, system event, date break or labelled divider between turns.",
  status: "experimental",
  props: [
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "note",
      description: "note | status | separator | date. Separator and date draw rules.",
    },
    {
      name: "tone",
      type: "string",
      reflect: true,
      default: "neutral",
      description: "neutral | info | running | error | success.",
    },
    {
      name: "live",
      type: "boolean",
      reflect: true,
      default: false,
      description:
        "Announces the marker as a role=status. Use for streaming or tool activity, not for static dividers.",
    },
  ],
  events: [],
  slots: [
    { name: "", description: "(default) The marker text." },
    { name: "icon", description: "Optional icon or spinner before the text." },
  ],
  parts: [
    { name: "marker", description: "The marker row." },
    { name: "line", description: "The rule drawn for separator and date variants." },
    { name: "icon", description: "The icon cell, hidden when empty." },
    { name: "content", description: "The text wrapper." },
  ],
  tokens: [
    { name: "--anga-chat-marker-fg", description: "Neutral marker text colour." },
    { name: "--anga-color-border", description: "Separator and date rule." },
    { name: "--anga-color-accent", description: "Info tone." },
    { name: "--anga-color-pending", description: "Running tone." },
    { name: "--anga-color-danger", description: "Error tone." },
    { name: "--anga-color-gain", description: "Success tone." },
    { name: "--anga-space-2", description: "Gap between icon and text." },
    { name: "--anga-space-3", description: "Gap around rules in separator and date variants." },
    { name: "--anga-font-size-xs", description: "Marker type size." },
    { name: "--anga-border-width", description: "Rule weight." },
  ],
  a11y: {
    role: "status when live, separator for the separator variant, otherwise none",
    aria: ["aria-live"],
    keyboard: [],
    notes: [
      "Set live only when the marker describes something happening now, such as a running tool or a streamed status. Static notes and date breaks should stay quiet.",
      "The separator variant uses role=separator; do not also set live on it.",
      "Put a labelled spinner in the icon slot for running states; the marker supplies the announcements.",
    ],
  },
});
