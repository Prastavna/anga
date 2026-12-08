import { defineManifest } from "../../core/manifest.ts";

export const avatarManifest = defineManifest({
  tag: "anga-avatar",
  name: "Avatar",
  summary: "A user image with initials fallback and an optional presence dot.",
  status: "stable",
  props: [
    {
      name: "src",
      type: "string",
      description: "Image URL. Falls back to initials when absent or broken.",
    },
    { name: "alt", type: "string", description: "Accessible name for the image." },
    {
      name: "name",
      type: "string",
      description: "Person name; seeds the initials fallback and the accessible name.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg | xl",
    },
    {
      name: "shape",
      type: "string",
      reflect: true,
      default: "circle",
      description: "circle | square.",
    },
    {
      name: "status",
      type: "string",
      reflect: true,
      default: "",
      description: "Presence dot: online | offline | busy | away. Empty hides it.",
    },
  ],
  events: [],
  slots: [
    { name: "(default)", description: "Custom avatar content, replacing the image and fallback." },
  ],
  parts: [
    { name: "root", description: "The avatar frame." },
    { name: "image", description: "The image, when it loads." },
    { name: "fallback", description: "Initials shown when there is no usable image." },
    { name: "status", description: "Presence dot." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Fallback surface." },
    { name: "--anga-color-fg-muted", description: "Fallback initials." },
    { name: "--anga-color-gain", description: "Online dot." },
    { name: "--anga-color-danger", description: "Busy dot." },
    { name: "--anga-color-pending", description: "Away dot." },
    { name: "--anga-color-border-strong", description: "Offline dot and frame border." },
    { name: "--anga-radius-pill", description: "Circle radius." },
    { name: "--anga-chat-avatar-size", description: "Default size." },
  ],
  a11y: {
    role: "img (labelled by alt or name)",
    aria: ["aria-label"],
    keyboard: [{ keys: "None", action: "Not focusable." }],
    notes: [
      "The frame carries the accessible name; the inner image is decorative so the name is announced once.",
      "The presence dot is decorative and must be repeated in text when the presence matters.",
    ],
  },
});
