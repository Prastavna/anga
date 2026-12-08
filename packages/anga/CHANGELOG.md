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
- 1dd3c00: Add day, month and year views and optional time selection to `anga-calendar`,
  and move the remaining locale work onto Intl.
  
  Views: the title drills from day to month to year. `view` sets the visible view
  and emits `view-change`. `precision` sets the value format and the lowest view:
  `YYYY-MM-DD` for day, `YYYY-MM` for month and `YYYY` for year. `change` reports
  the value, a UTC date and, when `with-time` is on, the current time. Month and
  year cells use the same roving keyboard model as the day grid.
  
  Time: `with-time` adds a labelled time row with hour, minute, second and day
  period selects. `time` is a wall time (`HH:mm` or `HH:mm:ss`), `show-seconds`
  adds seconds, `minute-step` and `second-step` limit the options, and `hour-cycle`
  switches between 12 and 24 hours. Localized digits and AM/PM names come from
  Intl. A time change emits `time-change` and leaves the date value alone.
  
  Intl: the week start and weekend come from `Intl.Locale` week info, the
  direction from text info, and the month, weekday, year and time labels from
  `Intl.DateTimeFormat` and `Intl.NumberFormat`. The grid stays Gregorian, so
  `fa-IR` and `ar-SA` stay aligned with the civil dates in `value`.
  
  Production details:
  
  - Dates are civil. Every date is built from UTC parts and formatted in UTC, so a
    timezone or a DST boundary cannot shift a cell. `time-zone` decides today.
  - `today` makes the current-date marker deterministic for tests and SSR.
  - `min` and `max` accept `YYYY-MM-DD`, `YYYY-MM` or `YYYY`.
  - `first-day-of-week` defaults to `-1`, which follows the locale.
  - `locale` defaults to empty, which uses the document language, then the runtime
    language.
  - `fixed-weeks` renders six day-view rows. It defaults to off.
  - Arrow keys follow the text direction. Shift with PageUp or PageDown moves one
    year in the day view, and handled keys no longer bubble.
  - A blocked month or year disables its cell and its navigation button. `disabled`
    disables every control, including the time row.
  - `previous-label` and `next-label` are prefixes; the target period is localized.
  - The title is a polite live region. The time row is a labelled group.
  - `anga-date-picker` shares the locale, first-day and timezone contract.
- bba86f5: Add the composer slice: `anga-prompt-input` and `anga-attachment`.
  
  `anga-prompt-input` completes the conversation layer. It is a labelled
  `role="group"`, never a nested form, with a textarea that grows to `max-rows`,
  the `actions` and `send` slots, and a built-in send/stop control. Enter sends,
  Shift+Enter inserts a newline, IME composition never submits, and paste,
  drag/drop or the attach button add files filtered by `accept`. `submit` reports
  `{ text, files }` and the composer clears itself; `status="streaming"` turns the
  default control into Stop and fires `stop`.
  
  `anga-attachment` is the file chip used by the composer and by saved turns. It
  renders a thumbnail or file-type badge, the name and formatted size, an
  accessible progress bar while uploading, and remove/retry actions. It does not
  upload: the app owns status and transport.
  
  Both follow the manifest pipeline: generated React and Vue adapters,
  per-component subpath exports, SSR cases, web/React/Vue conformance and
  Playwright coverage for real keyboard, IME, paste/drop and the send/stop switch.
  The playground `/chat.html` fixture and the `/docs/#/chat` page use the composer
  end to end.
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
- 86f7c39: Add `anga-code-block`, the fourth supporting primitive.
  
  - A bordered code surface with an optional filename, language label and a
    focusable, scrollable code region. Syntax highlighting stays app-side.
  - `code` supplies plain text; when it is empty the default slot supplies the
    code, so an app can slot highlighted markup.
  - The copy button attempts the Clipboard API and emits `copy` with
    `{ code, copied }`. A failed write still reports the code so the app can
    provide a fallback.
  - `copy-label` and `copied-label` localize the button, and `wrap` switches long
    lines from horizontal scroll to wrapping.
  
  Includes generated adapters, subpath exports, SSR and conformance coverage, a
  Playwright suite for the header, copy event, slot source and wrap variant, and a
  `/docs/#/code-block` reference page with an axe gate.
