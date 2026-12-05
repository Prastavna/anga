import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@fontsource-variable/red-hat-mono";
import "@prastavna/anga/web";

import { initTheme } from "../theme.ts";
import { overview, pageFor } from "./content.ts";
import { renderNav, renderNotFound, renderOverview, renderPage } from "./render.ts";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Docs shell is missing ${selector}`);
  return element;
}

const main = requireElement<HTMLElement>("#docs-main");
const nav = requireElement<HTMLElement>("#docs-nav");

nav.innerHTML = renderNav();

initTheme({
  note: document.querySelector("#design-note"),
  radios: document.querySelectorAll<HTMLInputElement>('input[name="design-system"]'),
  themeButton: document.querySelector<HTMLButtonElement>("#theme"),
});

function currentSlug(): string {
  // Only `#/route` hashes are documentation routes. A fragment such as
  // `#docs-main` (the skip link) must not replace the page.
  if (!location.hash.startsWith("#/")) return "overview";
  const raw = location.hash.slice(2).replace(/\/+$/, "");
  return raw || "overview";
}

function setActive(slug: string | undefined): void {
  for (const link of nav.querySelectorAll<HTMLAnchorElement>("a[data-doc-link]")) {
    if (link.dataset.docLink === slug) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

let first = true;

function render({ focus = true }: { focus?: boolean } = {}): void {
  const slug = currentSlug();
  const page = pageFor(slug);

  if (page) {
    main.innerHTML = renderPage(page);
    document.title = `${page.title} · ANGA docs`;
  } else if (slug === "overview") {
    main.innerHTML = renderOverview(overview);
    document.title = "ANGA docs";
  } else {
    main.innerHTML = renderNotFound();
    document.title = "Not found · ANGA docs";
  }

  setActive(page?.slug ?? (slug === "overview" ? "overview" : undefined));

  const heading = main.querySelector<HTMLElement>("h1");
  if (heading) {
    heading.tabIndex = -1;
    if (focus) heading.focus({ preventScroll: true });
  }

  if (!first) window.scrollTo(0, 0);
  first = false;

  page?.setup?.(main);
  page?.tailwind?.setup?.(main);
}

window.addEventListener("hashchange", () => render());
render({ focus: false });

document.querySelector<HTMLAnchorElement>(".docs-skip")?.addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
