# Localization

ANGA separates data formatting from interface strings.

- Dates, times and numbers use `Intl` in the calendar, date pickers, number input and charts.
- Interface strings that are not per-component props come from a small message catalog.
- A per-instance prop or attribute always wins over the catalog.

## Configure the catalog

```ts
import { configureMessages } from "@prastavna/anga/messages";

configureMessages({
  close: "Fermer",
  clearSelection: "Effacer la sélection",
  previousPage: "Page précédente",
  nextPage: "Page suivante",
  selectRow: "Sélectionner la ligne {index}",
  pageOf: "Page {page} sur {pages}",
});
```

`configureMessages` merges the values into the current catalog. Call it before
the first render, or after a locale switch followed by a re-render.

`resetMessages()` restores the English defaults.

## Message shapes

A message is a template string. `{name}` placeholders are filled by the caller:

```ts
message("selectRow", { index: 3 }); // "Select row 3"
```

An unknown placeholder stays visible, so a broken translation is easy to spot.

## Current coverage

The catalog covers the shared controls:

- close, dismiss, confirm and cancel labels
- clear labels for time, date, date range, colour and selection
- data table, table and pagination labels
- carousel slide controls
- number input stepper labels
- combobox option fallback
- sidebar, split button and file upload labels
- toast region, message scroller and attachment labels
- trace status words
- code block copy labels
- calendar navigation and time labels

Chart legends and data-table column headings are product data and stay in the
app. Per-component props remain the first override:

```html
<anga-calendar previous-label="Vorherige" next-label="Nächste"></anga-calendar>
```

## Right-to-left

Set `dir` on the document or a subtree. Components use logical properties, and
the calendar and data table already follow the document direction. Directional
icons expose `mirror` on `anga-icon`.
