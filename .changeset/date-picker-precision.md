---
"@prastavna/anga": minor
---

Add month and year picking to `anga-date-picker` with `precision`.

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
