import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/command/element.ts";
import type { AngaCommand, CommandItem } from "../../src/web/command/element.ts";
import { commandManifest } from "../../src/web/command/manifest.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const items: CommandItem[] = [
  { value: "bei", label: "Beijing", group: "Asia" },
  { value: "sha", label: "Shanghai", description: "Largest city", keywords: ["china"] },
  { value: "shen", label: "Shenzhen", disabled: true },
  { value: "par", label: "Paris", group: "Europe" },
];

const setup = async (): Promise<{ host: HTMLDivElement; el: AngaCommand; shadow: ShadowRoot }> => {
  const host = await mount(`<anga-command></anga-command>`);
  const el = host.querySelector("anga-command") as AngaCommand;
  el.items = items;
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
};

const inputOf = (shadow: ShadowRoot): HTMLInputElement => {
  const input = shadow.querySelector<HTMLInputElement>('[part="input"]');
  if (!input) throw new Error("input not found");
  return input;
};

const activeText = (shadow: ShadowRoot, input: HTMLInputElement): string | undefined => {
  const id = input.getAttribute("aria-activedescendant");
  return id ? shadow.querySelector(`[id="${id}"]`)?.textContent?.trim() : undefined;
};

describe("anga-command", () => {
  it("renders every documented part with no items", async () => {
    const host = await mount(`<anga-command></anga-command>`);
    const el = host.querySelector("anga-command") as AngaCommand;
    const shadow = shadowOf(el);

    for (const part of commandManifest.parts) {
      expect(shadow.querySelector(`[part~="${part.name}"]`), `part="${part.name}"`).toBeTruthy();
    }
  });

  it("renders options, groups and the empty state", async () => {
    const { shadow } = await setup();

    expect(shadow.querySelectorAll('[role="option"]')).toHaveLength(4);
    expect(shadow.querySelectorAll('[part~="group"]')).toHaveLength(3);
    expect(shadow.querySelectorAll('[part~="group-label"]:not([hidden])')).toHaveLength(2);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);

    const input = inputOf(shadow);
    expect(input.getAttribute("role")).toBe("combobox");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-controls")).toBe(shadow.querySelector('[part="list"]')?.id);
  });

  it("filters by label, description and keywords and emits change", async () => {
    const { host, shadow } = await setup();
    const input = inputOf(shadow);
    const queries: Array<{ query: string }> = [];
    host.querySelector("anga-command")!.addEventListener("change", (event) => {
      queries.push((event as CustomEvent<{ query: string }>).detail);
    });

    input.value = "largest";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(shadow.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(shadow.querySelector('[role="option"]')?.textContent).toContain("Shanghai");

    input.value = "china";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(shadow.querySelectorAll('[role="option"]')).toHaveLength(1);

    input.value = "zzz";
    input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await settle(host);
    expect(shadow.querySelectorAll('[role="option"]')).toHaveLength(0);
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(false);
    expect(shadow.querySelector('[part="empty"]')?.textContent).toContain("No results");
    expect(queries.at(-1)).toEqual({ query: "zzz" });
  });

  it("moves with arrows, skips disabled items and loops", async () => {
    const { host, shadow } = await setup();
    const input = inputOf(shadow);

    keydown(input, "ArrowDown");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Beijing");

    keydown(input, "ArrowDown");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Shanghai");

    keydown(input, "ArrowDown");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Paris");

    keydown(input, "ArrowDown");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Beijing");

    keydown(input, "End");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Paris");

    keydown(input, "Home");
    await settle(host);
    expect(activeText(shadow, input)).toContain("Beijing");
  });

  it("selects with Enter and emits select", async () => {
    const { host, el, shadow } = await setup();
    const input = inputOf(shadow);
    const selections: Array<{ value: string }> = [];
    el.addEventListener("select", (event) => {
      selections.push((event as CustomEvent<{ value: string }>).detail);
    });

    keydown(input, "ArrowDown");
    keydown(input, "ArrowDown");
    await settle(host);
    keydown(input, "Enter");
    await settle(host);

    expect(el.value).toBe("sha");
    expect(selections.at(-1)).toEqual({ value: "sha" });
    expect(shadow.querySelector('[role="option"][aria-selected="true"]')?.textContent).toContain(
      "Shanghai",
    );
  });

  it("emits close on Escape", async () => {
    const { host, el, shadow } = await setup();
    const input = inputOf(shadow);
    const closes: boolean[] = [];
    el.addEventListener("close", () => closes.push(true));

    keydown(input, "Escape");
    await settle(host);
    expect(closes).toHaveLength(1);
  });
});
