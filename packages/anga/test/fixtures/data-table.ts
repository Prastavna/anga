/**
 * Manifest fixture for anga-data-table.
 *
 * Turns on every opt-in feature so the manifest part test can find the
 * conditional loading, error, resizer, spacer and sticky parts.
 */
export const dataTableFixture: Record<string, unknown> = {
  columns: [
    { key: "name", label: "Name", sortable: true },
    { key: "city", label: "City" },
  ],
  rows: [
    { id: "1", name: "Ann", city: "Pune" },
    { id: "2", name: "Mia", city: "Delhi" },
  ],
  loading: true,
  error: "Unable to load",
  columnToggle: true,
  filterable: true,
  resizableColumns: true,
  virtual: true,
  stickyFirstColumn: true,
  rowHeight: 40,
};
