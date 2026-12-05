import { defineManifest } from "../../core/manifest.ts";

export const attachmentManifest = defineManifest({
  tag: "anga-attachment",
  name: "Attachment",
  summary: "A file chip with a thumbnail, metadata, upload progress and remove or retry actions.",
  status: "experimental",
  props: [
    {
      name: "name",
      type: "string",
      default: "",
      description: "File name shown in the chip.",
    },
    {
      name: "size",
      type: "number",
      default: 0,
      description: "File size in bytes. Formatted as B, KB, MB or GB.",
    },
    {
      name: "type",
      type: "string",
      default: "",
      description: "MIME type. Used for the fallback badge and the metadata line.",
    },
    {
      name: "src",
      type: "string",
      default: "",
      description: "Thumbnail image URL. Falls back to a file-type badge.",
    },
    {
      name: "status",
      type: "string",
      reflect: true,
      default: "done",
      description: "uploading | done | error.",
    },
    {
      name: "progress",
      type: "number",
      reflect: true,
      default: 0,
      description: "Upload progress from 0 to 100. Shown while status is uploading.",
    },
    {
      name: "removable",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Shows a remove button.",
    },
  ],
  events: [
    {
      name: "remove",
      react: "onRemove",
      detail: "{ name: string }",
      description: "Fired when the remove button is pressed.",
    },
    {
      name: "retry",
      react: "onRetry",
      detail: "{ name: string }",
      description: "Fired when the retry button is pressed after an error.",
    },
  ],
  slots: [],
  parts: [
    { name: "media", description: "Thumbnail, or the file-type badge." },
    { name: "meta", description: "File name and the type/size line." },
    { name: "progress", description: "Upload progress track and fill." },
    { name: "actions", description: "Remove and retry buttons." },
  ],
  tokens: [
    { name: "--anga-color-bg-subtle", description: "Chip and media fallback surface." },
    { name: "--anga-color-border", description: "Chip border." },
    { name: "--anga-radius-md", description: "Chip corner radius." },
    { name: "--anga-space-2", description: "Gap inside the chip and actions." },
    { name: "--anga-space-3", description: "Padding around the chip." },
    { name: "--anga-font-size-sm", description: "File name size." },
    { name: "--anga-font-size-xs", description: "Metadata and action size." },
    { name: "--anga-color-fg-muted", description: "Metadata text." },
    { name: "--anga-color-accent", description: "Progress fill." },
    { name: "--anga-color-danger", description: "Error state and retry action." },
  ],
  a11y: {
    role: "group (attachment chip)",
    aria: ["aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves between the chip's action buttons." },
      { keys: "Enter / Space", action: "Activates the focused remove or retry button." },
    ],
    notes: [
      "The chip is a labelled group. A thumbnail is decorative because the file name already names the group.",
      "Progress is a role=progressbar with a value once progress is above zero; at zero it is indeterminate.",
      "Remove and retry are real buttons with explicit accessible names.",
      "The chip is presentational otherwise; the app owns upload state and retries.",
    ],
  },
});
