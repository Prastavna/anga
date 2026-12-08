import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/table/element.ts";
import type { AngaTable } from "../../src/web/table/element.ts";
import { cleanup, expect, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

const columns = [
  { key: "name", label: "Name", sortable: true },
  { key: "city", label: "City" },
  { key: "score", label: "Score", align: "end" as const },
];

const rows = [
  { id: "a", name: "Ann", city: "Pune", score: 7 },
  { id: "b", name: "Mia", city: "Delhi", score: 9 },
];

type Fixture = {
  element: AngaTable;
  shadow: ShadowRoot;
};

async function fixture(markup = "<anga-table></anga-table>"): Promise<Fixture> {
  const host = await mount(markup);
  return {
    element: host.querySelector("anga-table") as AngaTable,
    shadow: shadowOf(host.querySelector("anga-table") as AngaTable),
  };
}

function visible<T extends Element>(nodes: Iterable<T>): T[] {
  return Array.from(nodes).filter((node) => !node.closest("[hidden]"));
}

function bodyRows(shadow: ShadowRoot): HTMLTableRowElement[] {
  return Array.from(shadow.querySelectorAll<HTMLTableRowElement>("tbody tr")).filter(
    (row) => !row.hasAttribute("hidden") && !row.classList.contains("empty-row"),
  );
}

describe("anga-table", () => {
  it("renders every documented part under default props", async () => {
    const { shadow } = await fixture();
    for (const name of [
      "root",
      "table",
      "caption",
      "thead",
      "tbody",
      "header-cell",
      "sort",
      "row",
      "cell",
      "checkbox",
      "empty",
    ]) {
      expect(shadow.querySelector(`[part~="${name}"]`), name).toBeTruthy();
    }
  });

  it("renders cells and the caption from properties", async () => {
    const { element, shadow } = await fixture();
    element.caption = "Scores";
    element.columns = columns;
    element.rows = rows;
    await settle();

    expect(shadow.querySelector('[part~="caption"]')?.textContent?.trim()).toBe("Scores");
    const cells = bodyRows(shadow).map((row) =>
      visible(row.querySelectorAll('[part~="cell"]')).map((cell) => cell.textContent?.trim()),
    );
    expect(cells).toEqual([
      ["Ann", "Pune", "7"],
      ["Mia", "Delhi", "9"],
    ]);
  });

  it("cycles sort direction, updates aria-sort and emits sort", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = rows;
    await settle();

    const events: Array<{ key: string; direction: string }> = [];
    element.addEventListener("sort", (event) => {
      events.push((event as CustomEvent<{ key: string; direction: string }>).detail);
    });

    const nameHeader = () =>
      Array.from(shadow.querySelectorAll("th")).find((th) =>
        th.textContent?.includes("Name"),
      ) as HTMLTableCellElement;

    const button = () => nameHeader().querySelector<HTMLButtonElement>("button")!;

    button().click();
    await settle();
    expect(element.sortKey).toBe("name");
    expect(element.sortDirection).toBe("asc");
    expect(nameHeader().getAttribute("aria-sort")).toBe("ascending");
    expect(events.at(-1)).toEqual({ key: "name", direction: "asc" });

    button().click();
    await settle();
    expect(element.sortDirection).toBe("desc");
    expect(nameHeader().getAttribute("aria-sort")).toBe("descending");
    expect(events.at(-1)).toEqual({ key: "name", direction: "desc" });

    button().click();
    await settle();
    expect(element.sortKey).toBe("");
    expect(element.sortDirection).toBe("");
    expect(nameHeader().hasAttribute("aria-sort")).toBe(false);
    expect(events.at(-1)).toEqual({ key: "name", direction: "" });
  });

  it("selects all rows, clears all rows and selects one row", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = rows;
    element.selectable = true;
    await settle();

    const events: string[][] = [];
    element.addEventListener("select", (event) => {
      events.push((event as CustomEvent<{ selected: string[] }>).detail.selected);
    });

    const headerBox = shadow.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
    const rowBoxes = () =>
      Array.from(shadow.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]'));

    headerBox.checked = true;
    headerBox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual(["a", "b"]);
    expect(rowBoxes().map((box) => box.checked)).toEqual([true, true]);
    expect(events.at(-1)).toEqual(["a", "b"]);

    headerBox.checked = false;
    headerBox.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual([]);
    expect(rowBoxes().map((box) => box.checked)).toEqual([false, false]);

    const first = rowBoxes()[0];
    first.checked = true;
    first.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(element.selected).toEqual(["a"]);
    expect(first.getAttribute("aria-label")).toBe("Select row 1");
  });

  it("shows the empty row only when there are no rows", async () => {
    const { element, shadow } = await fixture();
    const emptyRow = () =>
      shadow.querySelector('[part~="empty"]')?.closest("tr") as HTMLTableRowElement;

    expect(emptyRow().hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part~="empty"]')?.textContent?.trim()).toBe("No rows");

    element.emptyText = "Nothing here";
    element.columns = columns;
    element.rows = rows;
    await settle();
    expect(emptyRow().hasAttribute("hidden")).toBe(true);
    expect(emptyRow().textContent?.trim()).toBe("Nothing here");
    expect(bodyRows(shadow)).toHaveLength(2);

    element.rows = [];
    await settle();
    expect(emptyRow().hasAttribute("hidden")).toBe(false);
  });

  it("emits row-click with the row key, record and index", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    element.rows = rows;
    await settle();

    const events: Array<{ key: string; row: unknown; index: number }> = [];
    element.addEventListener("row-click", (event) => {
      events.push((event as CustomEvent<{ key: string; row: unknown; index: number }>).detail);
    });

    const cell = bodyRows(shadow)[1].querySelector<HTMLElement>('[part~="cell"]')!;
    cell.click();
    await settle();

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ key: "b", row: rows[1], index: 1 });
  });

  it("keeps non-sortable headers free of sort buttons", async () => {
    const { element, shadow } = await fixture();
    element.columns = columns;
    await settle();

    const city = Array.from(shadow.querySelectorAll("th")).find((th) =>
      th.textContent?.includes("City"),
    )!;
    expect(city.querySelector("button")).toBeNull();
    expect(visible(shadow.querySelectorAll('button[part~="sort"]'))).toHaveLength(1);
  });
});
