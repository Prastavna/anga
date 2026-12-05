---
"@prastavna/anga": minor
---

Add the transcript layer around the message scroller: `anga-message`,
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
