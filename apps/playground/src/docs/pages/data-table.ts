import type { DocsPage } from "../content.ts";

/** Page for anga-data-table. Replace the data-table entry in content.ts with this export. */
export const dataTablePage: DocsPage = {
  slug: "data-table",
  title: "DataTable",
  lede: "A table that can search, sort, page and select its rows.",
  intro: [
    "`anga-data-table` adds a search field, internal sorting, paging and selection to the table model.",
    "The element filters, sorts and slices the data itself. Pass `columns` and `rows` as properties.",
    "Set `server-side` when the server owns the data. The element then renders `rows` as the current page and emits `query` for search, sort and page changes.",
    "Opt-in features add a loading overlay, an error row with retry, column visibility, column resizing, a sticky first column and a virtual scroll window.",
  ],
  manifests: ["anga-data-table"],
  demo: `<div class="docs-demo__grid">
  <anga-data-table
    id="demo-data-table"
    caption="Members"
    row-key="id"
    page-size="4"
    searchable
    search-placeholder="Filter members"
    selectable
    column-toggle
    resizable-columns
    sticky-first-column
  ></anga-data-table>
  <output id="demo-data-table-status" class="docs-demo__status" aria-live="polite"></output>
</div>`,
  setup: (root) => {
    const table = root.querySelector<
      HTMLElement & {
        columns: unknown[];
        rows: unknown[];
        hiddenColumns: string[];
        loading: boolean;
        error: string;
      }
    >("#demo-data-table");
    if (!table) return;

    const output = root.querySelector<HTMLOutputElement>("#demo-data-table-status");
    const report = (message: string): void => {
      if (output) output.textContent = message;
    };

    table.columns = [
      { key: "name", label: "Member", sortable: true },
      { key: "role", label: "Role", sortable: true },
      { key: "joined", label: "Joined", align: "end", sortable: true },
    ];
    table.rows = [
      { id: "ada", name: "Ada Lovelace", role: "Engineer", joined: 2021 },
      { id: "grace", name: "Grace Hopper", role: "Admiral", joined: 2019 },
      { id: "alan", name: "Alan Turing", role: "Researcher", joined: 2023 },
      { id: "katherine", name: "Katherine Johnson", role: "Analyst", joined: 2020 },
      { id: "margaret", name: "Margaret Hamilton", role: "Lead", joined: 2018 },
      { id: "barbara", name: "Barbara Liskov", role: "Professor", joined: 2022 },
    ];

    table.addEventListener("page", (event) => {
      const { page, pageCount } = (event as CustomEvent<{ page: number; pageCount: number }>)
        .detail;
      report(`Page ${page} of ${pageCount}.`);
    });
    table.addEventListener("select", (event) => {
      const { selected } = (event as CustomEvent<{ selected: string[] }>).detail;
      report(`${selected.length} selected.`);
    });
    table.addEventListener("columns-change", (event) => {
      const { hiddenColumns } = (event as CustomEvent<{ hiddenColumns: string[] }>).detail;
      report(hiddenColumns.length ? `Hidden: ${hiddenColumns.join(", ")}.` : "All columns shown.");
    });
    table.addEventListener("column-resize", (event) => {
      const { key, width } = (event as CustomEvent<{ key: string; width: number }>).detail;
      report(`${key} is ${width}px wide.`);
    });
  },
  examples: [
    {
      framework: "Vanilla",
      language: "html",
      code: `<anga-data-table
  id="members"
  caption="Members"
  row-key="id"
  page-size="5"
  searchable
  server-side
  row-count="120"
  column-toggle
  resizable-columns
  sticky-first-column
></anga-data-table>

<script type="module">
  const table = document.querySelector("#members");
  table.columns = [
    { key: "name", label: "Member", sortable: true },
    { key: "role", label: "Role", sortable: true },
  ];

  async function fetchPage(query) {
    const params = new URLSearchParams({
      search: query.search,
      sort: query.sortKey,
      direction: query.sortDirection,
      page: String(query.page),
      size: String(query.pageSize),
    });
    const response = await fetch("/api/members?" + params);
    const result = await response.json();
    table.rows = result.rows;
    table.rowCount = result.total;
  }

  table.addEventListener("query", (event) => fetchPage(event.detail));
  table.addEventListener("column-resize", (event) => console.log(event.detail));
</script>`,
    },
    {
      framework: "React",
      language: "tsx",
      code: `import { useState } from "react";
import { DataTable } from "@prastavna/anga/react/data-table";
import type { TableColumn, TableRow } from "@prastavna/anga/web/table";

const columns: TableColumn[] = [
  { key: "name", label: "Member", sortable: true },
  { key: "role", label: "Role", sortable: true },
];

export function Members({ rows }: { rows: TableRow[] }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  return (
    <DataTable
      caption="Members"
      columns={columns}
      rows={rows}
      rowKey="id"
      pageSize={5}
      searchable
      columnToggle
      resizableColumns
      stickyFirstColumn
      loading={loading}
      error={error}
      onRetry={() => setError("")}
      onColumnsChange={(event) => console.log(event.detail.hiddenColumns)}
      onColumnResize={(event) => console.log(event.detail.width)}
    />
  );
}`,
    },
    {
      framework: "Vue",
      language: "vue",
      code: `<script setup lang="ts">
import { ref } from "vue";
import { DataTable } from "@prastavna/anga/vue/data-table";

const columns = [
  { key: "name", label: "Member", sortable: true },
  { key: "role", label: "Role", sortable: true },
];
const rows = ref([]);
const page = ref(1);

function onQuery(event) {
  page.value = event.detail.page;
}
</script>

<template>
  <DataTable
    caption="Members"
    :columns="columns"
    :rows="rows"
    row-key="id"
    :page-size="5"
    :page="page"
    searchable
    virtual
    :row-height="40"
    @query="onQuery"
  />
</template>`,
    },
  ],
  notes: [
    {
      title: "Filter, sort, slice",
      body: "By default the element filters by the search text, sorts the result and slices one page. `page` is clamped when the result set shrinks.",
    },
    {
      title: "Server-side data",
      body: "With `server-side`, the element never filters, sorts or slices. It renders `rows` as the current page, uses `row-count` for the page count and emits `query` with the search, sort and page state.",
    },
    {
      title: "Selection scope",
      body: "Selection covers every row that matches the current search, not only the visible page. The `select` event carries the keys.",
    },
    {
      title: "Columns",
      body: "`column-toggle` shows a Columns menu. `hidden-columns` controls which keys are hidden and `columns-change` reports the new list. `resizable-columns` adds a drag handle per header and `column-resize` reports each width.",
    },
    {
      title: "Large lists",
      body: "`virtual` renders only the rows in the scroll window. `row-height` sets the row height and spacer rows keep the scroll range correct. Selection and row-click still work.",
    },
    {
      title: "Loading and errors",
      body: "`loading` shows an overlay, sets `aria-busy` and disables search, sorting and paging. `error` replaces the data rows with a message and a retry button that emits `retry`.",
    },
  ],
};