- ef487fd: Replace the geometry presets with colour palettes and a light/dark theme.
  
  `soft` and `compact` are removed, and `funky` is no longer a design system. The
  Morning Edition geometry (square corners, control scale, type) is now fixed, and
  three colour palettes ship as plain token files:
  
  - `@prastavna/anga/palettes/neutral.css` — the default ink-on-paper palette.
  - `@prastavna/anga/palettes/vibrant.css` — indigo, emerald, amber, magenta and coral on clean paper.
  - `@prastavna/anga/palettes/funky.css` — riso pink, fluorescent ink and hard shadows.
  
  Choose one with `data-anga-palette="vibrant"` on `<html>` or a subtree. Light
  and dark stay on `data-anga-theme` (or `.dark`) and work with every palette.
  
  The `./themes/soft.css`, `./themes/compact.css` and `./themes/funky.css` export
  subpaths are removed; `./themes/shadcn.css` is unchanged. Tailwind's palette
  variants are now `anga-neutral`, `anga-vibrant` and `anga-funky`.
  
  The playground and docs gain a palette switcher and a system-aware sun/moon
  theme toggle in the header. Saved `ocean` and `violet` choices from earlier
  builds resolve to `vibrant`.
- 1556714: Add the data, feedback, form, date, overlay and content families.
  
  Data: `anga-table`, `anga-data-table`, `anga-pagination`, `anga-breadcrumb`.
  Feedback: `anga-toast` and `anga-toaster`, including the imperative `toast()`
  helper.
  App shell: `anga-sheet` and `anga-alert-dialog`.
  Forms: `anga-field`, `anga-slider`, `anga-toggle`, `anga-toggle-group`,
  `anga-input-otp`, `anga-input-group`.
  Dates and search: `anga-calendar`, `anga-date-picker`, `anga-command`.
  Overlays: `anga-drawer`, `anga-hover-card`, `anga-context-menu`, `anga-menubar`.
  Content: `anga-prose`, `anga-kbd`, `anga-item`, `anga-aspect-ratio`,
  `anga-direction`, `anga-chart`.
  
  Each component follows the manifest pipeline: generated React and Vue adapters,
  per-component subpath exports, SSR cases and conformance tests.
  
  `anga-field` copies the label to `aria-label` and the hint and error text to
  `aria-description`, because an IDREF cannot cross the shadow boundary. A slotted
  hint or error is light DOM, so it gets an id and a real `aria-describedby`
  reference.
- 4367bfd: Add month and year picking to `anga-date-picker` with `precision`.
  
  `precision=day` selects a date and keeps the `YYYY-MM-DD` value; `month`
  selects a month with a `YYYY-MM` value; `year` selects a year with a `YYYY`
  value. The calendar opens at the matching view, and the day and month views
  still drill up with the title.
  
  The displayed value and the placeholder follow the precision: a date uses the
  medium date style, a month uses the short month and year, and a year uses the
  year number. An empty `placeholder` uses `Pick a date`, `Pick a month` or
  `Pick a year`.
  
  `min` and `max` accept `YYYY-MM-DD`, `YYYY-MM` or `YYYY`. A longer value is
  trimmed for display, so a day value still shows a month or year when the
  precision is lower.
  
  The month view now labels its buttons with the short month and the year, so the
  visible text is part of the accessible name.
