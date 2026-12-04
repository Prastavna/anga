import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { Dialog, Input, Switch, Tabs } from "../src/vue/index.ts";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";
import { dialogSpec, inputSpec, switchSpec, tabsSpec, type Flush, type Spec } from "./specs.ts";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function flush(element: HTMLElement): Flush {
  return async () => {
    const update = (element as unknown as { updateComplete?: Promise<unknown> }).updateComplete;
    if (update) await update;
    await tick();
  };
}

let active: VueWrapper | null = null;

afterEach(() => {
  for (const dialog of document.querySelectorAll<AngaDialog>("anga-dialog[open]")) dialog.close();
  active?.unmount();
  active = null;
  document.documentElement.style.overflow = "";
});

async function conform<T extends HTMLElement>(
  spec: Spec<T>,
  tag: string,
  component: Parameters<typeof mount>[0],
  options: Record<string, unknown>,
): Promise<T> {
  const wrapper = mount(component, { attachTo: document.body, ...options });
  active = wrapper;
  const element = wrapper.element as T;
  expect(element.localName).toBe(tag);
  await flush(element)();
  await spec.run(element, flush(element));
  return element;
}

const tabsMarkup = {
  slots: {
    tab: () => [
      h("anga-tab", { panel: "one" }, () => "One"),
      h("anga-tab", { panel: "two" }, () => "Two"),
      h("anga-tab", { panel: "three" }, () => "Three"),
    ],
    default: () => [
      h("anga-tab-panel", { name: "one" }, () => "Panel one"),
      h("anga-tab-panel", { name: "two" }, () => "Panel two"),
      h("anga-tab-panel", { name: "three" }, () => "Panel three"),
    ],
  },
};

describe("vue adapters", () => {
  it("binds props as element properties", async () => {
    await conform<AngaInput>(inputSpec, "anga-input", Input, {
      props: {
        label: "Email",
        hint: "We never share it.",
        error: "Enter an email",
        required: true,
      },
    });
  });

  it("supports v-model on anga-input", async () => {
    const wrapper = mount(Input, { attachTo: document.body, props: { modelValue: "a" } });
    active = wrapper;
    const element = wrapper.element as AngaInput;
    await flush(element)();
    expect(element.value).toBe("a");

    const control = element.shadowRoot!.querySelector("input")!;
    control.value = "b";
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["b"]);
  });

  it("anga-switch behaves per spec", async () => {
    await conform<AngaSwitch>(switchSpec, "anga-switch", Switch, {
      props: { label: "Notifications" },
    });
  });

  it("anga-tabs behaves per spec", async () => {
    await conform<AngaTabs>(tabsSpec, "anga-tabs", Tabs, {
      props: { label: "Sections" },
      ...tabsMarkup,
    });
  });

  it("supports v-model on anga-tabs", async () => {
    const wrapper = mount(Tabs, {
      attachTo: document.body,
      props: { label: "Sections" },
      ...tabsMarkup,
    });
    active = wrapper;
    const element = wrapper.element as AngaTabs;
    await flush(element)();

    element.querySelectorAll<HTMLElement>("anga-tab")[1]!.click();
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["two"]);
    expect(wrapper.emitted("change")).toBeTruthy();
  });

  it("anga-dialog behaves per spec", async () => {
    await conform<AngaDialog>(dialogSpec, "anga-dialog", Dialog, {
      props: { open: true, label: "Delete project" },
      slots: { default: () => h("p", "This cannot be undone.") },
    });
  });

  it("renders named slots as light DOM children", async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: { open: true },
      slots: {
        title: () => h("h2", "Delete project"),
        default: () => h("p", "Body"),
        footer: () => h("button", "Confirm"),
      },
    });
    active = wrapper;
    const element = wrapper.element as AngaDialog;
    await flush(element)();
    expect(element.querySelector('[slot="title"]')?.textContent).toBe("Delete project");
    expect(element.querySelector('[slot="footer"]')?.textContent).toBe("Confirm");
    await flush(element)();
    expect(element.shadowRoot!.querySelector("dialog")!.getAttribute("aria-label")).toBe(
      "Delete project",
    );
  });
});
