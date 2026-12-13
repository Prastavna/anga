import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/data-table/element.ts";
import type { AngaDataTable } from "../../src/web/data-table/element.ts";
import { cleanup, expect, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

const columns = [
  { key: "name", label: "Name", sortable: true },
  { key: "city", label: "City" },
];

const people = [
  { id: "1", name: "Ann", city: "Pune" },
  { id: "2", name: "Mia", city: "Delhi" },
  { id: "3", name: "Zoe", city: "Goa" },
];

const many = Array.from({ length: 50 }, (_, index) => ({
  id: String(index + 1),
  name: `Person ${index + 1}`,
  city: index % 2 === 0 ? "Pune" : "Delhi",
}));

type Fixture = {
  element: AngaDataTable;
  shadow: ShadowRoot;
};

async function fixture(props: Partial<AngaDataTable> = {}): Promise<Fixture> {
  const host = await mount("<anga-data-table></anga-data-table>");
  const element = host.querySelector("anga-data-table") as AngaDataTable;
  Object.assign(element, props);
  await settle();
  return { element, shadow: shadowOf(element) };
}

function dataRows(shadow: ShadowRoot): HTMLTableRowElement[] {
  return Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr.row")).filter(
    (row) => !row.classList.contains("empty-row"),
  );
}

function groupHeaders(shadow: ShadowRoot): HTMLTableRowElement[] {
  return Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr.group-row"));
}

function firstColumn(shadow: ShadowRoot): string[] {
  return dataRows(shadow).map((row) => {
    const cell = Array.from(row.querySelectorAll<HTMLTableCellElement>('td[part~="cell"]')).find(
      (node) => !node.closest("[hidden]") && !node.hasAttribute("hidden"),
    );
    return cell?.textContent?.trim() ?? "";
  });
}

