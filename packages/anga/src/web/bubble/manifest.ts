import { defineManifest } from "../../core/manifest.ts";

export const bubbleManifest = defineManifest({
  tag: "anga-bubble",
  name: "Bubble",
  summary: "The surface around one message, with user, muted and outline variants.",
  status: "experimental",
  props: [
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "muted",
      description: "solid | muted | outline. Solid uses the user bubble colours.",
    },
    {
      name: "align",
      type: "string",
      reflect: true,
      default: "start",
      description: "start | end. End anchors the surface to the reader's side.",
    },
  ],
  events: [],
  slots: [
    { name: "", description: "(default) The message content: text, links or rich markup." },
    { name: "actions", description: "Message-level actions such as copy, retry or feedback." },
    { name: "reactions", description: "Reaction chips or a reaction picker." },
  ],
  parts: [
    { name: "bubble", description: "The bubble surface." },
    { name: "content", description: "The wrapper around the default slot." },
    { name: "actions", description: "The actions row, hidden when empty." },
    { name: "reactions", description: "The reactions row, hidden when empty." },
  ],
  tokens: [
    { name: "--anga-chat-bubble-max-width", description: "Maximum surface width." },
    { name: "--anga-chat-bubble-bg", description: "Muted and default surface colour." },
    { name: "--anga-chat-bubble-fg", description: "Muted and default text colour." },
    { name: "--anga-chat-bubble-border", description: "Outline variant border." },
    { name: "--anga-chat-bubble-radius", description: "Surface radius." },
    { name: "--anga-chat-user-bg", description: "Solid variant surface." },
    { name: "--anga-chat-user-fg", description: "Solid variant text." },
    { name: "--anga-space-2", description: "Gap between content, actions and reactions." },
    { name: "--anga-space-3", description: "Horizontal surface padding." },
    { name: "--anga-border-width", description: "Outline variant border weight." },
  ],
  a11y: {
    role: "none (presentational)",
    aria: [],
    keyboard: [],
    notes: [
      "Bubble does not own semantics. Use paragraphs, lists and links in the slot as the content requires.",
      "Icon-only action and reaction buttons need their own aria-label.",
      "Links inside the slot are app-owned; style them in the light DOM rather than relying on a shadow selector.",
    ],
  },
});
