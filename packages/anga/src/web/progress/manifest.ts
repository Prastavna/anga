import { defineManifest } from "../../core/manifest.ts";

export const progressManifest = defineManifest({
  tag: "anga-progress",
  name: "Progress",
  summary:
    "A determinate or indeterminate progress bar for uploads, context meters and task completion.",
  status: "experimental",
  props: [
    {
      name: "value",
      type: "number",
      default: 0,
      description: "Current value, clamped to 0..max.",
    },
    {
      name: "max",
      type: "number",
      default: 100,
      description: "Value that represents completion.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description:
        "Accessible name. With a label the bar is a progressbar; without one it is decorative and aria-hidden.",
    },
    {
      name: "valueText",
      type: "string",
      attribute: "value-text",
      default: "",
      description: "Human-readable aria-valuetext, such as `3 of 8 files`.",
    },
    {
      name: "indeterminate",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Show the sliding stripe and omit aria-valuenow.",
    },
    {
      name: "showValue",
      type: "boolean",
      attribute: "show-value",
      reflect: true,
      default: false,
      description: "Show the rounded percentage beside the bar.",
    },
    {
      name: "tone",
      type: "string",
      reflect: true,
      default: "accent",
      description: "accent | success | warning | danger.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg. Scales the track height.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "track", description: "The progressbar track." },
    { name: "fill", description: "The filled portion, or the sliding stripe." },
    { name: "value", description: "The visible percentage, when show-value is set." },
  ],
  tokens: [
    { name: "--anga-progress-height", description: "Track height. Also set by size." },
    { name: "--anga-progress-color", description: "Fill colour." },
    { name: "--anga-progress-track", description: "Unfilled track colour." },
    { name: "--anga-progress-duration", description: "One indeterminate slide." },
    { name: "--anga-radius-pill", description: "Track and fill radius." },
    { name: "--anga-color-accent", description: "Default fill colour." },
    { name: "--anga-color-gain", description: "Success tone fill." },
    { name: "--anga-color-pending", description: "Warning tone fill." },
    { name: "--anga-color-danger", description: "Danger tone fill." },
    { name: "--anga-font-size-xs", description: "Visible percentage size." },
    { name: "--anga-color-fg-muted", description: "Visible percentage colour." },
  ],
  a11y: {
    role: "progressbar (when labelled), otherwise presentational",
    aria: [
      "aria-label",
      "aria-hidden",
      "aria-valuemin",
      "aria-valuemax",
      "aria-valuenow",
      "aria-valuetext",
    ],
    keyboard: [],
    notes: [
      "A labelled progressbar exposes its value; an unlabelled one is decorative and aria-hidden so it can sit beside its own text.",
      "Indeterminate progress omits aria-valuenow. Pass value-text when the state needs words.",
      "The sliding stripe stops under prefers-reduced-motion without changing the track shape.",
    ],
  },
});