- c20faae: Add `anga-date-range-picker`, a form-associated range field with one or two
  month panels and day, month or year ranges.
  
  Value: `value` is `start/end` in the precision format (`YYYY-MM-DD/YYYY-MM-DD`,
  `YYYY-MM/YYYY-MM` or `YYYY/YYYY`). A reversed selection is sorted. `change`
  reports `{ value, start, end }`. The element submits `value` through
  ElementInternals and reports a missing complete range when `required`.
  
  Selection: the first activation sets the start and keeps the panel open. Hover
  or keyboard focus previews the end. The second activation completes the range,
  closes the panel and returns focus to the trigger. Escape closes the panel and
  discards an incomplete range. Selecting the same value twice creates a
  one-value range.
  
  Layout: `months=1` shows one month; `months=2` shows two consecutive months
  with synchronised navigation. Either panel can move the pair, and the second
  panel stays one month ahead. Month and year precision use one panel.
  
  Precision: `precision=day` selects dates, `precision=month` selects months and
  `precision=year` selects years. The calendar opens at the matching view. The
  day and month views still drill up with the title.
  
  The calendar gains `range-start`, `range-end`, `range-hover` and `drill`.
  The range layer marks every cell in the range with `aria-selected`, paints the
  endpoints with the accent colour and shows a preview with a dashed outline.
  `drill=false` keeps the title as text when a parent owns the view.
  
  The range picker forwards `min`, `max`, `disabled-dates`, `locale`,
  `first-day-of-week`, `time-zone`, `today`, `show-outside-days` and `fixed-weeks`
  to its calendars. `fixed-weeks` defaults to true so the dual panel does not jump
  in height.
- 90cfbf8: Add `anga-disclosure`, the first supporting primitive for the agentic patterns.
  
  The element is a native `<details>` with a native `<summary>` trigger, so the
  expanded state, Enter/Space activation, focus order and hidden content are the
  platform's. On top of that it adds:
  
  - controlled `open`, with `change` emitted only for reader toggles so a
    framework-controlled value does not echo itself back;
  - `summary` plus a `summary` slot for custom trigger markup;
  - a `disabled` guard that leaves the tab order, sets `aria-disabled` and blocks
    pointer and keyboard activation;
  - `plain` and `bordered` variants, with the chevron and content wired to house
    tokens.
  
  The usual pipeline follows: generated React and Vue adapters, `web|react|vue`
  subpath exports, SSR coverage, web/React/Vue conformance, a Playwright suite for
  the native toggle and the disabled guard, and a `/docs/#/disclosure` reference
  page with an axe gate.
  
  Reasoning, trace and other collapsible compositions can now build on it.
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
- 3fe7658: Add the foundation display primitives: `anga-card`, `anga-badge`, `anga-avatar`,
  `anga-skeleton`, `anga-separator`, `anga-label`, `anga-empty` and `anga-alert`.
  
  These are the pieces every screen needs before it can look like a product: a
  surface, a status label, user identity, loading placeholders, a rule, a field
  label, an empty state and an inline message. All eight follow the manifest
  pipeline, so React and Vue adapters, subpath exports, reference tables and the
  SSR gate are generated from the same contract.
  
  Slot presence is read from the light DOM in `willUpdate`, so the first render is
  correct on the client and during server rendering, where `slotchange` never
  fires.
- 1556714: Promote `anga-menu` to stable and add the stateful menu pieces it was missing:
  `anga-menu-label`, `anga-menu-group`, checkbox and radio items, shortcuts and
  descriptions.
  
  A `type="checkbox"` item toggles itself and emits `change` before the menu emits
  `select`; a `type="radio"` item clears its siblings with the same `name`. The
  menu now finds items through a group, not only as direct children, so grouping
  does not break roving focus.
- 0bba7a6: Add the navigation, disclosure and layout components: `anga-navigation-menu`,
  `anga-navigation-menu-item`, `anga-accordion`, `anga-accordion-item`,
  `anga-collapsible`, `anga-scroll-area`, `anga-resizable` and `anga-carousel`.
  
  `anga-navigation-menu` coordinates one open item and moves focus between
  triggers. `anga-accordion` supports single and multiple modes with a collapsible
  option; `anga-collapsible` is the lighter primitive with an author-owned
  trigger. The layout set covers a focusable native scroll region, a two-pane
  split with a keyboard-operable separator, and a scroll-snap carousel with a
  polite slide status.
  
  Each component ships with React and Vue adapters, subpath exports, an SSR case
  and conformance tests.
