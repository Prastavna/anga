import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  Attachment,
  Button,
  Bubble,
  Checkbox,
  CheckboxGroup,
  CodeBlock,
  Combobox,
  Dialog,
  Disclosure,
  ErrorSummary,
  Input,
  Marker,
  Menu,
  Message,
  MessageItem,
  MessageScroller,
  Popover,
  Progress,
  PromptInput,
  RadioGroup,
  Select,
  Spinner,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
  Trace,
  TraceItem,
} from "../src/vue/index.ts";
import type { AngaAttachment } from "../src/web/attachment/element.ts";
import type { AngaButton } from "../src/web/button/element.ts";
import type { AngaBubble } from "../src/web/bubble/element.ts";
import type { AngaCheckbox } from "../src/web/checkbox/element.ts";
import type { AngaCheckboxGroup } from "../src/web/checkbox-group/element.ts";
import type { AngaCodeBlock } from "../src/web/code-block/element.ts";
import type { AngaCombobox } from "../src/web/combobox/element.ts";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaDisclosure } from "../src/web/disclosure/element.ts";
import type { AngaErrorSummary } from "../src/web/error-summary/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaMenu } from "../src/web/menu/element.ts";
import type { AngaMarker } from "../src/web/marker/element.ts";
import type { AngaMessage } from "../src/web/message/element.ts";
import type { AngaMessageScroller } from "../src/web/message-scroller/element.ts";
import type { AngaPopover } from "../src/web/popover/element.ts";
import type { AngaProgress } from "../src/web/progress/element.ts";
import type { AngaPromptInput } from "../src/web/prompt-input/element.ts";
import type { AngaRadioGroup } from "../src/web/radio-group/element.ts";
import type { AngaSelect } from "../src/web/select/element.ts";
import type { AngaSpinner } from "../src/web/spinner/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";
import type { AngaTextarea } from "../src/web/textarea/element.ts";
import type { AngaTooltip } from "../src/web/tooltip/element.ts";
import type { AngaTrace } from "../src/web/trace/element.ts";
import type { AngaTraceItem } from "../src/web/trace-item/element.ts";
import {
  attachmentSpec,
  buttonSpec,
  bubbleSpec,
  checkboxGroupSpec,
  checkboxSpec,
  codeBlockSpec,
  comboboxSpec,
  dialogSpec,
  disclosureSpec,
  errorSummarySpec,
  inputSpec,
  markerSpec,
  menuSpec,
  messageScrollerSpec,
  messageSpec,
  popoverSpec,
  progressSpec,
  promptInputSpec,
  radioGroupSpec,
  selectSpec,
  spinnerSpec,
  switchSpec,
  tabsDataSpec,
  tabsSpec,
  textareaSpec,
  tooltipSpec,
  traceItemSpec,
  traceSpec,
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

  it("anga-button behaves per spec", async () => {
    await conform<AngaButton>(buttonSpec, "anga-button", Button, {
      slots: { default: () => "Save" },
    });
  });

  it("anga-textarea behaves per spec", async () => {
    await conform<AngaTextarea>(textareaSpec, "anga-textarea", Textarea, {
      props: { label: "Notes", hint: "Markdown is fine.", error: "Too short", required: true },
    });
  });

  it("anga-select behaves per spec", async () => {
    await conform<AngaSelect>(selectSpec, "anga-select", Select, {
      props: { label: "Country", hint: "Where you live", error: "Choose one" },
    });
  });

  it("anga-checkbox behaves per spec", async () => {
    await conform<AngaCheckbox>(checkboxSpec, "anga-checkbox", Checkbox, {
      props: { label: "Email alerts", hint: "At most one per day" },
    });
  });

  it("anga-radio-group behaves per spec", async () => {
    await conform<AngaRadioGroup>(radioGroupSpec, "anga-radio-group", RadioGroup, {
      props: { label: "Plan", hint: "Change any time", error: "Pick a plan" },
    });
  });

  it("anga-checkbox-group behaves per spec", async () => {
    await conform<AngaCheckboxGroup>(checkboxGroupSpec, "anga-checkbox-group", CheckboxGroup, {
      props: { label: "Topics", hint: "Pick any", error: "Pick one" },
    });
  });

  it("supports v-model on anga-checkbox-group", async () => {
    const wrapper = mount(CheckboxGroup, {
      attachTo: document.body,
      props: {
        label: "Topics",
        options: [
          { value: "email", label: "Email" },
          { value: "sms", label: "SMS" },
        ],
        modelValue: ["sms"],
      },
    });
    active = wrapper;
    const element = wrapper.element as AngaCheckboxGroup;
    await flush(element)();
    expect(element.value).toEqual(["sms"]);

    element.shadowRoot!.querySelector<HTMLInputElement>('input[value="email"]')!.click();
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["email", "sms"]]);
  });

  it("supports v-model on anga-select", async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        label: "Country",
        options: [
          { value: "in", label: "India" },
          { value: "us", label: "United States" },
        ],
        modelValue: "us",
      },
    });
    active = wrapper;
    const element = wrapper.element as AngaSelect;
    await flush(element)();
    expect(element.value).toBe("us");

    const control = element.shadowRoot!.querySelector("select")!;
    control.value = "in";
    control.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["in"]);
  });

  it("supports v-model on anga-checkbox", async () => {
    const wrapper = mount(Checkbox, {
      attachTo: document.body,
      props: { label: "Email alerts", modelValue: true },
    });
    active = wrapper;
    const element = wrapper.element as AngaCheckbox;
    await flush(element)();
    expect(element.checked).toBe(true);

    const control = element.shadowRoot!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    control.click();
    await flush(element)();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([false]);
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

  it("anga-error-summary behaves per spec", async () => {
    await conform<AngaErrorSummary>(errorSummarySpec, "anga-error-summary", ErrorSummary, {
      props: { heading: "Check these fields" },
    });
  });

  it("anga-message-scroller behaves per spec", async () => {
    await conform<AngaMessageScroller>(
      messageScrollerSpec,
      "anga-message-scroller",
      MessageScroller,
      {
        props: { label: "Conversation" },
        slots: {
          default: () => [
            h(MessageItem, { messageId: "m1", scrollAnchor: true }, () => "Hello"),
            h(MessageItem, { messageId: "m2" }, () => "World"),
          ],
        },
      },
    );
  });

  it("anga-spinner behaves per spec", async () => {
    await conform<AngaSpinner>(spinnerSpec, "anga-spinner", Spinner, {});
  });

  it("anga-message behaves per spec", async () => {
    await conform<AngaMessage>(messageSpec, "anga-message", Message, {
      slots: {
        default: () => h(Bubble, {}, () => h("p", "Hello")),
      },
    });
  });

  it("anga-bubble behaves per spec", async () => {
    await conform<AngaBubble>(bubbleSpec, "anga-bubble", Bubble, {
      slots: { default: () => h("p", "Hello") },
    });
  });

  it("anga-marker behaves per spec", async () => {
    await conform<AngaMarker>(markerSpec, "anga-marker", Marker, {
      slots: { default: () => "Thinking" },
    });
  });

  it("anga-prompt-input behaves per spec", async () => {
    await conform<AngaPromptInput>(promptInputSpec, "anga-prompt-input", PromptInput, {
      props: { label: "Message" },
    });
  });

  it("anga-attachment behaves per spec", async () => {
    await conform<AngaAttachment>(attachmentSpec, "anga-attachment", Attachment, {
      props: { name: "brief.pdf" },
    });
  });

  it("anga-disclosure behaves per spec", async () => {
    await conform<AngaDisclosure>(disclosureSpec, "anga-disclosure", Disclosure, {
      props: { summary: "Details" },
    });
  });

  it("anga-progress behaves per spec", async () => {
    await conform<AngaProgress>(progressSpec, "anga-progress", Progress, {
      props: { label: "Uploading" },
    });
  });

  it("anga-popover behaves per spec", async () => {
    await conform<AngaPopover>(popoverSpec, "anga-popover", Popover, {
      props: { label: "Citation" },
      slots: {
        trigger: () => h("button", { type: "button" }, "Open"),
        default: () => h("p", "Source"),
      },
    });
  });

  it("anga-code-block behaves per spec", async () => {
    await conform<AngaCodeBlock>(codeBlockSpec, "anga-code-block", CodeBlock, {});
  });

  it("anga-trace behaves per spec", async () => {
    await conform<AngaTrace>(traceSpec, "anga-trace", Trace, {
      props: { label: "Agent trace" },
      slots: {
        default: () =>
          h(
            TraceItem,
            { title: "Search", status: "running", duration: "1.2s" },
            () => "Read three files",
          ),
      },
    });
  });

  it("anga-trace-item behaves per spec", async () => {
    await conform<AngaTraceItem>(traceItemSpec, "anga-trace-item", TraceItem, {
      props: { title: "Search", status: "running", duration: "1.2s" },
      slots: { default: () => "Read three files" },
    });
  });
});
