---
"@prastavna/anga": minor
---

Add the first slice of the AI chat layer: `anga-message-scroller` and its row
primitive, `anga-message-item`.

The scroller is the conversation layer, not a message renderer. It owns the
viewport and the behaviour that streaming breaks: anchored turns with a peek of
the previous row, live-edge following that releases on wheel, touch, pointer,
scroll keys or text selection, prepend preservation with stable message ids,
`start | end | last-anchor` opening positions, jump-to-message, a pending-scroll
marker that avoids a restore flash, and `scroll-state` / `visibility-change`
events. The viewport is a labelled, focusable region and the transcript is a
`role="log"` live region.

Both elements follow the manifest pipeline: generated React and Vue adapters,
per-component subpath exports, SSR cases, web/React/Vue conformance and
Playwright coverage in Chromium, Firefox and WebKit. The playground gains a
`/chat.html` fixture with scripted streaming, history prepending and scroll
controls.

Message, bubble, prompt input, attachment and marker are the next slice.
