import { defineManifest } from "../../core/manifest.ts";

export const drawerManifest = defineManifest({
  tag: "anga-drawer",
  name: "Drawer",
  summary: "A modal bottom sheet with a draggable handle and explicit close reasons.",
  status: "stable",
  props: [
    {
      name: "open",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Whether the drawer is open.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg | full",
    },
    {
      name: "modal",
      type: "boolean",
      attribute: false,
      default: true,
      description: "Use showModal() and lock page scroll.",
    },
    {
      name: "closable",
      type: "boolean",
      default: true,
      description: "Whether Escape, the backdrop, the close button and a drag can close it.",
    },
    {
      name: "label",
      type: "string",
      description: "Accessible name for the drawer.",
    },
    {
      name: "closeLabel",
      type: "string",
      attribute: "close-label",
      default: "Close",
      description: "Accessible name for the close button.",
    },
    {
      name: "draggable",
      type: "boolean",
      default: true,
      description: "Whether the handle can drag the sheet down to close it.",
    },
  ],
  events: [
    {
      name: "close",
      react: "onClose",
      detail: '{ reason: "escape" | "backdrop" | "button" | "drag" | "api" }',
      description: "Fired after the drawer closes, with the reason.",
    },
  ],
  slots: [
    { name: "title", description: "Drawer heading." },
    { name: "", description: "(default) Drawer body." },
    { name: "footer", description: "Action row." },
  ],
  parts: [
    { name: "dialog", description: "The native <dialog> element." },
    { name: "backdrop", description: "The dimmed area behind the sheet." },
    { name: "panel", description: "The bottom sheet surface." },
    { name: "handle", description: "The grab handle used for dragging." },
    { name: "header", description: "Title and close row." },
    { name: "title", description: "Title container." },
    { name: "body", description: "Body container." },
    { name: "footer", description: "Footer container." },
    { name: "close", description: "Close button." },
  ],
  tokens: [
    { name: "--anga-backdrop", description: "Backdrop colour." },
    { name: "--anga-color-bg", description: "Sheet background." },
    { name: "--anga-color-fg-muted", description: "Handle and close button colour." },
    { name: "--anga-color-border", description: "Sheet border." },
    { name: "--anga-radius-lg", description: "Sheet corner radius." },
    { name: "--anga-shadow-dialog", description: "Sheet shadow." },
    { name: "--anga-drawer-width", description: "Sheet width." },
    { name: "--anga-drawer-height", description: "Maximum sheet height." },
  ],
  a11y: {
    role: "dialog",
    aria: ["aria-modal (native)", "aria-label"],
    keyboard: [
      { keys: "Escape", action: "Closes the drawer when closable." },
      { keys: "Tab / Shift+Tab", action: "Cycles focus within the modal drawer." },
      { keys: "Pointer drag", action: "Drag the handle down more than 25% to close." },
    ],
    notes: [
      "Built on the native <dialog> element: the browser owns the top layer and the inert background.",
      "The drawer restores focus to the element that was focused before it opened.",
      "Dragging is a pointer gesture on the handle; the sheet follows the pointer and snaps back below the threshold.",
    ],
  },
});
