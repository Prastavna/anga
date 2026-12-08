import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/pagination/element.ts";
import type { AngaPagination } from "../../src/web/pagination/element.ts";
import { cleanup, expect, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

type Fixture = {
  element: AngaPagination;
  shadow: ShadowRoot;
};

async function fixture(markup = "<anga-pagination></anga-pagination>"): Promise<Fixture> {
  const host = await mount(markup);
  const element = host.querySelector("anga-pagination") as AngaPagination;
  return { element, shadow: shadowOf(element) };
}

function visible<T extends Element>(nodes: Iterable<T>): T[] {
  return Array.from(nodes).filter((node) => !node.closest("[hidden]"));
}

function pageButtons(shadow: ShadowRoot): HTMLButtonElement[] {
  return visible(shadow.querySelectorAll<HTMLButtonElement>('button[part~="button"]')).filter(
    (button) => /^\d+$/.test(button.textContent?.trim() ?? ""),
  );
}

function currentButton(shadow: ShadowRoot): HTMLButtonElement | undefined {
  return visible(shadow.querySelectorAll<HTMLButtonElement>('[part~="current"]'))[0];
}

describe("anga-pagination", () => {
  it("renders every documented part under default props", async () => {
    const { shadow } = await fixture();
    for (const name of [
      "root",
      "list",
      "item",
      "button",
      "current",
      "ellipsis",
      "previous",
      "next",
      "first",
      "last",
    ]) {
      expect(shadow.querySelector(`[part~="${name}"]`), name).toBeTruthy();
    }
  });

  it("renders a labelled navigation with an ordered page list", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="1" page-count="5"></anga-pagination>',
    );

    expect(element.page).toBe(1);
    expect(element.pageCount).toBe(5);
    expect(shadow.querySelector("nav")?.getAttribute("aria-label")).toBe("Pagination");
    expect(shadow.querySelector("ul")).toBeTruthy();
    expect(currentButton(shadow)?.textContent?.trim()).toBe("1");
    expect(currentButton(shadow)?.getAttribute("aria-current")).toBe("page");
    expect(shadow.querySelector('button[part~="first"]')?.getAttribute("aria-label")).toBe(
      "First page",
    );
    expect(shadow.querySelector('button[part~="previous"]')?.getAttribute("aria-label")).toBe(
      "Previous page",
    );
    expect(shadow.querySelector('button[part~="next"]')?.getAttribute("aria-label")).toBe(
      "Next page",
    );
  });

  it("changes the page, emits change and moves aria-current", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="1" page-count="5"></anga-pagination>',
    );

    const events: Array<{ page: number }> = [];
    element.addEventListener("change", (event) => {
      events.push((event as CustomEvent<{ page: number }>).detail);
    });

    const second = pageButtons(shadow).find((button) => button.textContent?.trim() === "2")!;
    second.click();
    await settle();

    expect(element.page).toBe(2);
    expect(events.at(-1)).toEqual({ page: 2 });
    expect(currentButton(shadow)?.textContent?.trim()).toBe("2");
    expect(currentButton(shadow)?.getAttribute("aria-current")).toBe("page");
    expect(visible(shadow.querySelectorAll("[aria-current]"))).toHaveLength(1);
  });

  it("clamps the page to 1..pageCount", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="1" page-count="5"></anga-pagination>',
    );

    element.page = 99;
    await settle();
    expect(element.page).toBe(5);
    expect(currentButton(shadow)?.textContent?.trim()).toBe("5");

    element.page = 0;
    await settle();
    expect(element.page).toBe(1);
    expect(currentButton(shadow)?.textContent?.trim()).toBe("1");

    element.pageCount = 1;
    await settle();
    expect(pageButtons(shadow)).toHaveLength(1);
  });

  it("collapses gaps to a non-focusable ellipsis and honours sibling-count", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="5" page-count="10"></anga-pagination>',
    );

    let ellipsis = visible(shadow.querySelectorAll('li[part~="ellipsis"]'));
    expect(ellipsis).toHaveLength(2);
    for (const item of ellipsis) {
      expect(item.getAttribute("aria-hidden")).toBe("true");
      expect(item.querySelector("a, button, input, select, textarea, [tabindex]")).toBeNull();
    }

    expect(pageButtons(shadow).map((button) => button.textContent?.trim())).toEqual([
      "1",
      "4",
      "5",
      "6",
      "10",
    ]);

    element.siblingCount = 0;
    await settle();
    ellipsis = visible(shadow.querySelectorAll('li[part~="ellipsis"]'));
    expect(ellipsis).toHaveLength(2);
    expect(pageButtons(shadow).map((button) => button.textContent?.trim())).toEqual([
      "1",
      "5",
      "10",
    ]);
  });

  it("hides the edge buttons when show-edges is off", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="3" page-count="5"></anga-pagination>',
    );

    element.showEdges = false;
    await settle();

    expect(
      shadow.querySelector('button[part~="first"]')?.closest("li")?.hasAttribute("hidden"),
    ).toBe(true);
    expect(
      shadow.querySelector('button[part~="last"]')?.closest("li")?.hasAttribute("hidden"),
    ).toBe(true);
    expect(visible(shadow.querySelectorAll('[part~="previous"]'))).toHaveLength(1);
    expect(visible(shadow.querySelectorAll('[part~="next"]'))).toHaveLength(1);
  });

  it("disables every button when disabled", async () => {
    const { element, shadow } = await fixture(
      '<anga-pagination page="2" page-count="5"></anga-pagination>',
    );

    let changes = 0;
    element.addEventListener("change", () => {
      changes += 1;
    });

    element.disabled = true;
    await settle();

    const buttons = Array.from(shadow.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((button) => button.disabled)).toBe(true);

    pageButtons(shadow)[1]?.click();
    await settle();
    expect(element.page).toBe(2);
    expect(changes).toBe(0);
  });
});
