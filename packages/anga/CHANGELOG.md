# @prastavna/anga

## 0.2.0

### Minor Changes

- bdea8d9: Add four form primitives: `anga-textarea`, `anga-select`, `anga-checkbox` and
  `anga-radio-group`. All participate in native forms through `ElementInternals`
  and ship with generated React and Vue adapters, reference pages and conformance
  specs.
  
  `anga-select` and `anga-radio-group` take their options as data because native
  selects read only options in their own tree and radios only group within one
  tree. The radio group therefore keeps native arrow-key selection.
- 0014e73: Add the first slice of the AI chat layer: `anga-message-scroller` and its row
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
- b52758a: Add the transcript layer around the message scroller: `anga-message`,
  `anga-bubble`, `anga-marker` and `anga-spinner`.
  
  - `anga-message` lays out a turn with an avatar, sender header, surface and
    footer. Props cover the common case (`align`, `name`, `time`, `status`,
    `avatar-src`, `avatar-alt`); named slots replace the avatar, header or footer
    when the app needs custom markup. The Vue adapter forwards named slots.
  - `anga-bubble` provides `solid`, `muted` and `outline` surfaces with optional
    actions and reactions slots. It stays presentational; the app owns text,
    links and markdown.
  - `anga-marker` covers notes, status lines, date breaks and separators. `live`
    opts a status marker into `role="status"`; static notes stay quiet.
  - `anga-spinner` is decorative and `aria-hidden` by default so it can sit inside
    a control that already sets `aria-busy`. Pass `label` for a standalone
    `role="status"`.
  - Add the `--anga-chat-*` token group, a `.anga-shimmer` utility and shadcn
    bridge mappings for the new surfaces.
  - Add a Chat reference page, browser coverage and a `/chat.html` fixture built
    from the new primitives.
  
  The composer (`prompt-input` and `attachment`) is the next slice.
- 0014e73: Finish the form story with a button, a checkbox group and form-level validation.
  
  - `anga-button` is a native button with `primary`, `secondary`, `outline` and
    `danger` variants, three sizes, a `loading` state, and real `submit`/`reset`
    behaviour through the form owner. It forwards `aria-label`, `aria-pressed`,
    `aria-expanded` and `aria-haspopup` to the native button.
  - `anga-checkbox-group` is the sibling of `anga-radio-group`: data options, one
    group label/hint/error, array-valued `v-model`, `required` meaning at least one
    checked option, and repeated FormData entries under one name.
  - `anga-error-summary` and `validateForm(form)` add the form-level layer. The
    helper returns labelled errors in document order; the summary renders an alert,
    can take focus after a failed submit, and focuses the matching control when an
    entry is activated.
  - Manifests can mark native DOM events. `anga-button` uses this for `click`, so
    the React adapter attaches `onClick` while Vue keeps its native binding.

### Patch Changes

- dad7dae: Hide inactive tab panels in server-rendered markup. `renderToString` now adds
  `hidden` to the panels a hydrated `<anga-tabs>` would hide, so declarative shadow
  DOM no longer paints every panel until hydration.

## 0.1.0

### Minor Changes

- 93e36fb: First public release: accessible, framework-agnostic web components with
  generated React and Vue adapters, SSR support, and themeable styles.
