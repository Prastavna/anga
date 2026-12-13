import { expect, test } from "@playwright/test";

/**
 * Real-browser behaviour that happy-dom cannot model: focus inside the cell
 * editor and returning focus to the cell after the commit.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-data-table") !== undefined);
});

test("an editable cell takes focus, commits and restores focus", async ({ page }) => {
  await page.evaluate(() => {
    const table = document.createElement("anga-data-table") as HTMLElement & {
      columns: unknown[];
      rows: unknown[];
      editable: boolean;
      caption: string;
    };
    table.id = "edit-table";
    table.caption = "Editable members";
    table.editable = true;
    table.columns = [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
    ];
    table.rows = [
      { id: "ada", name: "Ada", role: "Engineer" },
      { id: "grace", name: "Grace", role: "Admiral" },
    ];
    document.body.append(table);
  });

  const cell = page.locator("#edit-table td.cell.editable").first();
  await cell.dblclick();

  const input = page.locator("#edit-table .cell-input");
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-label", "Name, row 1");
  await expect(input).toHaveValue("Ada");

  await input.fill("Ada Lovelace");
  await page.keyboard.press("Enter");

  await expect(input).toHaveCount(0);
  await expect(cell).toHaveText("Ada Lovelace");
  await expect(cell).toBeFocused();

  // Escape cancels a second edit without changing the row.
  await cell.dblclick();
  await page.locator("#edit-table .cell-input").fill("Nope");
  await page.keyboard.press("Escape");
  await expect(cell).toHaveText("Ada Lovelace");
});

test("keyboard resizing changes the column width and announces the value", async ({ page }) => {
  await page.evaluate(() => {
    const table = document.createElement("anga-data-table") as HTMLElement & {
      columns: unknown[];
      rows: unknown[];
      resizableColumns: boolean;
      columnWidths: Record<string, number>;
    };
    table.id = "resize-table";
    table.resizableColumns = true;
    table.columnWidths = { name: 120 };
    table.columns = [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
    ];
    table.rows = [{ id: "ada", name: "Ada", role: "Engineer" }];
    document.body.append(table);
  });

  const handle = page.locator("#resize-table [part~='resizer']").first();
  await expect(handle).toHaveAttribute("aria-valuenow", "120");
  await handle.focus();
  await page.keyboard.press("ArrowRight");
  await expect(handle).toHaveAttribute("aria-valuenow", "136");
  await expect(page.locator("#resize-table th.head-cell").filter({ hasText: "Name" })).toHaveCSS(
    "inline-size",
    "136px",
  );
});
