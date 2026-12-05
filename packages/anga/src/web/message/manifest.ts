import { defineManifest } from "../../core/manifest.ts";

export const messageManifest = defineManifest({
  tag: "anga-message",
  name: "Message",
  summary:
    "One turn in a conversation: avatar, sender header, message surface and a footer for status or actions.",
  status: "experimental",
  props: [
    {
      name: "align",
      type: "string",
      reflect: true,
      default: "start",
      description: "start | end. End places the avatar and content on the reader's side.",
    },
    {
      name: "name",
      type: "string",
      default: "",
      description: "Sender name. Also seeds the initials fallback when no avatar is provided.",
    },
    {
      name: "time",
      type: "string",
      default: "",
      description: "Timestamp or relative time shown beside the sender name.",
    },
    {
      name: "status",
      type: "string",
      default: "",
      description: "Footer fallback for delivery or read state.",
    },
    {
      name: "avatarSrc",
      type: "string",
      attribute: "avatar-src",
      default: "",
      description: "Image URL for the default avatar.",
    },
    {
      name: "avatarAlt",
      type: "string",
      attribute: "avatar-alt",
      default: "",
      description: "Alt text for the default avatar. Falls back to the sender name.",
    },
  ],
  events: [],
  slots: [
    {
      name: "",
      description: "(default) The message surface: usually an <anga-bubble>.",
    },
    { name: "avatar", description: "Custom avatar content, replacing the image or initials." },
    { name: "header", description: "Custom sender line, replacing the name and time fallback." },
    { name: "footer", description: "Custom footer, replacing the status fallback." },
  ],
  parts: [
    { name: "row", description: "The flex row holding the avatar and content." },
    { name: "avatar", description: "The avatar cell." },
    { name: "content", description: "The column holding header, surface and footer." },
    { name: "header", description: "The sender line above the surface." },
    { name: "footer", description: "The status or action line below the surface." },
  ],
  tokens: [
    { name: "--anga-chat-max-width", description: "Maximum row width in a standalone layout." },
    { name: "--anga-chat-avatar-size", description: "Avatar diameter." },
    { name: "--anga-chat-name-color", description: "Sender name colour." },
    { name: "--anga-chat-meta-color", description: "Timestamp and status colour." },
    { name: "--anga-space-1", description: "Gap inside the content column." },
    { name: "--anga-space-2", description: "Gap in the header and footer." },
    { name: "--anga-space-3", description: "Gap between the avatar and content." },
    { name: "--anga-font-size-xs", description: "Header and footer type size." },
    { name: "--anga-radius-pill", description: "Avatar shape." },
    { name: "--anga-color-bg-subtle", description: "Avatar fallback surface." },
  ],
  a11y: {
    role: "none (layout wrapper)",
    aria: [],
    keyboard: [],
    notes: [
      "The row is presentational. The content you slot in provides the semantics.",
      "The default avatar image uses avatar-alt, falling back to the sender name. Provide avatar-alt when the image carries meaning.",
      "Icon-only actions in the footer need their own aria-label.",
      "For streaming status, prefer a marker with role=status rather than mutating the message row.",
    ],
  },
});
