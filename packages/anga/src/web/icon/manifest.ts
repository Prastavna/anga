import { defineManifest } from "../../core/manifest.ts";

export const iconManifest = defineManifest({
  tag: "anga-icon",
  name: "Icon",
  summary:
    "An inline SVG icon from the ANGA registry, decorative by default and labelled on request.",
  status: "stable",
  props: [
    {
      name: "name",
      type: "string",
      reflect: true,
      default: "",
      description:
        "Registered icon name, such as check or chevron-down. Empty falls back to the default slot.",
    },
    {
      name: "label",
      type: "string",
      default: "",
      description:
        "Accessible name. When set, the icon becomes role=img; when empty it is decorative and hidden from assistive technology.",
    },
    {
      name: "size",
      type: "string",
      reflect: true,
      default: "md",
      description: "sm | md | lg | xl. Also set --anga-icon-size directly.",
    },
    {
      name: "variant",
      type: "string",
      reflect: true,
      default: "outline",
      description:
        "outline | filled. A filled request falls back to the outline definition when no filled icon is registered.",
    },
    {
      name: "mirror",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Flip the icon horizontally. Use it for directional icons in RTL layouts.",
    },
  ],
  events: [],
  slots: [
    {
      name: "",
      description:
        "A custom inline SVG. Used only when name is empty or not registered, so an app is never blocked by a missing icon.",
    },
  ],
  parts: [
    { name: "icon", description: "The sizing box and accessibility surface." },
    { name: "svg", description: "The rendered SVG from the registry." },
  ],
  tokens: [
    { name: "--anga-icon-size", description: "Icon box. Also set by the size property." },
    { name: "--anga-icon-color", description: "Icon colour. Defaults to currentColor." },
    {
      name: "--anga-icon-stroke-width",
      description: "Stroke width for outline icons. Defaults to 2 on the 24 unit grid.",
    },
  ],
  a11y: {
    role: "img (when labelled), otherwise hidden from assistive technology",
    aria: ["aria-label", "aria-hidden", "role"],
    keyboard: [],
    notes: [
      "An icon inside a button or link that already has visible text must stay decorative: leave label empty.",
      "Give a standalone icon a label, and give the interactive parent its own accessible name.",
      "The inner SVG is always aria-hidden. The label lives on the icon surface, so assistive technology reads one name, not two.",
      "A missing name renders the default slot. Put a fallback SVG in the slot when the icon set may not be registered.",
    ],
  },
});
