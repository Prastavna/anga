import { html } from "lit";
import type { SsrCase } from "./types.ts";

/** SSR case for anga-data-table with every opt-in part enabled. */
export const dataTableCase: SsrCase = {
  tag: "anga-data-table",
  template: html`<anga-data-table
    caption="Members"
    row-key="id"
    page-size="5"
    searchable
    column-toggle
    resizable-columns
    sticky-first-column
    virtual
    row-height="40"
    loading
    error="Unable to load"
    .columns=${[
      { key: "name", label: "Member", sortable: true },
      { key: "role", label: "Role", sortable: true },
    ]}
    .rows=${[
      { id: "ada", name: "Ada Lovelace", role: "Engineer" },
      { id: "grace", name: "Grace Hopper", role: "Admiral" },
    ]}
  ></anga-data-table>`,
  contains: [
    'part="loading"',
    'part="error"',
    'part="retry"',
    'part="column-toggle"',
    'part="column-menu"',
    'part="resizer"',
    'part="spacer"',
    "header-cell sticky",
    "Unable to load",
    "Retry",
  ],
};
