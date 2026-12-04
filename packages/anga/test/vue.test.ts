import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { Combobox, Dialog, Input, Menu, Switch, Tabs, Tooltip } from "../src/vue/index.ts";
import type { AngaCombobox } from "../src/web/combobox/element.ts";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaMenu } from "../src/web/menu/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";
import type { AngaTooltip } from "../src/web/tooltip/element.ts";
import {
  comboboxSpec,
  dialogSpec,
  inputSpec,
  menuSpec,
  switchSpec,
  tabsDataSpec,
  tabsSpec,
  tooltipSpec,
  type Flush,
  type Spec,
} from "./specs.ts";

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

  it("anga-tabs accepts data-driven tabs without a tab slot", async () => {
    await conform<AngaTabs>(tabsDataSpec, "anga-tabs", Tabs, {
      props: {
        label: "Sections",
        tabs: [
          { value: "one", label: "One" },
          { value: "two", label: "Two" },
          { value: "three", label: "Three" },
        ],
      },
      slots: {
        default: () => [
          h("anga-tab-panel", { name: "one" }, () => "Panel one"),
          h("anga-tab-panel", { name: "two" }, () => "Panel two"),
          h("anga-tab-panel", { name: "three" }, () => "Panel three"),
        ],
      },
    });
  });

  it("anga-combobox behaves per spec", async () => {
    await conform<AngaCombobox>(comboboxSpec, "anga-combobox", Combobox, {
      props: { label: "City" },
    });
  });

  it("supports v-model on anga-combobox", async () => {
    const wrapper = mount(Combobox, {
      attachTo: document.body,
      props: {
        label: "City",
        options: [
          { value: "bei", label: "Beijing" },
          { value: "sha", label: "Shanghai" },
        ],
      },
    });
    active = wrapper;
    const element = wrapper.element as AngaCombobox;
    await flush(element)();

    const input = element.shadowRoot!.querySelector("input")!;
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    await flush(element)();
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["bei"]);
    expect(wrapper.emitted("change")).toBeTruthy();
  });

  it("anga-menu behaves per spec", async () => {
    await conform<AngaMenu>(menuSpec, "anga-menu", Menu, {
      props: { label: "Actions" },
      slots: {
        trigger: () => h("button", { type: "button" }, "Open"),
        default: () => [
          h("anga-menu-item", { value: "a" }, () => "Alpha"),
          h("anga-menu-item", { value: "b" }, () => "Beta"),
          h("anga-menu-item", { value: "c", disabled: true }, () => "Gamma"),
        ],
      },
    });
  });

  it("anga-tooltip behaves per spec", async () => {
    await conform<AngaTooltip>(tooltipSpec, "anga-tooltip", Tooltip, {
      props: { content: "Deletes the project" },
      slots: { default: () => h("button", { type: "button" }, "Delete") },
    });
  });
});
