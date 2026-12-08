import { defineManifest } from "../../core/manifest.ts";

export const badgeManifest = defineManifest({
  tag: "anga-badge",
  name: "Badge",
  summary: "A compact label for status, counts and categories.",
  status: "stable",
  props: [
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "default",
      description: "default | secondary | outline | danger | success | warning | info.",
    },
    { name: "size", type: "string", reflect: true, default: "md", description: "sm | md | lg" },
    {
      name: "pill",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Fully rounded ends.",
    },
    {
      name: "dot",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Shows a leading status dot, hidden from assistive technology.",
    },
  ],
  events: [],
  slots: [
    { name: "icon", description: "Leading icon." },
    { name: "(default)", description: "Badge text." },
  ],
  parts: [
    { name: "badge", description: "The badge surface." },
    { name: "dot", description: "Leading status dot." },
    { name: "icon", description: "Wrapper around the icon slot." },
    { name: "label", description: "Wrapper around the default slot." },
  ],
  tokens: [
    { name: "--anga-color-accent", description: "Default surface." },
    { name: "--anga-color-accent-fg", description: "Default text." },
    { name: "--anga-color-bg-subtle", description: "Secondary surface." },
    { name: "--anga-color-fg", description: "Secondary text." },
    { name: "--anga-color-border-strong", description: "Outline border." },
    { name: "--anga-color-danger", description: "Danger text and border." },
    { name: "--anga-color-gain", description: "Success text and border." },
    { name: "--anga-color-pending", description: "Warning text and border." },
    { name: "--anga-color-carbon", description: "Info text and border." },
    { name: "--anga-radius-pill", description: "Pill radius." },
    { name: "--anga-radius-sm", description: "Default radius." },
    { name: "--anga-font-size-xs", description: "Label size." },
  ],
  a11y: {
    role: "none (static text)",
    aria: [],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "The dot is decorative. Put the meaning in the text, not in the colour alone.",
      "Do not use a badge as the only announcement of a state change; use a live region or an alert.",
    ],
  },
});
