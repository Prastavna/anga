---
"@prastavna/anga": minor
---

Add data-table grouping and aggregation.

- `groupBy` orders rows by a column and inserts a group header row with the
  group name and row count. Column sorting still applies inside each group.
- `aggregations` (`sum`, `avg`, `min`, `max`, `count`) renders a summary row
  at the end of each group. Numeric cells are aggregated; `count` counts rows
  and the aggregate is labelled for assistive technology.
- Group and summary rows follow page boundaries, so a group that continues on
  the next page keeps its full totals and finishes its summary later.
- Fixed-height virtual scrolling turns off while grouping is active.
