import { defineManifest } from "../../core/manifest.ts";

export const sidebarManifest = defineManifest({
  tag: "anga-sidebar",
  name: "Sidebar",
  summary: "A collapsible side panel with header, navigation and footer regions.",
  status: "stable",
  props: [
    {
      name: "collapsed",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Collapses the panel to icons or off canvas, according to collapsible.",
    },
    {
      name: "collapsible",
      type: "string",
      reflect: true,
      default: "icon",
      description: "icon | offcanvas | none. none removes the built-in toggle.",
    },
    { name: "side", type: "string", reflect: true, default: "left", description: "left | right." },
    {
      name: "sticky",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Keeps the panel in view while the page scrolls.",
    },
    {
      name: "label",
      type: "string",
      default: "Sidebar",
      description: "Accessible name for the complementary landmark.",
    },
    {
      name: "toggleLabel",
      type: "string",
      attribute: "toggle-label",
      default: "Toggle sidebar",
      description: "Accessible name for the built-in toggle button.",
    },
  ],
  events: [
    {
      name: "toggle",
      react: "onToggle",
      detail: "{ collapsed: boolean }",
      description: "Fired when the built-in toggle changes the collapsed state.",
    },
  ],
  slots: [
    { name: "header", description: "Brand or workspace switcher at the top." },
    { name: "(default)", description: "Navigation list." },
    { name: "footer", description: "Account, help or settings at the bottom." },
  ],
  parts: [
    { name: "root", description: "The panel." },
    { name: "header", description: "Header wrapper." },
    { name: "content", description: "Main navigation wrapper." },
    { name: "footer", description: "Footer wrapper." },
    { name: "toggle", description: "Built-in collapse button." },
  ],
  tokens: [
    { name: "--anga-sidebar-width", description: "Expanded width." },
    { name: "--anga-sidebar-width-collapsed", description: "Icon-collapsed width." },
    {
      name: "--anga-sidebar-toggle-width",
      description: "Off-canvas rail width, which keeps the toggle.",
    },
    { name: "--anga-color-bg", description: "Panel surface." },
    { name: "--anga-color-bg-subtle", description: "Toggle hover surface." },
    { name: "--anga-color-border", description: "Panel edge." },
    { name: "--anga-border-width", description: "Edge weight." },
    { name: "--anga-space-3", description: "Header, content and footer padding." },
    { name: "--anga-space-2", description: "Gap between regions." },
    { name: "--anga-font-size-sm", description: "Toggle label size." },
  ],
  a11y: {
    role: "complementary (aside)",
    aria: ["aria-label", "aria-expanded", "aria-hidden", "inert"],
    keyboard: [
      { keys: "Tab / Shift+Tab", action: "Moves through the toggle and the slotted navigation." },
      { keys: "Enter / Space", action: "Activates the focused toggle." },
    ],
    notes: [
      "The panel is an aside with the label prop as its accessible name. Do not nest another labelled complementary landmark inside it.",
      "Icon collapse keeps the navigation focusable in a narrow rail. Off-canvas collapse hides the header, content and footer and leaves a toggle rail, so the reader can reopen the panel without leaving the page.",
      "The component does not trap focus and does not open the panel on small screens by itself. Use the toggle event or a media query in the app.",
    ],
  },
});
