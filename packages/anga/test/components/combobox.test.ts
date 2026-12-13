import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/combobox/element.ts";
import type { AngaCombobox, ComboboxOption } from "../../src/web/combobox/element.ts";
import { cleanup, expect, keydown, mount, settle } from "./support.ts";

afterEach(cleanup);

const markup = `<anga-combobox label="City"></anga-combobox>`;

const type = (input: HTMLInputElement, value: string): void => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
};

const shadow = (el: AngaCombobox): ShadowRoot => el.shadowRoot!;
const inputOf = (el: AngaCombobox): HTMLInputElement => shadow(el).querySelector("input")!;

describe("anga-combobox grouping", () => {
  it("wraps consecutive options in a labelled group without changing order", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-combobox") as AngaCombobox;
    el.options = [
      { value: "bei", label: "Beijing", group: "Asia" },
      { value: "sha", label: "Shanghai", group: "Asia" },
      { value: "par", label: "Paris", group: "Europe" },
      { value: "other", label: "None of these" },
    ];
    await settle(host);

    keydown(inputOf(el), "ArrowDown");
    await settle(host);

    const groups = shadow(el).querySelectorAll('[role="group"]');
    expect(groups).toHaveLength(2);
    expect(groups[0]!.getAttribute("aria-labelledby")).toBeTruthy();
    expect(groups[0]!.querySelector('[part="group-label"]')?.textContent?.trim()).toBe("Asia");
    expect(groups[1]!.querySelector('[part="group-label"]')?.textContent?.trim()).toBe("Europe");

    // Ungrouped options stay outside a group and keep their flat index.
    const options = Array.from(shadow(el).querySelectorAll('[role="option"]'));
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      "Beijing",
      "Shanghai",
      "Paris",
      "None of these",
    ]);
    expect(options.at(-1)!.closest('[role="group"]')).toBe(null);

    // Navigation still counts every option once.
    keydown(inputOf(el), "ArrowDown");
    keydown(inputOf(el), "ArrowDown");
    await settle(host);
    expect(inputOf(el).getAttribute("aria-activedescendant")).toBe(options[2]!.id);
  });
});

describe("anga-combobox async loading", () => {
  it("emits search and keeps filtering under app control in manual mode", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-combobox") as AngaCombobox;
    el.manual = true;
    el.options = [
      { value: "bei", label: "Beijing" },
      { value: "par", label: "Paris" },
    ];
    await settle(host);

    const searches: string[] = [];
    el.addEventListener("search", (event) =>
      searches.push((event as CustomEvent<{ query: string }>).detail.query),
    );

    keydown(inputOf(el), "ArrowDown");
    await settle(host);
    // Opening a manual combobox asks for the initial result set.
    expect(searches).toEqual([""]);

    type(inputOf(el), "par");
    await settle(host);
    expect(searches.at(-1)).toBe("par");
    // Manual mode leaves filtering to the app.
    expect(shadow(el).querySelectorAll('[role="option"]')).toHaveLength(2);
  });

  it("sets aria-busy, shows a loading row and hides the empty state", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-combobox") as AngaCombobox;
    el.options = [];
    await settle(host);

    keydown(inputOf(el), "ArrowDown");
    await settle(host);
    expect(shadow(el).querySelector('[role="listbox"]')?.getAttribute("aria-busy")).toBe(null);
    expect(shadow(el).querySelector('[part="empty"]')).toBeTruthy();

    el.loading = true;
    await settle(host);
    const listbox = shadow(el).querySelector('[role="listbox"]')!;
    expect(listbox.getAttribute("aria-busy")).toBe("true");
    expect(shadow(el).querySelector('[part="loading"]')?.textContent).toContain("Loading");
    expect(shadow(el).querySelector('[part="empty"]')).toBe(null);

    const loaded: ComboboxOption[] = [{ value: "par", label: "Paris" }];
    el.options = loaded;
    el.loading = false;
    await settle(host);
    expect(listbox.getAttribute("aria-busy")).toBe(null);
    expect(shadow(el).querySelector('[role="option"]')?.textContent).toContain("Paris");
  });
});

describe("anga-combobox custom option rendering", () => {
  it("renders the app content but keeps roles and state on the row", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-combobox") as AngaCombobox;
    el.options = [
      { value: "bei", label: "Beijing", description: "Capital" },
      { value: "sha", label: "Shanghai" },
    ];
    el.renderOption = (option, state) =>
      `${option.label}${state.selected ? " [chosen]" : ""}${state.active ? " [active]" : ""}`;
    await settle(host);

    keydown(inputOf(el), "ArrowDown");
    await settle(host);

    const options = Array.from(shadow(el).querySelectorAll('[role="option"]'));
    expect(options[0]!.getAttribute("role")).toBe("option");
    expect(options[0]!.textContent?.trim()).toBe("Beijing [active]");
    // The custom content replaces the default description.
    expect(options[0]!.textContent).not.toContain("Capital");

    keydown(inputOf(el), "Enter");
    await settle(host);
    expect(el.value).toBe("bei");

    keydown(inputOf(el), "ArrowDown");
    await settle(host);
    keydown(inputOf(el), "Escape");
    await settle(host);
    expect(shadow(el).querySelector('[role="option"]')?.textContent).toContain("[chosen]");
  });
});