function statusText(shadow: ShadowRoot): string {
  return (shadow.querySelector(".status")?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function headerFor(shadow: ShadowRoot, label: string): HTMLTableCellElement | undefined {
  return Array.from(shadow.querySelectorAll<HTMLTableCellElement>("th")).find((th) =>
    th.textContent?.includes(label),
  );
}

describe("anga-data-table advanced", () => {
  it("renders the opt-in parts when every feature is on", async () => {
    const { shadow } = await fixture({
      columns,
      rows: people,
      loading: true,
      error: "Unable to load",
      columnToggle: true,
      resizableColumns: true,
      virtual: true,
      stickyFirstColumn: true,
      rowHeight: 40,
    });

    for (const name of [
      "loading",
      "error",
      "retry",
      "column-toggle",
      "column-menu",
      "resizer",
      "spacer",
      "sticky",
    ]) {
      expect(shadow.querySelector(`[part~="${name}"]`), name).toBeTruthy();
    }

    expect(shadow.querySelector<HTMLElement>('[part~="loading"]')?.hasAttribute("hidden")).toBe(
      false,
    );
    expect(shadow.querySelector<HTMLElement>('[part~="error"]')?.hasAttribute("hidden")).toBe(
      false,
    );
  });

  it("shows a loading overlay, sets aria-busy and disables search, sort and paging", async () => {
    const { shadow } = await fixture({
      columns,
      rows: many,
      loading: true,
      searchable: true,
      pageSize: 5,
      page: 2,
    });

    const loading = shadow.querySelector<HTMLElement>('[part~="loading"]')!;
    expect(loading.hasAttribute("hidden")).toBe(false);
    expect(loading.textContent?.trim()).toBe("Loading…");

    const table = shadow.querySelector("table")!;
    expect(table.getAttribute("aria-busy")).toBe("true");

    expect(shadow.querySelector<HTMLInputElement>('[part~="search"]')!.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part~="sort"]')!.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[aria-label="Previous page"]')!.disabled).toBe(
      true,
    );
    expect(shadow.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.disabled).toBe(
      true,
    );

    expect(firstColumn(shadow)).toHaveLength(5);
  });

  it("shows the error message, hides data rows and emits retry", async () => {
    const { element, shadow } = await fixture({
      columns,
      rows: people,
      error: "Unable to load",
    });

    const error = shadow.querySelector<HTMLElement>('[part~="error"]')!;
    expect(error.hasAttribute("hidden")).toBe(false);
    expect(error.textContent).toContain("Unable to load");
    expect(dataRows(shadow)).toHaveLength(0);

    let retries = 0;
    element.addEventListener("retry", () => {
      retries += 1;
    });
    shadow.querySelector<HTMLButtonElement>('[part~="retry"]')!.click();
    await settle();
    expect(retries).toBe(1);
  });

  it("renders server-side rows unchanged, uses rowCount and emits query", async () => {
    const page = [
      { id: "3", name: "Zoe", city: "Goa" },
      { id: "1", name: "Ann", city: "Pune" },
    ];
    const { element, shadow } = await fixture({
      columns,
      rows: page,
      serverSide: true,
      rowCount: 10,
      pageSize: 2,
      searchable: true,
    });

    const queries: Array<{
      search: string;
      sortKey: string;
      sortDirection: string;
      page: number;
      pageSize: number;
    }> = [];
    element.addEventListener("query", (event) => {
      queries.push(
        (
          event as CustomEvent<{
            search: string;
            sortKey: string;
            sortDirection: string;
            page: number;
            pageSize: number;
          }>
        ).detail,
      );
    });

    expect(statusText(shadow)).toBe("Page 1 of 5");
    expect(firstColumn(shadow)).toEqual(["Zoe", "Ann"]);

    headerFor(shadow, "Name")!.querySelector<HTMLButtonElement>("button")!.click();
    await settle();
    expect(element.sortDirection).toBe("asc");
    expect(queries.at(-1)).toEqual({
      search: "",
      filters: {},
      sortKey: "name",
      sortDirection: "asc",
      page: 1,
      pageSize: 2,
    });
    expect(firstColumn(shadow)).toEqual(["Zoe", "Ann"]);

    shadow.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.click();
    await settle();
    expect(element.page).toBe(2);
    expect(queries.at(-1)).toEqual({
      search: "",
      filters: {},
      sortKey: "name",
      sortDirection: "asc",
      page: 2,
      pageSize: 2,
    });

    const search = shadow.querySelector<HTMLInputElement>('[part~="search"]')!;
    search.value = "ann";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(element.page).toBe(1);
    expect(queries.at(-1)).toEqual({
      search: "ann",
      filters: {},
      sortKey: "name",
      sortDirection: "asc",
      page: 1,
      pageSize: 2,
    });
  });

  it("does not slice server-side rows and falls back to rows.length for the page count", async () => {
    const { shadow } = await fixture({
      columns,
      rows: people,
      serverSide: true,
      pageSize: 2,
    });

    expect(dataRows(shadow)).toHaveLength(3);
    expect(statusText(shadow)).toBe("Page 1 of 2");
  });

  it("hides columns through the column menu and emits columns-change", async () => {
    const { element, shadow } = await fixture({
      columns,
      rows: people,
      columnToggle: true,
    });

    const changes: string[][] = [];
    element.addEventListener("columns-change", (event) => {
      changes.push((event as CustomEvent<{ hiddenColumns: string[] }>).detail.hiddenColumns);
    });

    const boxes = Array.from(
      shadow.querySelectorAll<HTMLInputElement>('[part~="column-menu"] input[type="checkbox"]'),
    );
    expect(boxes).toHaveLength(2);
    expect(boxes.map((box) => box.checked)).toEqual([true, true]);

    boxes[1].checked = false;
    boxes[1].dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(element.hiddenColumns).toEqual(["city"]);
    expect(changes.at(-1)).toEqual(["city"]);
    expect(headerFor(shadow, "City")).toBeUndefined();
    expect(firstColumn(shadow)).toEqual(["Ann", "Mia", "Zoe"]);
    expect(shadow.textContent).not.toContain("Delhi");
  });

  it("resizes a column from the keyboard and exposes aria values", async () => {
    const { element, shadow } = await fixture({
      columns,
      rows: people,
      resizableColumns: true,
      columnWidths: { name: 120 },
    });

    const widths: Array<{ key: string; width: number }> = [];
    element.addEventListener("column-resize", (event) => {
      widths.push((event as CustomEvent<{ key: string; width: number }>).detail);
    });

    const handle = headerFor(shadow, "Name")!.querySelector<HTMLElement>('[part~="resizer"]')!;
    expect(handle.getAttribute("tabindex")).toBe("0");
    expect(handle.getAttribute("role")).toBe("separator");
    expect(handle.getAttribute("aria-valuenow")).toBe("120");
    expect(handle.getAttribute("aria-valuemin")).toBe("64");

    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await settle();
    expect(widths.at(-1)).toEqual({ key: "name", width: 136 });
    expect(handle.getAttribute("aria-valuenow")).toBe("136");

    handle.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }),
    );
    await settle();
    expect(widths.at(-1)).toEqual({ key: "name", width: 72 });

    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await settle();
    // The width never drops below the minimum.
    expect(widths.at(-1)).toEqual({ key: "name", width: 64 });
  });

  it("resizes a column with pointer events and emits column-resize", async () => {
    const { element, shadow } = await fixture({
      columns,
      rows: people,
      resizableColumns: true,
      columnWidths: { name: 120 },
    });

    const widths: Array<{ key: string; width: number }> = [];
    element.addEventListener("column-resize", (event) => {
      widths.push((event as CustomEvent<{ key: string; width: number }>).detail);
    });

    const handle = headerFor(shadow, "Name")!.querySelector<HTMLElement>('[part~="resizer"]')!;
    expect(handle).toBeTruthy();

    handle.dispatchEvent(
      new MouseEvent("pointerdown", { clientX: 100, bubbles: true, cancelable: true }),
    );
    window.dispatchEvent(new MouseEvent("pointermove", { clientX: 180 }));
    window.dispatchEvent(new MouseEvent("pointerup"));
    await settle();

    expect(widths.at(-1)).toEqual({ key: "name", width: 200 });
    expect(headerFor(shadow, "Name")!.getAttribute("style")).toContain("inline-size: 200px");

    handle.dispatchEvent(
      new MouseEvent("pointerdown", { clientX: 200, bubbles: true, cancelable: true }),
    );
    window.dispatchEvent(new MouseEvent("pointermove", { clientX: -1000 }));
    window.dispatchEvent(new MouseEvent("pointerup"));
    await settle();

    expect(widths.at(-1)).toEqual({ key: "name", width: 64 });
  });

  it("marks the first header and body cell as sticky", async () => {
    const { shadow } = await fixture({
      columns,
      rows: people,
      stickyFirstColumn: true,
    });

    const firstHeader = Array.from(
      shadow.querySelectorAll<HTMLTableCellElement>('thead th[scope="col"]'),
    ).find((th) => !th.hasAttribute("hidden"))!;
    expect(firstHeader.getAttribute("part")).toContain("sticky");
    const firstCell = Array.from(
      dataRows(shadow)[0].querySelectorAll<HTMLTableCellElement>("td"),
    ).find((cell) => !cell.hasAttribute("hidden"))!;
    expect(firstCell.getAttribute("part")).toContain("sticky");
  });

  it("renders a virtual window with spacers and keeps row-click working", async () => {
    const { element, shadow } = await fixture({
      columns,
      rows: many,
      virtual: true,
      rowHeight: 40,
      pageSize: 50,
    });

    expect(dataRows(shadow).length).toBeLessThan(50);
    expect(shadow.querySelectorAll('[part~="spacer"]')).toHaveLength(2);
    expect(firstColumn(shadow)[0]).toBe("Person 1");

    const content = shadow.querySelector<HTMLElement>(".content")!;
    content.scrollTop = 400;
    content.dispatchEvent(new Event("scroll"));
    await settle();

    expect(firstColumn(shadow)[0]).toBe("Person 8");
    const spacers = Array.from(shadow.querySelectorAll<HTMLElement>('[part~="spacer"] td'));
    expect(spacers[0].getAttribute("style")).toContain("block-size: 280px");
    expect(spacers[1].getAttribute("style")).toContain("block-size: 1160px");

    const clicks: Array<{ key: string; row: unknown; index: number }> = [];
    element.addEventListener("row-click", (event) => {
      clicks.push((event as CustomEvent<{ key: string; row: unknown; index: number }>).detail);
    });

    const first = dataRows(shadow)[0];
    const cell = first.querySelector<HTMLElement>("td")!;
    cell.click();
    await settle();
    expect(clicks.at(-1)).toEqual({ key: "8", row: many[7], index: 7 });
  });

  it("groups rows, orders the groups and renders aggregates", async () => {
    const sales = [
      { id: "1", region: "West", amount: 10 },
      { id: "2", region: "East", amount: 20 },
      { id: "3", region: "West", amount: 30 },
      { id: "4", region: "East", amount: 40 },
      { id: "5", region: "West", amount: 50 },
    ];
    const { element, shadow } = await fixture({
      columns: [
        { key: "region", label: "Region" },
        { key: "amount", label: "Amount", align: "end" },
      ],
      rows: sales,
      groupBy: "region",
      aggregations: { amount: "sum" },
      pageSize: 2,
    });

    const labelText = (row: HTMLTableRowElement): string =>
      (row.textContent ?? "").replace(/\s+/g, " ").trim();
    expect(groupHeaders(shadow).map(labelText)).toEqual(["East 2 rows"]);
    const summaries = shadow.querySelectorAll<HTMLTableRowElement>("tr.group-summary");
    expect(summaries).toHaveLength(1);
    // East = 20 + 40. The summary labels the operation for assistive technology.
    expect(summaries[0]!.textContent).toContain("Subtotal");
    expect(summaries[0]!.textContent).toContain("Sum Amount:");
    expect(summaries[0]!.textContent).toContain("60");

    element.page = 3;
    await settle();
    expect(groupHeaders(shadow).map(labelText)).toEqual(["West 3 rows"]);
    expect(shadow.querySelector("tr.group-summary")!.textContent).toContain("90");
  });

  it("sorts within a group and aggregates count", async () => {
    const sales = [
      { id: "1", region: "West", amount: 10 },
      { id: "2", region: "East", amount: 20 },
      { id: "3", region: "West", amount: 30 },
      { id: "4", region: "East", amount: 40 },
    ];
    const { element, shadow } = await fixture({
      columns: [
        { key: "region", label: "Region" },
        { key: "amount", label: "Amount", sortable: true },
        { key: "id", label: "Id" },
      ],
      rows: sales,
      groupBy: "region",
      aggregations: { id: "count", amount: "max" },
      sortKey: "amount",
      sortDirection: "desc",
      pageSize: 10,
    });

    const visibleCells = (row: HTMLTableRowElement): HTMLTableCellElement[] =>
      Array.from(row.querySelectorAll<HTMLTableCellElement>("td")).filter(
        (cell) => !cell.hasAttribute("hidden"),
      );
    const regions = Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr.row"))
      .filter((row) => !row.classList.contains("empty-row"))
      .map((row) => visibleCells(row)[0]?.textContent?.trim());
    expect(regions).toEqual(["East", "East", "West", "West"]);

    const eastRows = Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr.row"))
      .filter((row) => visibleCells(row)[0]?.textContent?.trim() === "East")
      .map((row) => visibleCells(row)[1]?.textContent?.trim());
    expect(eastRows).toEqual(["40", "20"]);

    const summaries = shadow.querySelectorAll<HTMLTableRowElement>("tr.group-summary");
    expect(summaries[0]!.textContent).toContain("Count Id:");
    expect(summaries[0]!.textContent).toContain("Maximum Amount:");
    expect(summaries[0]!.textContent).toContain("2");

    // Grouping disables fixed-height virtualization.
    element.virtual = true;
    await settle();
    expect(shadow.querySelector("tr.spacer")).toBe(null);
  });

  it("labels a group with no value and keeps empty aggregates quiet", async () => {
    const { shadow } = await fixture({
      columns: [
        { key: "region", label: "Region" },
        { key: "amount", label: "Amount" },
      ],
      rows: [
        { id: "1", region: "", amount: "n/a" },
        { id: "2", region: "", amount: 5 },
      ],
      groupBy: "region",
      aggregations: { amount: "avg" },
      pageSize: 10,
    });

    expect(groupHeaders(shadow)[0]!.textContent).toContain("(none)");
    expect(shadow.querySelector("tr.group-summary")!.textContent).toContain("5");
  });

  it("edits a cell with the pointer and commits the change", async () => {
    const { element, shadow } = await fixture({
      columns: [
        { key: "name", label: "Name", editable: true },
        { key: "city", label: "City" },
      ],
      rows: people,
    });

    const changes: Array<Record<string, unknown>> = [];
    element.addEventListener("cell-change", (event) => {
      changes.push((event as CustomEvent<Record<string, unknown>>).detail);
    });

    const cells = shadow.querySelectorAll<HTMLTableCellElement>("td.cell.editable");
    expect(cells).toHaveLength(3);
    expect(cells[0]!.getAttribute("tabindex")).toBe("0");
    expect(cells[0]!.getAttribute("aria-label")).toBe(null);

    cells[0]!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
    await settle();

    const input = shadow.querySelector<HTMLInputElement>(".cell-input")!;
    expect(input).toBeTruthy();
    expect(input.value).toBe("Ann");
    expect(input.getAttribute("aria-label")).toBe("Name, row 1");
    expect(shadow.activeElement).toBe(input);

    input.value = "Anna";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();

    expect(element.rows[0]!.name).toBe("Anna");
    expect(changes.at(-1)).toMatchObject({
      key: "name",
      value: "Anna",
      previous: "Ann",
      index: 0,
    });
    expect(shadow.querySelector(".cell-input")).toBe(null);
    expect(shadow.activeElement).toBe(
      shadow.querySelector('[data-cell-index="0"][data-cell-key="name"]'),
    );
  });

  it("cancels an edit with Escape and coerces numbers back", async () => {
    const { element, shadow } = await fixture({
      columns: [
        { key: "name", label: "Name", editable: true },
        { key: "age", label: "Age", editable: true },
      ],
      rows: [{ id: "1", name: "Ann", age: 30 }],
    });

    const cells = shadow.querySelectorAll<HTMLTableCellElement>("td.cell.editable");
    const openEditor = async (cell: HTMLTableCellElement): Promise<HTMLInputElement> => {
      cell.focus();
      cell.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      await settle();
      return shadow.querySelector<HTMLInputElement>(".cell-input")!;
    };

    const nameEditor = await openEditor(cells[0]!);
    nameEditor.value = "Nope";
    nameEditor.dispatchEvent(new Event("input", { bubbles: true }));
    nameEditor.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(element.rows[0]!.name).toBe("Ann");

    const ageEditor = await openEditor(
      shadow.querySelector<HTMLTableCellElement>('[data-cell-key="age"]')!,
    );
    ageEditor.value = "42";
    ageEditor.dispatchEvent(new Event("input", { bubbles: true }));
    ageEditor.blur();
    await settle();
    expect(element.rows[0]!.age).toBe(42);
  });

  it("honours column-level edit opt-out and ignores loading", async () => {
    const { element, shadow } = await fixture({
      columns: [
        { key: "name", label: "Name" },
        { key: "city", label: "City", editable: false },
      ],
      rows: people,
      editable: true,
    });

    expect(shadow.querySelectorAll("td.cell.editable")).toHaveLength(3);

    element.loading = true;
    await settle();
    const cell = shadow.querySelector<HTMLTableCellElement>("td.cell.editable")!;
    cell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
    await settle();
    expect(shadow.querySelector(".cell-input")).toBe(null);
  });

  it("measures variable-height rows instead of forcing a fixed row size", async () => {
    const { shadow } = await fixture({
      columns,
      rows: people,
      virtual: true,
      variableRowHeight: true,
      rowHeight: 40,
    });

    const rows = Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr.row"));
    expect(rows[0]!.getAttribute("style")).toBe(null);
    expect(rows[0]!.getAttribute("data-row-key")).toBe("1");
    expect(shadow.querySelectorAll('[part~="spacer"]')).toHaveLength(2);
  });
});
