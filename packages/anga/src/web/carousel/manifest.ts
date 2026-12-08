import { defineManifest } from "../../core/manifest.ts";

export const carouselManifest = defineManifest({
  tag: "anga-carousel",
  name: "Carousel",
  summary: "A scroll-snap carousel with built-in controls, a live status and slide semantics.",
  status: "stable",
  props: [
    {
      name: "index",
      type: "number",
      model: true,
      modelEvent: "change",
      default: 0,
      description: "Zero-based index of the active slide.",
    },
    {
      name: "orientation",
      type: "string",
      reflect: true,
      default: "horizontal",
      description: "horizontal | vertical. Sets the scroll and keyboard axis.",
    },
    {
      name: "loop",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Wrap from the last slide to the first and back.",
    },
    {
      name: "slidesPerView",
      type: "number",
      attribute: "slides-per-view",
      default: 1,
      description: "Number of slides visible at once.",
    },
    {
      name: "label",
      type: "string",
      default: "Carousel",
      description: "Accessible name of the carousel region.",
    },
  ],
  events: [
    {
      name: "change",
      react: "onChange",
      detail: "{ index: number }",
      description: "Fired when the active slide changes through a control or the keyboard.",
    },
  ],
  slots: [
    { name: "", description: "(default) The slides." },
    { name: "previous", description: "Custom previous control. Replaces the built-in button." },
    { name: "next", description: "Custom next control. Replaces the built-in button." },
  ],
  parts: [
    { name: "root", description: "The labelled carousel region." },
    { name: "viewport", description: "The scroll-snap viewport." },
    { name: "track", description: "The flex track around the slides." },
    { name: "previous", description: "The built-in previous button." },
    { name: "next", description: "The built-in next button." },
    { name: "status", description: "The polite live region that announces the active slide." },
  ],
  tokens: [
    { name: "--anga-carousel-gap", description: "Gap between slides." },
    {
      name: "--anga-carousel-control-size",
      description: "Inline and block size of the built-in controls.",
    },
    { name: "--anga-carousel-control-bg", description: "Built-in control surface." },
    { name: "--anga-carousel-control-fg", description: "Built-in control glyph." },
    { name: "--anga-carousel-status-color", description: "Status text colour." },
    { name: "--anga-color-bg", description: "Control surface fallback." },
    { name: "--anga-color-fg", description: "Control glyph fallback." },
    { name: "--anga-color-fg-muted", description: "Status text fallback." },
    { name: "--anga-color-border", description: "Control border." },
    { name: "--anga-border-width", description: "Control border weight." },
    { name: "--anga-radius-md", description: "Control radius." },
    { name: "--anga-space-2", description: "Gap between controls and status." },
    { name: "--anga-font-size-xs", description: "Status text size." },
    { name: "--anga-focus-ring-width", description: "Focus ring width." },
    { name: "--anga-focus-ring-color", description: "Focus ring colour." },
    { name: "--anga-focus-ring-offset", description: "Focus ring offset." },
  ],
  a11y: {
    role: "region / group",
    aria: ["aria-label", "aria-roledescription", "aria-live", "aria-atomic"],
    keyboard: [
      {
        keys: "ArrowRight / ArrowLeft",
        action: "Move to the next/previous slide in horizontal orientation.",
      },
      {
        keys: "ArrowDown / ArrowUp",
        action: "Move to the next/previous slide in vertical orientation.",
      },
    ],
    notes: [
      "Light-DOM children are decorated as role=group slides with aria-roledescription=slide.",
      "An author-provided aria-label on a slide is never overwritten.",
      "The status region announces the active slide as 'Slide 2 of 4'.",
    ],
  },
});
