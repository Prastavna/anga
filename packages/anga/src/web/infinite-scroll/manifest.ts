import { defineManifest } from "../../core/manifest.ts";

export const infiniteScrollManifest = defineManifest({
  tag: "anga-infinite-scroll",
  name: "InfiniteScroll",
  summary: "Fires load when a sentinel nears the viewport, with a manual fallback button.",
  status: "experimental",
  props: [
    {
      name: "loading",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Shows the loading status and guards against repeated load events.",
    },
    {
      name: "disabled",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Stops observation-driven and manual loads.",
    },
    {
      name: "threshold",
      type: "number",
      default: 200,
      description: "Distance before the sentinel at which load fires, in pixels.",
    },
    {
      name: "root",
      type: "string",
      default: "",
      description:
        "CSS selector for the scrollable ancestor. Empty observes the viewport. The element is resolved when observation starts.",
    },
    {
      name: "label",
      type: "string",
      default: "Load more",
      description: "Text of the manual load button in the sentinel.",
    },
    {
      name: "loadingText",
      type: "string",
      attribute: "loading-text",
      default: "Loading more",
      description: "Text announced by the polite status while loading.",
    },
  ],
  events: [
    {
      name: "load",
      react: "onLoad",
      description:
        "Fired when the sentinel intersects and the element is not loading or disabled. The consumer sets loading and later clears it.",
    },
  ],
  slots: [{ name: "(default)", description: "The content already loaded." }],
  parts: [
    { name: "root", description: "Outer wrapper." },
    { name: "content", description: "Wrapper around the loaded content." },
    { name: "sentinel", description: "Observed marker and manual load button. Always rendered." },
    { name: "status", description: "Polite live status, hidden when not loading." },
  ],
  tokens: [
    { name: "--anga-color-bg", description: "Load button surface." },
    { name: "--anga-color-bg-subtle", description: "Load button hover surface." },
    { name: "--anga-color-fg", description: "Load button text." },
    { name: "--anga-color-fg-muted", description: "Loading status text." },
    { name: "--anga-color-border", description: "Load button border." },
    { name: "--anga-border-width", description: "Load button border weight." },
    { name: "--anga-radius-sm", description: "Load button corner radius." },
    { name: "--anga-font-size-sm", description: "Button and status text size." },
  ],
  a11y: {
    role: "status",
    aria: ["aria-busy", "aria-live", "role=status"],
    keyboard: [
      { keys: "Tab", action: "Moves to the manual load button in the sentinel." },
      { keys: "Enter / Space", action: "Requests the next page from the load button." },
    ],
    notes: [
      "The status region is role=status with aria-live=polite and is hidden when not loading, so the reader hears the text once.",
      "The sentinel is always rendered, including when IntersectionObserver is unavailable; the manual button stays available.",
      "load fires once per intersection. The guard resets only after loading becomes false, so a consumer cannot be asked to load twice for the same page.",
    ],
  },
});
