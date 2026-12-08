---
"@prastavna/anga": minor
---

Add `anga-date-range-picker`, a form-associated range field with one or two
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
