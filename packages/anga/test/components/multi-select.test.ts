import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/multi-select/element.ts";
import type { AngaMultiSelect } from "../../src/web/multi-select/element.ts";
import { internalsOf } from "../setup.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const options = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
];

describe("anga-multi-select", () => {
  it("renders chips and exposes a combobox with a multiselectable listbox", async () => {
    const host = await mount(`
      <anga-multi-select label="Label" hint="Hint" error="Error"></anga-multi-select>
    `);
    const el = host.querySelector("anga-multi-select") as AngaMultiSelect;
    el.options = options;
    el.values = ["one"];
    await settle(host);

    const shadow = shadowOf(el);
    const chips = shadow.querySelectorAll('[part="chip"]');
    expect(chips.length).toBe(1);
    expect(chips[0]?.textContent).toContain("One");

    const input = shadow.querySelector<HTMLInputElement>('[part="input"]')!;
    expect(input.getAttribute("role")).toBe("combobox");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    expect(input.getAttribute("aria-controls")).toBe(shadow.querySelector('[role="listbox"]')?.id);

    const listbox = shadow.querySelector('[role="listbox"]')!;
    expect(listbox.getAttribute("aria-multiselectable")).toBe("true");
    expect(listbox.querySelector('[role="option"]')?.getAttribute("aria-selected")).toBe("true");

    const hintId = shadow.querySelector<HTMLElement>('[part="hint"]')!.id;
    expect(input.getAttribute("aria-describedby")).toContain(hintId);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("toggles an option on click and keeps the listbox open", async () => {
    const host = await mount(`<anga-multi-select label="Label"></anga-multi-select>`);
    const el = host.querySelector("anga-multi-select") as AngaMultiSelect;
    el.options = options;
    await settle(host);

    const shadow = shadowOf(el);
    const input = shadow.querySelector<HTMLInputElement>('[part="input"]')!;
    keydown(input, "ArrowDown");
    await settle(host);
    expect(input.getAttribute("aria-expanded")).toBe("true");

    const second = () => shadow.querySelectorAll<HTMLElement>('[part="option"]')[1]!;

    second().click();
    await settle(host);
    expect(el.values).toEqual(["two"]);
    expect(second().getAttribute("aria-selected")).toBe("true");
    expect(input.getAttribute("aria-expanded")).toBe("true");

    second().click();
    await settle(host);
    expect(el.values).toEqual([]);
    expect(second().getAttribute("aria-selected")).toBe("false");
  });

  it("removes the last chip on Backspace when the input is empty", async () => {
    const host = await mount(`<anga-multi-select label="Label"></anga-multi-select>`);
    const el = host.querySelector("anga-multi-select") as AngaMultiSelect;
    el.options = options;
    el.values = ["one", "two"];
    await settle(host);

    const input = shadowOf(el).querySelector<HTMLInputElement>('[part="input"]')!;
    expect(input.value).toBe("");

    keydown(input, "Backspace");
    await settle(host);

    expect(el.values).toEqual(["one"]);
    expect(shadowOf(el).querySelectorAll('[part="chip"]').length).toBe(1);
  });

  it("does not select past max and allows removal while at the limit", async () => {
    const host = await mount(`<anga-multi-select label="Label"></anga-multi-select>`);
    const el = host.querySelector("anga-multi-select") as AngaMultiSelect;
    el.options = options;
    el.values = ["one"];
    el.max = 1;
    await settle(host);

    const shadow = shadowOf(el);
    const optionAt = (index: number) =>
      shadow.querySelectorAll<HTMLElement>('[part="option"]')[index]!;

    optionAt(1).click();
    await settle(host);
    expect(el.values).toEqual(["one"]);

    optionAt(0).click();
    await settle(host);
    expect(el.values).toEqual([]);

    optionAt(1).click();
    await settle(host);
    expect(el.values).toEqual(["two"]);
  });

  it("sets one FormData entry per selected value", async () => {
    const host = await mount(`
      <form>
        <anga-multi-select name="topic" label="Topics"></anga-multi-select>
      </form>
    `);
    const form = host.querySelector("form")!;
    const el = host.querySelector("anga-multi-select") as AngaMultiSelect;
    el.options = options;

    // happy-dom has no ElementInternals; the setup shim records validity but
    // discards form values, so capture the value the element submits. When a
    // real implementation exists, read the form directly.
    const internals = internalsOf(el);
    const captured: FormData[] = [];
    if (internals) {
      internals.setFormValue = (value) => {
        if (typeof FormData !== "undefined" && value instanceof FormData) captured.push(value);
      };
    }

    const formValues = () =>
      captured.length > 0 ? captured.at(-1)!.getAll("topic") : new FormData(form).getAll("topic");

    el.values = ["one", "two"];
    await settle(host);

    expect(formValues()).toEqual(["one", "two"]);

    shadowOf(el).querySelectorAll<HTMLButtonElement>('[part="chip-remove"]')[0]!.click();
    await settle(host);

    expect(el.values).toEqual(["two"]);
    expect(formValues()).toEqual(["two"]);
  });
});
