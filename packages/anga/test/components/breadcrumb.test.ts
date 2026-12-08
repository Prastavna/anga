import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/breadcrumb/element.ts";
import type { AngaBreadcrumb, BreadcrumbItem } from "../../src/web/breadcrumb/element.ts";
import { cleanup, expect, mount, settle, shadowOf } from "./support.ts";

afterEach(cleanup);

type Fixture = {
  element: AngaBreadcrumb;
  shadow: ShadowRoot;
};

async function fixture(items: BreadcrumbItem[], markup = "<anga-breadcrumb></anga-breadcrumb>") {
  const host = await mount(markup);
  const element = host.querySelector("anga-breadcrumb") as AngaBreadcrumb;
  element.items = items;
  await settle();
  return { element, shadow: shadowOf(element) } satisfies Fixture;
}

function visible<T extends Element>(nodes: Iterable<T>): T[] {
  return Array.from(nodes).filter((node) => !node.closest("[hidden]"));
}

function visibleItems(shadow: ShadowRoot): HTMLLIElement[] {
  return visible(shadow.querySelectorAll<HTMLLIElement>('li[part~="item"]'));
}

const trail: BreadcrumbItem[] = [
  { label: "Home", href: "/" },
  { label: "Docs", href: "/docs" },
  { label: "API" },
];

describe("anga-breadcrumb", () => {
  it("renders every documented part under default props", async () => {
    const host = await mount("<anga-breadcrumb></anga-breadcrumb>");
    const element = host.querySelector("anga-breadcrumb") as AngaBreadcrumb;
    const shadow = shadowOf(element);
    for (const name of ["root", "list", "item", "link", "current", "separator", "ellipsis"]) {
      expect(shadow.querySelector(`[part~="${name}"]`), name).toBeTruthy();
    }
  });

  it("renders links, a current item and hidden separators", async () => {
    const { element, shadow } = await fixture(
      trail,
      '<anga-breadcrumb label="You are here"></anga-breadcrumb>',
    );

    expect(element.label).toBe("You are here");
    expect(shadow.querySelector("nav")?.getAttribute("aria-label")).toBe("You are here");
    expect(shadow.querySelector("ol")).toBeTruthy();

    const links = visible(shadow.querySelectorAll<HTMLAnchorElement>('a[part~="link"]'));
    expect(links.map((link) => link.textContent?.trim())).toEqual(["Home", "Docs"]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/", "/docs"]);

    const current = visible(shadow.querySelectorAll('[part~="current"]'));
    expect(current).toHaveLength(1);
    expect(current[0].textContent?.trim()).toBe("API");
    expect(current[0].getAttribute("aria-current")).toBe("page");

    const separators = visible(shadow.querySelectorAll('[part~="separator"]'));
    expect(separators).toHaveLength(2);
    expect(separators.every((mark) => mark.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(separators[0].textContent?.trim()).toBe("/");
  });

  it("uses an explicit current item and leaves the last item as a link", async () => {
    const { shadow } = await fixture([
      { label: "Home", href: "/" },
      { label: "Section", current: true },
      { label: "Detail", href: "/detail" },
    ]);

    const current = visible(shadow.querySelectorAll('[part~="current"]'));
    expect(current).toHaveLength(1);
    expect(current[0].textContent?.trim()).toBe("Section");
    expect(current[0].getAttribute("aria-current")).toBe("page");

    const links = visible(shadow.querySelectorAll<HTMLAnchorElement>('a[part~="link"]'));
    expect(links.map((link) => link.textContent?.trim())).toEqual(["Home", "Detail"]);
  });

  it("collapses the middle to an ellipsis and keeps the first and last item", async () => {
    const items: BreadcrumbItem[] = [
      { label: "Home", href: "/" },
      { label: "Products", href: "/products" },
      { label: "Software", href: "/products/software" },
      { label: "Editor", href: "/products/software/editor" },
      { label: "Settings" },
    ];
    const { element, shadow } = await fixture(items);

    element.maxItems = 3;
    await settle();

    const shown = visibleItems(shadow);
    expect(shown).toHaveLength(3);
    expect(shown[0].textContent).toContain("Home");
    expect(shown[1].textContent).toContain("…");
    expect(shown[2].textContent).toContain("Settings");

    const ellipsis = visible(shadow.querySelectorAll('li[part~="ellipsis"]'));
    expect(ellipsis).toHaveLength(1);
    expect(ellipsis[0].getAttribute("aria-hidden")).toBe("true");
    expect(ellipsis[0].querySelector("a, button, input, select, textarea, [tabindex]")).toBeNull();

    const separators = visible(shadow.querySelectorAll('[part~="separator"]'));
    expect(separators).toHaveLength(2);

    element.maxItems = 0;
    await settle();
    expect(visibleItems(shadow)).toHaveLength(5);
  });

  it("honours a max-items attribute and a custom separator", async () => {
    const host = await mount('<anga-breadcrumb max-items="4" separator="›"></anga-breadcrumb>');
    const element = host.querySelector("anga-breadcrumb") as AngaBreadcrumb;
    element.items = trail.concat([{ label: "Editor", href: "/editor" }, { label: "Settings" }]);
    await settle();
    const shadow = shadowOf(element);

    expect(element.maxItems).toBe(4);
    const shown = visibleItems(shadow);
    expect(shown).toHaveLength(4);
    expect(shown[0].textContent).toContain("Home");
    expect(shown.at(-1)?.textContent).toContain("Settings");

    const separators = visible(shadow.querySelectorAll('[part~="separator"]'));
    expect(separators.every((mark) => mark.textContent?.trim() === "›")).toBe(true);
  });
});