- 5678423: Add `anga-popover`, the third supporting primitive.
  
  A non-modal anchored surface in the top layer, built on the same popover and
  positioning helpers as the menu and tooltip:
  
  - `open` is a property, with `change` emitted only for reader toggles.
  - `placement` and `offset` control the anchored position; the panel flips at the
    viewport edge and repositions on resize and scroll.
  - Light dismiss on outside pointerdown and Escape. Escape returns focus to the
    trigger; `dismissible=false` opts out.
  - `focus-on-open` moves focus to the first focusable content element or to the
    panel; ArrowDown opens from the trigger and does the same.
  - `label` and `panel-role` cover dialog, region and the `none` case where the
    content already carries its own semantics.
  - The trigger receives `aria-haspopup` and `aria-expanded`.
  
  Includes generated adapters, subpath exports, SSR and conformance coverage, a
  Playwright suite for the top layer, positioning, light dismiss, focus and the
  no-role case, and a `/docs/#/popover` reference page with an axe gate.
  
  Citations, model pickers and context cards can now build on it.
- 9052429: Add `anga-progress`, the second supporting primitive.
  
  - `value` / `max` with clamping and a rounded visible percentage when
    `show-value` is set.
  - A labelled bar is a real `progressbar` with `aria-valuemin`, `aria-valuemax`,
    `aria-valuenow` and optional `value-text`. An unlabelled bar is decorative and
    `aria-hidden`, so it can sit beside its own text.
  - `indeterminate` removes the value and animates a stripe; reduced motion turns
    that into a still, half-opacity bar.
  - `tone` covers accent, success, warning and danger; `size` scales the track.
  - The usual pipeline: generated adapters, subpath exports, SSR, web/React/Vue
    conformance, a Playwright suite for the value/animation/decorative paths and a
    `/docs/#/progress` reference page with an axe gate.
  
  The context meter and attachment uploads can now share the same value and
  accessibility contract.
- 76b6771: Add `anga-sidebar`, the last app-shell primitive.
  
  It is an `<aside>` landmark with a built-in toggle that collapses to an icon
  rail, an off-canvas toggle rail, or not at all. The header, navigation and footer
  are slots. The app owns the responsive breakpoint and can listen for `toggle`;
  the component never opens itself.
  
  The sidebar ships with React and Vue adapters, a subpath export, an SSR case, a
  reference page and conformance tests.
- fd98f9c: Add the trace composition: `anga-trace` and `anga-trace-item`.
  
  - `anga-trace` is a labelled `role=list` with a configurable gap.
  - `anga-trace-item` is a `role=listitem` with a status (pending, running, done,
    error), title, optional duration and an optional detail.
  - Collapsible items reuse `anga-disclosure`, so the native summary keyboard and
    expanded state stay in one primitive. `collapsible=false` renders a static
    row for steps without detail.
  - Status icons are decorative; a visually hidden word carries the state.
    Running uses the shared spinner.
  - Custom titles use the `title` slot.
  
  Includes generated adapters, subpath exports, SSR and conformance coverage, a
  Playwright suite for list semantics, status words, the composed toggle and the
  static row, and a `/docs/#/trace` reference page with an axe gate.
  
  Reasoning, tool and plan patterns can now be documented compositions on top of
  the trace.

### Patch Changes

- dad7dae: Hide inactive tab panels in server-rendered markup. `renderToString` now adds
  `hidden` to the panels a hydrated `<anga-tabs>` would hide, so declarative shadow
  DOM no longer paints every panel until hydration.

## 0.1.0

### Minor Changes

- 93e36fb: First public release: accessible, framework-agnostic web components with
  generated React and Vue adapters, SSR support, and themeable styles.
