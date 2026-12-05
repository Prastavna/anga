# ADR 0002 — AI chat layer

- **Status:** accepted
- **Date:** 2026-12-05
- **Deciders:** ANGA maintainers

## Context

A growing share of Prastavna apps are AI products. The common surface is a
conversation: a transcript that streams, a prompt field, attachments, and the
steps an agent takes. Today ANGA has form controls, tabs, overlays and a
validation story, but nothing for that surface.

shadcn/ui now owns the reference implementation. In June 2026 it shipped
`MessageScroller`, `Message`, `Bubble`, `Attachment` and `Marker`; in October
2026 it added `Trace` and `Code Block` and published 21 "AI Elements" patterns
(Chat, Prompt Input, Reasoning, Tool, Plan, Subagent, Sources, and so on).
Vercel's AI Elements is deprecated at the end of November 2026 in favour of
that work.

The catch is that shadcn's offering is not a package. It is React + Tailwind +
AI SDK code copied into a project, with variants for Base UI, React Aria and
Radix. None of it can be consumed by our Vue, Nuxt or Astro apps, and most of
our surface is Vue.

What is portable is the behaviour contract. The
[MessageScroller docs](https://ui.shadcn.com/docs/components/base/message-scroller)
distil 15 rules for a streaming transcript: follow only while the reader is at
the live edge, release on user intent, anchor new turns, preserve position when
history is prepended, reopen saved threads at the last meaningful turn, and
never move the reader against their intent. That contract is
framework-independent, and it is the hard part.

## Decision

**Build a conversation layer as ANGA web components, not a React port.**

1. The first release is the conversation layer: `message-scroller`,
   `message-item`, `message`, `bubble`, `prompt-input`, `attachment` and
   `marker`, plus a spinner prerequisite and chat tokens.
2. The agentic patterns (Trace, Reasoning, Tool, Plan, Subagent, Queue, Task,
   Sources, …) are documented compositions of those primitives. A few may
   graduate to elements if demand justifies the manifest, conformance, SSR and
   accessibility cost. We do not ship all 21 patterns as elements.
3. The layer is transport-agnostic. Elements expose properties, methods and
   events. They know nothing about the AI SDK, assistant-ui, LangGraph or SSE;
   the app wires the transport.
4. Message anatomy supports **both** props and named slots. `align`, `name`,
   `time`, `status` and `avatar-src` cover the common case; `avatar`, `header`,
   `footer` and the default slot cover custom composition. The Vue runtime
   already clones named-slot VNodes with a `slot` attribute
   (`src/vue/runtime.ts`), so no generator change is required. Add a Vue and
   React conformance case to keep it true.
5. Styling goes through a `--anga-chat-*` token group. The Morning Edition
   remains the default (square, hairline, editorial); `themes/shadcn.css` maps
   the same tokens to shadcn's `muted`, `primary`, `card` and `border` so
   shadcn apps look native.
6. Content rendering stays out of the package. Markdown, syntax highlighting,
   persistence and virtualization remain app-side or optional integrations.

## Components

### `<anga-message-scroller>` and `<anga-message-item>`

The flagship. Owns the scroll viewport and row behaviour; it does not own
messages, transport or persistence.

```html
<anga-message-scroller
  auto-scroll
  default-scroll-position="last-anchor"
  scroll-previous-item-peek="64"
  label="Messages"
>
  <anga-message-item message-id="m1" scroll-anchor>
    <anga-message align="end">…</anga-message>
  </anga-message-item>
  <anga-message-item message-id="m2">
    <anga-message>…</anga-message>
  </anga-message-item>
</anga-message-scroller>
```

Properties:

- `auto-scroll` (boolean, default `false`) — follow the live edge while the
  reader is at it. Chat recipes turn this on.
- `default-scroll-position` (`start | end | last-anchor`, default
  `last-anchor`) — where a saved transcript opens.
- `scroll-previous-item-peek` (number, default `64`) — pixels of the previous
  row kept visible above a newly anchored turn.
- `preserve-scroll-on-prepend` (boolean, default `true`).
- `label` (string, default `"Messages"`) — accessible name of the viewport.
- `busy` (boolean, default `false`) — forwarded as `aria-busy` while a turn
  streams.
- `show-button` (boolean, default `true`) — render the default jump control.

Methods: `scrollToStart()`, `scrollToEnd()`, `scrollToMessage(id)`,
`getScrollable(): { start, end }`.

Events: `scroll-state` (`{ start, end }`), `visibility-change`
(`{ currentAnchorId, visibleMessageIds }`).

Parts: `viewport`, `content`, `button`. The default button can be replaced
with a light-DOM element in the `button` slot.

Data attributes for CSS: `data-autoscrolling`, `data-pending-scroll`,
`data-scrollable` on the host and viewport.

Accessibility: the viewport is `role="region"`, labelled and focusable
(`tabindex="0"`); the content is `role="log"` with
`aria-relevant="additions"`; the control is a real button that is `inert` and
out of the tab order when there is nothing to scroll toward. New rows are
announced as additions, not token by token.

Behaviour follows the shadcn contract:

- follow only while at the live edge; release on wheel, touch, keyboard scroll,
  pointer/selection or an explicit jump;
- a new `scroll-anchor` row settles near the top with a peek of the previous
  row;
- streamed growth follows only in the follow state;
- prepended history preserves the first visible row and its offset;
- `last-anchor` opens a saved thread at the last anchor, falling back to `end`;
- `data-pending-scroll` hides the viewport until the opening position is
  applied, avoiding a flash;
- stop, retry, regenerate and errors do not move the transcript;
- long threads stay responsive through `content-visibility: auto` on rows and
  no React-style re-render of the transcript on scroll.

### `<anga-message>`

Row layout with `align` (`start | end`), `name`, `time`, `status`,
`avatar-src` and `avatar-alt` props. Slots: default content, plus `avatar`,
`header` and `footer`.

Parts: `row`, `avatar`, `content`, `header`, `footer`.

### `<anga-bubble>`

The message surface. `variant` (`solid | muted | outline`), `align`
(`start | end`), optional collapsible content. Slots: default, `actions`,
`reactions`. Parts: `bubble`, `content`, `actions`, `reactions`.

### `<anga-prompt-input>`

A labelled textarea with attachments, actions and a send/stop control.

Properties: `value` (model), `placeholder`, `status`
(`idle | submitting | streaming | error`), `disabled`, `max-rows`, `accept`,
`multiple`, `label`.

Slots: `actions` (attach, model selector), `send`. Events: `submit`
(`{ text, files }`), `stop`, `change` (`{ value }`).

Behaviour: auto-resize, Enter sends, Shift+Enter inserts a newline, IME
composition never submits, paste and drag/drop add files, attachment chips
render above the field, and the control becomes stop while streaming. It is a
`role="group"`, not a nested `<form>`; inside a form it prevents the default
submit and dispatches its own event.

### `<anga-attachment>`

`name`, `size`, `type`, `src`, `status` (`uploading | done | error`),
`progress`, `removable`. Events: `remove`, `retry`. Parts: `media`, `meta`,
`progress`, `actions`.

### `<anga-marker>`

Status, system note, date break or divider. `variant`
(`note | status | separator | date`), `tone` (`neutral | info | running |
error | success`). Slots: default, `icon`. Parts: `marker`, `icon`, `content`,
`line`. `role="status"` only when the app marks it live; separators use
`role="separator"`.

### Supporting

- `<anga-spinner>` — needed by the prompt input, attachments and streaming
  markers. Small, manifest-driven, `label` prop.
- Chat tokens: `--anga-chat-max-width`, `--anga-chat-gap`,
  `--anga-chat-bubble-bg`, `--anga-chat-bubble-fg`, `--anga-chat-user-bg`,
  `--anga-chat-user-fg`, `--anga-chat-avatar-size`, `--anga-chat-radius`.
- Utilities: `.anga-shimmer` for live status and `.anga-scroll-fade` for
  scroll-aware edge masks.

## Implementation notes

**Scroller.** The viewport lives in the shadow root; rows are slotted light
DOM. Measure with `getBoundingClientRect` and item offsets, not a parallel
model. Use `overflow-anchor: none`, a passive scroll listener, rAF-throttled
writes, a `ResizeObserver` on the content and rows, a `MutationObserver` for
appends and anchor changes, and an `IntersectionObserver` that only runs while
something subscribes to visibility. Track programmatic scrolls so they do not
read as user intent. Respect `prefers-reduced-motion` for smooth jumps. Never
animate height, margin or padding on row entrances.

**Content visibility.** `content-visibility: auto` plus
`contain-intrinsic-size` keeps long transcripts cheap, but measurements must
use item offsets rather than assuming every row has been painted. Keep the
fallback path simple and test both.

**Vue and React.** The default slot carries message content. Named slots work
in Vue through the existing runtime and in React through the native `slot`
attribute. Add a conformance case for both so a future runtime change does not
silently drop `avatar` or `footer`.

**SSR.** All elements stay import-safe. The scroller renders declarative
shadow DOM with slotted content; `data-pending-scroll` hides the viewport until
the client applies `end` or `last-anchor`. `start` needs no hide. The optional
inline script for `end` is documented but not injected by the element. Add the
new elements to `scripts/ssr-check.ts`.

**Tests.** The manifest contract covers props, events, slots, parts, tokens and
keyboard. Shared specs run against web, React and Vue. Playwright covers the
parts happy-dom cannot: anchoring, follow/release, prepend preservation, saved
threads, pending scroll, jump-to-message, visibility, live-region behaviour,
reduced motion, and a long-transcript smoke test. Add a playground fixture with
scripted streaming.

## Consequences

**Good**

- One scroll and accessibility implementation serves Vue, React, Astro and
  plain HTML.
- The app keeps its transport, markdown renderer and persistence.
- Concepts map one-to-one to shadcn, so teams can migrate a screen at a time.
- The hard behaviour is tested once, in all three browsers.

**Bad**

- The scroller is a significant piece of imperative DOM code and the main
  schedule risk.
- Shadow DOM limits cross-root ARIA; the transcript must stay self-contained.
- Seven new elements add a meaningful manifest, conformance, SSR and
  accessibility matrix.
- Content rendering, virtualization and AI SDK integration are explicitly out
  of scope, so consumers still assemble a real chat app.

## Deferred

- `trace` and `trace-item`, `code-block`, and the Reasoning/Tool/Plan/Subagent/
  Queue/Task/Terminal/Stack Trace/Test Results compositions.
- `questionnaire`, `model-selector`, `sources`, `inline-citation`, `context`,
  `checkpoint`, `confirmation`, `file-tree`.
- A popover primitive (needed by citations and model menus), a progress
  primitive (context meter) and a disclosure primitive (reasoning and trace).
- Markdown rendering, syntax highlighting, AI SDK/TanStack AI helpers,
  virtualization, voice/audio, and workflow canvas.

## Sequencing

1. This ADR and a scroller spike behind a playground fixture.
2. `message-scroller` + `message-item`, then `message`, `bubble`, `marker`.
3. `spinner`, `prompt-input`, `attachment`.
4. Chat tokens, shadcn bridge, docs and Playwright coverage.

The scroller is roughly half the effort. Everything else is comparatively
small once the row and scroll contracts are stable.

## Update — scroller spike (2026-12-05)

The spike landed:

- `anga-message-scroller` and `anga-message-item` are in the manifest registry
  with generated React and Vue adapters and per-component subpath exports.
- Opening position, anchored turns, live-edge follow, intent release, prepend
  preservation, jump-to-message, pending scroll, visibility events and the
  inert jump control are covered by `test/browser/message-scroller.spec.ts` in
  Chromium, Firefox and WebKit.
- The playground has a `/chat.html` fixture with scripted streaming, history
  prepending and explicit scroll controls.
- Web, React and Vue conformance plus the SSR gate include both elements.

Two implementation details are worth keeping:

1. Layout settles after the first measure. `content-visibility`, fonts and
   images can change row heights, so the scroller re-applies its opening
   position for a short window before ResizeObserver is allowed to follow. Any
   explicit scroll or pointer intent ends that window immediately.
2. Programmatic scrolls are identified by their target position, not a timer.
   A scroll event that lands on the target keeps the command's follow state; a
   scroll event anywhere else is reader intent and releases follow at once.

Next: `message`, `bubble` and `marker`, then `spinner`, `prompt-input` and
`attachment`.

## Update — transcript slice (2026-12-05)

The read side is complete:

- `anga-message` renders the row and the avatar, header and footer fallbacks.
  Props cover the common case; named slots replace one part at a time. The
  initials fallback keeps a transcript readable before an app has avatars.
- `anga-bubble` carries the surface variants. Actions and reactions are slots,
  so they remain ordinary light DOM and the app keeps their semantics.
- `anga-marker` covers notes, status, date breaks and separators. `live` is an
  explicit opt-in for announcements; a static note should not become a live
  region.
- `anga-spinner` is decorative by default. A labelled spinner is a status; an
  unlabelled one can sit inside an `aria-busy` control without double-speaking.
- The `--anga-chat-*` tokens now exist in the default theme and the shadcn
  bridge. `.anga-shimmer` covers live text such as "Thinking…". The `/chat.html`
  fixture and the new `/docs/#/chat` page use the primitives end to end.

The composer — `anga-prompt-input` and `anga-attachment` — is next. After that
the conversation layer is usable without any agentic patterns.

## Update — composer slice (2026-12-06)

The conversation layer is complete:

- `anga-prompt-input` is a labelled `role="group"` with a growing textarea,
  attachment chips, an `actions` slot and a `send` slot. Enter sends,
  Shift+Enter is a newline, IME composition never submits, and paste, drop or
  the attach button add files filtered by `accept`. `submit` carries
  `{ text, files }` and the composer clears itself; `status="streaming"` swaps
  the default control for Stop and fires `stop`. It never acts as a nested form.
- `anga-attachment` is the shared file chip: thumbnail or type badge, formatted
  size, an accessible progress bar while uploading, and remove/retry actions.
  Like the composer it stays transport-agnostic: the app owns upload state.
- The `send` slot replaces the default control, so an app that needs a custom
  composer still gets the same keyboard, attachment and clearing contract.
- The `/chat.html` fixture now sends through the composer and demonstrates the
  Stop state. The `/docs/#/chat` page documents both elements, includes a chip
  in the transcript and runs the composer in the a11y gate.
- Web, React and Vue conformance and the SSR gate include both elements.
  Playwright covers real Enter/Shift+Enter, IME, form isolation, paste/drop,
  chip removal and the send/stop switch.

Next: `trace` + `trace-item` and `code-block`, after the supporting disclosure,
popover and progress primitives. Everything else stays a documented
composition for now.

## Update — disclosure primitive (2026-12-06)

The first supporting primitive landed:

- `anga-disclosure` wraps a native `<details>` and `<summary>`. The platform
  owns the expanded state, Enter/Space activation and hiding the content, so
  there is no custom keyboard contract to maintain.
- `open` is controlled and reflected. `change` fires only for reader toggles;
  a programmatic update does not echo back, which keeps React and Vue
  controlled values stable.
- `summary` covers the common label and a `summary` slot replaces it for custom
  trigger markup. `disabled` removes the trigger from the tab order, sets
  `aria-disabled` and blocks both pointer and keyboard activation.
- `plain` and `bordered` variants use the house tokens, and the chevron rotates
  without animating height. The element therefore stays cheap inside a
  transcript and respects reduced motion.
- Web, React and Vue conformance, the SSR gate and Playwright cover the native
  toggle, the controlled-open behaviour, the disabled guard and the slot.

Next: `progress` and `popover`, then `trace` + `trace-item` and `code-block`.

## Update — progress primitive (2026-12-06)

The second supporting primitive landed:

- `anga-progress` is determinate by default. `value` and `max` are clamped and a
  labelled track is a real `progressbar`; `value-text` covers phrases such as
  "3 of 8 files".
- An unlabelled bar is decorative and `aria-hidden`, so an app that already
  writes the state in text does not cause a duplicate announcement.
- `indeterminate` drops `aria-valuenow` and animates a stripe. Under reduced
  motion the stripe becomes a still, half-opacity bar.
- `show-value`, `tone` and `size` cover the common upload and context-meter
  presentations without a second component.

Next: `popover`, then `trace` + `trace-item` and `code-block`.

## Update — popover primitive (2026-12-06)

The third supporting primitive landed:

- `anga-popover` is a non-modal surface in the top layer. It reuses the same
  popover and placement helpers as the menu and tooltip, so it is never clipped
  and flips at the viewport edge.
- The trigger is app markup. The element adds `aria-haspopup` and
  `aria-expanded`, light dismiss on outside pointerdown, Escape with focus
  restoration, and an opt-out for persistent panels.
- `focus-on-open` and ArrowDown move focus to the first focusable content item,
  or to the panel itself. There is no focus trap; that remains the dialog's job.
- `label` plus `panel-role` cover dialog, region and `none`, so a citation card,
  a named region and a list with its own semantics all fit the same primitive.
- Web, React and Vue conformance, SSR, and Playwright cover the top layer,
  positioning, light dismiss, focus and the no-role case.

Next: `trace` + `trace-item` and `code-block`.

## Update — code block (2026-12-06)

The read-side primitives are complete:

- `anga-code-block` owns the frame, filename and language header, the focusable
  code region and the copy action. It does not highlight; the `code` prop takes
  plain text and the default slot takes highlighted markup.
- Copy attempts the Clipboard API and emits `{ code, copied }`. When the write is
  rejected or unavailable, the event still carries the code for an app-side
  fallback.
- `wrap`, `copy-label` and `copied-label` cover the common variations without a
  second component.

Next: `trace` + `trace-item`, then `anga-trace` compositions on top of
`disclosure`, `progress` and `marker`.

## Update — trace composition (2026-12-06)

The trace landed as the first agentic composition:

- `anga-trace` is the labelled list; `anga-trace-item` is one step with a
  status, title, duration and optional detail.
- Collapsible items reuse `anga-disclosure`, so the toggle keeps the native
  summary keyboard and `aria-expanded`. The item stops the inner change event
  and re-emits one `change`, so consumers do not see the same toggle twice.
- Status is a decorative icon plus a visually hidden word. Running uses the
  shared spinner; pending, done and error have their own marks.
- `collapsible=false` renders a static row for a step with no detail, and the
  `title` slot covers custom titles.
- Web, React and Vue conformance, SSR and Playwright cover the list semantics,
  status words, the composed toggle and the static row.

Next: Reasoning, Tool, Plan, Sources and the remaining agentic patterns as
documented compositions of the primitives, not new elements.
