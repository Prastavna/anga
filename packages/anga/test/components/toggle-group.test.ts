import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/toggle/element.ts";
import "../../src/web/toggle-group/element.ts";
import type { AngaToggle } from "../../src/web/toggle/element.ts";
import type { AngaToggleGroup } from "../../src/web/toggle-group/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const singleGroup = `
  <anga-toggle-group label="Format" value="b">
    <anga-toggle value="a">A</anga-toggle>
    <anga-toggle value="b">B</anga-toggle>
    <anga-toggle value="c">C</anga-toggle>
  </anga-toggle-group>
`;

describe("anga-toggle-group", () => {
  it("exposes a labelled group with one pressed toggle", async () => {
    const host = await mount(singleGroup);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];
    const root = shadowOf(el).querySelector('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Format");
    expect(root.getAttribute("aria-orientation")).toBe("horizontal");
    expect(el.getAttribute("orientation")).toBe("horizontal");
    expect(toggles.map((toggle) => toggle.pressed)).toEqual([false, true, false]);
    expect(toggles.map((toggle) => toggle.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("selects a clicked toggle and clears the others", async () => {
    const host = await mount(singleGroup);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    shadowOf(toggles[2]!).querySelector<HTMLButtonElement>("button")!.click();
    await settle(host);

    expect(el.value).toBe("c");
    expect(toggles.map((toggle) => toggle.pressed)).toEqual([false, false, true]);
    expect(changes.at(-1)).toEqual({ value: "c" });
  });

  it("keeps exactly one toggle pressed when the selected toggle is clicked", async () => {
    const host = await mount(singleGroup);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];

    shadowOf(toggles[1]!).querySelector<HTMLButtonElement>("button")!.click();
    await settle(host);

    expect(el.value).toBe("b");
    expect(toggles[1]!.pressed).toBe(true);
  });

  it("moves focus and selection with arrow keys, Home and End", async () => {
    const host = await mount(singleGroup);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];

    toggles[1]!.focus();
    keydown(toggles[1]!, "ArrowRight");
    await settle(host);
    expect(el.value).toBe("c");
    expect(toggles[2]!.pressed).toBe(true);
    expect(document.activeElement).toBe(toggles[2]);

    keydown(toggles[2]!, "Home");
    await settle(host);
    expect(el.value).toBe("a");
    expect(document.activeElement).toBe(toggles[0]);

    keydown(toggles[0]!, "End");
    await settle(host);
    expect(el.value).toBe("c");
    expect(document.activeElement).toBe(toggles[2]);

    keydown(toggles[2]!, "ArrowLeft");
    await settle(host);
    expect(el.value).toBe("b");
    expect(document.activeElement).toBe(toggles[1]);
  });

  it("allows several values in multiple mode and only moves focus with arrows", async () => {
    const host = await mount(`
      <anga-toggle-group label="Tags" multiple>
        <anga-toggle value="a">A</anga-toggle>
        <anga-toggle value="b">B</anga-toggle>
        <anga-toggle value="c">C</anga-toggle>
      </anga-toggle-group>
    `);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];

    el.value = ["a"];
    await settle(host);
    expect(toggles.map((toggle) => toggle.pressed)).toEqual([true, false, false]);

    const changes: Array<{ value: string[] }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string[] }>).detail),
    );

    shadowOf(toggles[1]!).querySelector<HTMLButtonElement>("button")!.click();
    await settle(host);
    expect(el.value).toEqual(["a", "b"]);
    expect(changes.at(-1)).toEqual({ value: ["a", "b"] });

    toggles[0]!.focus();
    keydown(toggles[0]!, "ArrowRight");
    await settle(host);
    expect(el.value).toEqual(["a", "b"]);
    expect(document.activeElement).toBe(toggles[1]);
    expect(toggles.map((toggle) => toggle.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("disables every child when the group is disabled", async () => {
    const host = await mount(singleGroup);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const toggles = Array.from(el.querySelectorAll("anga-toggle")) as AngaToggle[];

    el.disabled = true;
    await settle(host);
    expect(toggles.every((toggle) => toggle.disabled)).toBe(true);

    shadowOf(toggles[2]!).querySelector<HTMLButtonElement>("button")!.click();
    await settle(host);
    expect(el.value).toBe("b");

    el.disabled = false;
    await settle(host);
    expect(toggles.every((toggle) => !toggle.disabled)).toBe(true);
  });

  it("hides the layout wrapper when it has no toggles", async () => {
    const host = await mount(`<anga-toggle-group label="Empty"></anga-toggle-group>`);
    const el = host.querySelector("anga-toggle-group") as AngaToggleGroup;
    const group = shadowOf(el).querySelector<HTMLElement>('[part="group"]')!;

    expect(group.hasAttribute("hidden")).toBe(true);
  });
});
