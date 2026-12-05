import { defineManifest } from "../../core/manifest.ts";

export const messageScrollerManifest = defineManifest({
  tag: "anga-message-scroller",
  name: "MessageScroller",
  summary:
    "A streaming chat transcript that anchors turns, follows the live edge and preserves the reader's place.",
  status: "experimental",
  props: [
    {
      name: "autoScroll",
      type: "boolean",
      attribute: "auto-scroll",
      reflect: true,
      default: false,
      description:
        "Follow the live edge while the reader is at it. Release on wheel, touch, pointer, keyboard or selection. Chat apps turn this on.",
    },
    {
      name: "defaultScrollPosition",
      type: "string",
      attribute: "default-scroll-position",
      reflect: true,
      default: "last-anchor",
      description:
        "Where a saved transcript opens: start | end | last-anchor. last-anchor falls back to end when no anchor exists.",
    },
    {
      name: "scrollPreviousItemPeek",
      type: "number",
      attribute: "scroll-previous-item-peek",
      default: 64,
      description: "Pixels of the previous row kept visible above a newly anchored turn.",
    },
    {
      name: "preserveScrollOnPrepend",
      type: "boolean",
      attribute: "preserve-scroll-on-prepend",
      default: true,
      description:
        "Keep the first visible row in place when older rows are prepended. Set the property to false to opt out.",
    },
    {
      name: "label",
      type: "string",
      default: "Messages",
      description: "Accessible name of the transcript region.",
    },
    {
      name: "busy",
      type: "boolean",
      reflect: true,
      default: false,
      description: "Marks the transcript aria-busy while a turn streams.",
    },
    {
      name: "showButton",
      type: "boolean",
      attribute: "show-button",
      default: true,
      description:
        "Render the default jump-to-latest control. Set the property to false when you provide a button slot.",
    },
    {
      name: "buttonLabel",
      type: "string",
      attribute: "button-label",
      default: "Jump to latest",
      description: "Accessible name of the default jump control.",
    },
  ],
  events: [
    {
      name: "scroll-state",
      react: "onScrollState",
      detail: "{ start: boolean; end: boolean }",
      description: "Fired when the transcript can scroll toward the start or the end.",
    },
    {
      name: "visibility-change",
      react: "onVisibilityChange",
      detail: "{ currentAnchorId: string | null; visibleMessageIds: string[] }",
      description:
        "Fired when the current anchored turn or the set of visible message ids changes. Rows need a message-id to participate.",
    },
  ],
  slots: [
    {
      name: "",
      description:
        "(default) One <anga-message-item> per row: messages, markers or history controls.",
    },
    {
      name: "button",
      description: "Optional custom jump control. Replaces the built-in button.",
    },
  ],
  parts: [
    { name: "viewport", description: "The scrollable region. Keyboard-focusable and labelled." },
    { name: "content", description: "The role=log transcript container around the slot." },
    { name: "button", description: "The default jump-to-latest button." },
  ],
  tokens: [
    { name: "--anga-chat-max-width", description: "Maximum width of the transcript column." },
    { name: "--anga-chat-gap", description: "Gap between transcript rows." },
    { name: "--anga-space-3", description: "Viewport padding and button inset." },
    { name: "--anga-space-4", description: "Transcript padding." },
    { name: "--anga-color-bg", description: "Jump button surface." },
    { name: "--anga-color-bg-subtle", description: "Jump button hover surface." },
    { name: "--anga-color-fg", description: "Jump button text." },
    { name: "--anga-color-border", description: "Jump button border." },
    { name: "--anga-border-width", description: "Jump button border weight." },
    { name: "--anga-radius-md", description: "Jump button radius." },
    { name: "--anga-shadow-popover", description: "Jump button shadow." },
  ],
  a11y: {
    role: "region / log",
    aria: ["aria-label", "aria-busy", "aria-live", "aria-relevant"],
    keyboard: [
      {
        keys: "PageUp / PageDown / ArrowUp / ArrowDown / Home / End",
        action: "Scroll the focused transcript with the platform's native scrolling.",
      },
      { keys: "Tab", action: "Moves focus into the transcript and then to its controls." },
      { keys: "Enter / Space", action: "Activates the jump-to-latest button when it is active." },
    ],
    notes: [
      "The viewport is role=region, labelled and focusable so keyboard users can scroll it directly.",
      "The content is role=log with aria-relevant=additions, so new rows are announced but token-by-token mutations are not.",
      "The jump control is inert and out of the tab order when there is nothing to scroll toward.",
      "Never move the reader against their intent: wheel, touch, pointer, scroll keys and text selection release auto-follow.",
    ],
  },
});

export const messageItemManifest = defineManifest({
  tag: "anga-message-item",
  name: "MessageItem",
  summary: "A measured row inside an <anga-message-scroller>.",
  status: "experimental",
  props: [
    {
      name: "messageId",
      type: "string",
      attribute: "message-id",
      reflect: true,
      description:
        "Stable row id used by scrollToMessage and visibility tracking. Strongly recommended on every row.",
    },
    {
      name: "scrollAnchor",
      type: "boolean",
      attribute: "scroll-anchor",
      reflect: true,
      default: false,
      description:
        "Marks the row as the start of a turn. New anchored rows settle near the top with a peek of the previous row.",
    },
  ],
  events: [],
  slots: [{ name: "", description: "(default) The row content: a message, marker or control." }],
  parts: [{ name: "item", description: "The row wrapper the scroller measures." }],
  tokens: [],
  a11y: {
    role: "none (layout wrapper)",
    aria: [],
    keyboard: [],
    notes: [
      "Rows are presentational until the content you slot in gives them meaning.",
      "Do not set content-visibility or a fixed height on the row; the scroller measures it.",
    ],
  },
});
