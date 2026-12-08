---
"@prastavna/anga": minor
---

Add day, month and year views and optional time selection to `anga-calendar`,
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
