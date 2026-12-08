---
"@prastavna/anga": minor
---

Make `anga-calendar` production ready and move it onto the Intl API.

The calendar now takes all locale data from `Intl`: the week start and weekend
(`Intl.Locale` week info), the text direction, the month and weekday names and
the digits (`Intl.DateTimeFormat`, including `formatToParts`). The grid stays
Gregorian even when the locale defaults to another calendar (`fa-IR`, `ar-SA`),
so selections always match the civil dates in `value`.

Dates are civil. Every date is built from UTC parts and every formatter runs in
UTC, so a timezone or a DST boundary cannot shift a cell. New `time-zone` and
`today` props control which date counts as today; `today` makes stories, tests
and server rendering deterministic.

Other changes:

- `first-day-of-week` defaults to `-1`, which follows the locale.
- `locale` defaults to empty, which uses the document language, then the runtime
  language.
- `fixed-weeks` renders six rows. It defaults to off, so a month may use five
  rows.
- Keyboard: horizontal arrows follow the text direction, Shift with PageUp or
  PageDown moves one year, and the handled keys no longer bubble to the page.
- The title is a polite live region. A month button is disabled when `min` or
  `max` blocks the whole target month.
- `previous-label` and `next-label` name the month buttons. The month name in
  each label is localized.
- `show-outside-days` off now renders empty, non-focusable cells and changes the
  visible month when focus crosses the edge.

`anga-date-picker` follows the same locale, first-day and timezone props, and
formats its value through the same Gregorian, UTC-safe helper.
