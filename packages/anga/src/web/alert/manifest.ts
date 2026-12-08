import { defineManifest } from "../../core/manifest.ts";

export const alertManifest = defineManifest({
  tag: "anga-alert",
  name: "Alert",
  summary: "An inline message for information, success, warning and danger.",
  status: "stable",
  props: [
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "info",
      description: "info | success | warning | danger.",
    },
    { name: "title", type: "string", description: "Short headline. The title slot replaces it." },
    {
      name: "description",
      type: "string",
      description: "Message body. The default slot replaces it.",
    },
    {
      name: "live",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Announces the message when it appears. Danger uses assertive, others polite.",
    },
    {
      name: "dismissible",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Shows a close button. The alert only emits dismiss; the author removes it.",
    },
    {
      name: "closeLabel",
      type: "string",
      attribute: "close-label",
      default: "Dismiss",
      description: "Accessible name for the close button.",
    },
  ],
  events: [
    {
      name: "dismiss",
      react: "onDismiss",
      description: "Fired when the reader activates the close button.",
    },
  ],
  slots: [
    { name: "icon", description: "Leading icon. A variant glyph is drawn when empty." },
    { name: "title", description: "Custom headline content." },
    { name: "(default)", description: "Message body." },
    { name: "actions", description: "Links or buttons inside the alert." },
  ],
  parts: [
    { name: "root", description: "The alert surface." },
    { name: "icon", description: "Icon wrapper." },
    { name: "content", description: "Text column." },
    { name: "title", description: "Title wrapper." },
    { name: "description", description: "Body wrapper." },
    { name: "actions", description: "Actions wrapper." },
    { name: "close", description: "Dismiss button." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Default surface." },
    { name: "--anga-color-border", description: "Default border." },
    { name: "--anga-color-fg", description: "Title text." },
    { name: "--anga-color-fg-muted", description: "Body text." },
    { name: "--anga-color-carbon", description: "Info accent." },
    { name: "--anga-color-gain", description: "Success accent." },
    { name: "--anga-color-pending", description: "Warning accent." },
    { name: "--anga-color-danger", description: "Danger accent." },
    { name: "--anga-border-width", description: "Border weight." },
    { name: "--anga-radius-md", description: "Corner radius." },
    { name: "--anga-font-size-sm", description: "Body size." },
  ],
  a11y: {
    role: "alert or status (when live), otherwise specific to the author",
    aria: ["role=alert", "role=status", "aria-live"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves to actions and the close button." },
      { keys: "Enter / Space", action: "Activates the focused close button." },
    ],
    notes: [
      "live renders the surface as a live region: danger is assertive, every other variant is polite. Use it only for a message that arrives after load; a message present at load does not need live.",
      "The close button only emits dismiss. The author decides whether to hide the alert and must keep the remaining focus target stable.",
      "The variant glyph is decorative. The variant is not announced, so the text must carry the severity.",
    ],
  },
});
