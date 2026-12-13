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

const many = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  name: `Person ${index + 1}`,
  city: index % 2 === 0 ? "Pune" : "Delhi",
}));

type Fixture = {
  element: AngaDataTable;
  shadow: ShadowRoot;
};

async function fixture(): Promise<Fixture> {
  const host = await mount("<anga-data-table></anga-data-table>");
  const element = host.querySelector("anga-data-table") as AngaDataTable;
  return { element, shadow: shadowOf(element) };
}

function bodyRows(shadow: ShadowRoot): HTMLTableRowElement[] {
  return Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr")).filter(
    (row) => !row.hasAttribute("hidden") && !row.classList.contains("empty-row"),
  );
}

function firstColumn(shadow: ShadowRoot): string[] {
  return bodyRows(shadow).map((row) => {
    const cell = Array.from(row.querySelectorAll<HTMLTableCellElement>('td[part~="cell"]')).find(
      (node) => !node.closest("[hidden]"),
    );
    return cell?.textContent?.trim() ?? "";
  });
}

function statusText(shadow: ShadowRoot): string {
  return (shadow.querySelector(".status")?.textContent ?? "").replace(/\s+/g, " ").trim();
}

describe("anga-data-table", () => {
  it("renders every documented part under default props", async () => {
    const { shadow } = await fixture();
    for (const name of [
      "root",
      "toolbar",
      "search",
      "table",
      "thead",
      "tbody",
      "header-cell",
      "sort",
      "row",
      "cell",
      "checkbox",
      "empty",
      "footer",
      "pagination",
    ]) {
      expect(shadow.querySelector(`[part~="${name}"]`), name).toBeTruthy();
    }
  });

  it("filters rows with a case-insensitive search and resets the page", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = many;
    element.searchable = true;
    element.pageSize = 5;
    element.page = 2;
    await settle();

    expect(statusText(shadow)).toBe("Page 2 of 3");

    const search = shadow.querySelector<HTMLInputElement>('[part~="search"]')!;
    const label = shadow.querySelector<HTMLLabelElement>(`label[for="${search.id}"]`);
    expect(label?.textContent).toBe("Search rows");
    expect(search.type).toBe("search");
    expect(search.placeholder).toBe("Search");

    search.value = "person 12";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();

    expect(element.page).toBe(1);
    expect(firstColumn(shadow)).toEqual(["Person 12"]);
    expect(statusText(shadow)).toBe("Page 1 of 1");

    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(firstColumn(shadow)).toHaveLength(5);
    expect(statusText(shadow)).toBe("Page 1 of 3");
  });

  it("pages forward and backward, emits page and clamps the page", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = many;
    element.pageSize = 5;
    await settle();

    const events: Array<{ page: number; pageCount: number }> = [];
    element.addEventListener("page", (event) => {
      events.push((event as CustomEvent<{ page: number; pageCount: number }>).detail);
    });

    const next = shadow.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!;
    const previous = shadow.querySelector<HTMLButtonElement>('[aria-label="Previous page"]')!;

    expect(previous.disabled).toBe(true);
    next.click();
    await settle();
    expect(element.page).toBe(2);
    expect(statusText(shadow)).toBe("Page 2 of 3");
    expect(firstColumn(shadow)[0]).toBe("Person 6");
    expect(events.at(-1)).toEqual({ page: 2, pageCount: 3 });

    previous.click();
    await settle();
    expect(element.page).toBe(1);
    expect(events.at(-1)).toEqual({ page: 1, pageCount: 3 });

    element.page = 99;
    await settle();
    expect(element.page).toBe(3);
    expect(statusText(shadow)).toBe("Page 3 of 3");
    expect(next.disabled).toBe(true);
  });

  it("sorts rows and marks the sorted header", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = people;
    await settle();

    const header = () =>
      Array.from(shadow.querySelectorAll("th")).find((th) =>
        th.textContent?.includes("Name"),
      ) as HTMLTableCellElement;
    const button = header().querySelector<HTMLButtonElement>("button")!;

    button.click();
    await settle();
    expect(element.sortKey).toBe("name");
    expect(element.sortDirection).toBe("asc");
    expect(header().getAttribute("aria-sort")).toBe("ascending");
    expect(firstColumn(shadow)).toEqual(["Ann", "Mia", "Zoe"]);

    button.click();
    await settle();
    expect(header().getAttribute("aria-sort")).toBe("descending");
    expect(firstColumn(shadow)).toEqual(["Zoe", "Mia", "Ann"]);
  });

  it("selects one row, selects all matching rows and clears them", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = people;
    element.selectable = true;
    await settle();

    const headerBox = shadow.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
    const rowBoxes = () =>
      Array.from(shadow.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]'));

    rowBoxes()[0].checked = true;
    rowBoxes()[0].dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual(["1"]);

    headerBox.checked = true;
    headerBox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual(["1", "2", "3"]);
    expect(rowBoxes().map((box) => box.checked)).toEqual([true, true, true]);

    headerBox.checked = false;
    headerBox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual([]);
  });

  it("shows the empty row for no rows and for an empty search", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = [];
    element.searchable = true;
    await settle();

    const empty = () => shadow.querySelector("tr.empty-row") as HTMLTableRowElement;
    expect(empty().hasAttribute("hidden")).toBe(false);
    expect(empty().textContent?.trim()).toBe("No rows");

    element.rows = people;
    await settle();
    expect(empty().hasAttribute("hidden")).toBe(true);

    const search = shadow.querySelector<HTMLInputElement>('[part~="search"]')!;
    search.value = "missing";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();

    expect(bodyRows(shadow)).toHaveLength(0);
    expect(empty().hasAttribute("hidden")).toBe(false);
  });

  it("filters columns independently and combines with search", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = people;
    element.searchable = true;
    element.filterable = true;
    await settle();

    const filters = Array.from(shadow.querySelectorAll<HTMLInputElement>('input[part~="filter"]'));
    expect(filters).toHaveLength(2);
    expect(filters[0]!.getAttribute("aria-label")).toBe("Filter Name");

    const events: Array<{ key: string; value: string }> = [];
    element.addEventListener("filter", (event) =>
      events.push((event as CustomEvent<{ key: string; value: string }>).detail),
    );

    filters[1]!.value = "pu";
    filters[1]!.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();

    expect(firstColumn(shadow)).toEqual(["Ann"]);
    expect(events.at(-1)).toMatchObject({ key: "city", value: "pu" });
    expect(element.filters).toEqual({ city: "pu" });

    const search = shadow.querySelector<HTMLInputElement>('[part~="search"]')!;
    search.value = "zoe";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    // Search and column filter both apply: Zoe is in Goa, not Pune.
    expect(bodyRows(shadow)).toHaveLength(0);

    search.value = "ann";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(firstColumn(shadow)).toEqual(["Ann"]);
  });

  it("shows a filter field only for columns that opt in", async () => {
    const { element, shadow } = await fixture();
    element.columns = [
      { key: "name", label: "Name", filterable: true },
      { key: "city", label: "City" },
    ];
    element.rows = people;
    await settle();

    const filters = shadow.querySelectorAll('input[part~="filter"]');
    expect(filters).toHaveLength(1);
    expect(filters[0]!.getAttribute("aria-label")).toBe("Filter Name");
  });

  it("reports filters to the server instead of applying them", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = people;
    element.filterable = true;
    element.serverSide = true;
    await settle();

    const queries: Array<{ filters: Record<string, string> }> = [];
    element.addEventListener("query", (event) =>
      queries.push((event as CustomEvent<{ filters: Record<string, string> }>).detail),
    );

    const filter = shadow.querySelector<HTMLInputElement>('input[part~="filter"]')!;
    filter.value = "pu";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();

    expect(queries.at(-1)?.filters).toEqual({ name: "pu" });
    // Server-side rows are left untouched.
    expect(bodyRows(shadow)).toHaveLength(3);
  });
});
