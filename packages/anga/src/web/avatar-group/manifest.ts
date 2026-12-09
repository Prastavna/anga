import { defineManifest } from "../../core/manifest.ts";

export const avatarGroupManifest = defineManifest({
  tag: "anga-avatar-group",
  name: "AvatarGroup",
  summary: "A compact row of avatars with a +N overflow badge.",
  status: "experimental",
  props: [
    {
      name: "items",
      type: "array",
      attribute: false,
      description: "Avatars ({ src?, alt?, name? }).",
    },
    {
      name: "max",
      type: "number",
      default: 4,
      description: "How many avatars to show before the overflow badge.",
    },
    {
      name: "total",
      type: "number",
      default: 0,
      description: "Full member count. Zero uses the items length.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg | xl",
    },
    {
      name: "label",
      type: "string",
      default: "People",
      description: "Accessible name for the group.",
    },
  ],
  events: [],
  slots: [],
  parts: [
    { name: "root", description: "The group element carrying role=group." },
    { name: "avatar", description: "Wrapper around one inner anga-avatar." },
    { name: "overflow", description: "The +N badge, hidden when nothing overflows." },
  ],
  tokens: [
    { name: "--anga-avatar-group-size", description: "Size of the overflow badge." },
    { name: "--anga-avatar-group-overlap", description: "How far avatars overlap." },
    { name: "--anga-avatar-group-ring", description: "Ring around each avatar and the badge." },
    { name: "--anga-color-bg", description: "Ring colour." },
    { name: "--anga-color-bg-subtle", description: "Overflow badge surface." },
    { name: "--anga-color-fg-muted", description: "Overflow badge text." },
    { name: "--anga-radius-pill", description: "Circle radius." },
  ],
  a11y: {
    role: "group",
    aria: ["aria-label"],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "The root group is labelled with the set name, and the overflow badge has its own aria-label so +2 is not read as literal text.",
      "Each inner anga-avatar keeps its own accessible name; the group only adds context.",
    ],
  },
});
