import { expect } from "vite-plus/test";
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
import type { AngaMenuItem } from "../src/web/menu/item-element.ts";
import type { AngaMessage } from "../src/web/message/element.ts";
import type { AngaMessageItem } from "../src/web/message-scroller/item-element.ts";
import type { AngaMessageScroller } from "../src/web/message-scroller/element.ts";
import type { AngaPopover } from "../src/web/popover/element.ts";
import type { AngaProgress } from "../src/web/progress/element.ts";
import type { AngaPromptInput } from "../src/web/prompt-input/element.ts";
import type { AngaRadioGroup } from "../src/web/radio-group/element.ts";
import type { AngaSelect } from "../src/web/select/element.ts";
import type { AngaSpinner } from "../src/web/spinner/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTab } from "../src/web/tabs/tab-element.ts";
import type { AngaTabPanel } from "../src/web/tabs/panel-element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";
import type { AngaTextarea } from "../src/web/textarea/element.ts";
import type { AngaTooltip } from "../src/web/tooltip/element.ts";
import type { AngaTrace } from "../src/web/trace/element.ts";
import type { AngaTraceItem } from "../src/web/trace-item/element.ts";

export type Flush = () => Promise<void>;

export interface Spec<T extends HTMLElement> {
  name: string;
  /** Assumes the element is already rendered and mounted in the document. */
  run: (el: T, flush: Flush) => Promise<void>;
}

const shadowOf = (el: HTMLElement): ShadowRoot => {
  const root = el.shadowRoot;
  if (!root) throw new Error(`${el.localName} has no shadow root`);
  return root;
};

const keydown = (target: Element, key: string): void => {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true }),
  );
};

/* -------------------------------------------------------------------------- */
/* Button                                                                      */
/* -------------------------------------------------------------------------- */

export const buttonSpec: Spec<AngaButton> = {
  name: "anga-button",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const button = shadow.querySelector<HTMLButtonElement>("button");
    expect(button).toBeTruthy();
    expect(button!.type).toBe("button");
    expect(button!.disabled).toBe(false);
    expect(el.variant).toBe("primary");
    expect(el.size).toBe("md");

    // Host ARIA reaches the native button, which is what AT sees.
    el.setAttribute("aria-label", "Save project");
    el.setAttribute("aria-expanded", "false");
    await flush();
    expect(button!.getAttribute("aria-label")).toBe("Save project");
    expect(button!.getAttribute("aria-expanded")).toBe("false");

    // The native click bubbles out of the shadow root.
    let clicks = 0;
    el.addEventListener("click", () => {
      clicks += 1;
    });
    let focuses = 0;
    el.addEventListener("focus", () => {
      focuses += 1;
    });
    button!.click();
    await flush();
    expect(clicks).toBe(1);

    // Focus and blur are re-dispatched from the host so consumers can listen.
    button!.focus();
    await flush();
    expect(focuses).toBe(1);
    button!.blur();
    await flush();

    el.disabled = true;
    await flush();
    expect(button!.disabled).toBe(true);
    button!.click();
    await flush();
    expect(clicks).toBe(1);

    el.disabled = false;
    el.loading = true;
    await flush();
    expect(button!.disabled).toBe(true);
    expect(button!.getAttribute("aria-busy")).toBe("true");
    expect(shadow.querySelector('[part="spinner"]')).toBeTruthy();
    button!.click();
    await flush();
    expect(clicks).toBe(1);

    el.loading = false;
    await flush();
    expect(button!.getAttribute("aria-busy")).toBeNull();
    expect(button!.disabled).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Input                                                                       */
/* -------------------------------------------------------------------------- */

export const inputSpec: Spec<AngaInput> = {
  name: "anga-input",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const control = shadow.querySelector("input");
    const label = shadow.querySelector("label");
    expect(control).toBeTruthy();
    expect(label).toBeTruthy();

    // The label is a real <label> in the same tree as the input.
    expect(label!.getAttribute("for")).toBe(control!.id);

    // Hint and error are wired through aria-describedby.
    const describedBy = control!.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain(`${control!.id}-hint`);
    expect(describedBy).toContain(`${control!.id}-error`);
    expect(control!.getAttribute("aria-invalid")).toBe("true");

    // Typing updates the property and emits a composed event with detail.
    const details: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      details.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    control!.value = "ada";
    control!.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush();
    expect(el.value).toBe("ada");
    expect(details.at(-1)).toEqual({ value: "ada" });

    // Required + empty is invalid through ElementInternals.
    el.value = "";
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Textarea                                                                    */
/* -------------------------------------------------------------------------- */

export const textareaSpec: Spec<AngaTextarea> = {
  name: "anga-textarea",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const control = shadow.querySelector("textarea");
    const label = shadow.querySelector("label");
    expect(control).toBeTruthy();
    expect(label).toBeTruthy();

    // The label is a real <label> in the same tree as the textarea.
    expect(label!.getAttribute("for")).toBe(control!.id);
    expect(control!.getAttribute("rows")).toBe("3");

    // Hint and error are wired through aria-describedby.
    const describedBy = (control!.getAttribute("aria-describedby") ?? "").split(" ");
    expect(describedBy).toContain(`${control!.id}-hint`);
    expect(describedBy).toContain(`${control!.id}-error`);
    expect(control!.getAttribute("aria-invalid")).toBe("true");

    const inputs: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    control!.value = "line one\nline two";
    control!.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush();
    expect(el.value).toBe("line one\nline two");
    expect(inputs.at(-1)).toEqual({ value: "line one\nline two" });

    control!.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await flush();
    expect(changes.at(-1)).toEqual({ value: "line one\nline two" });

    // Required + empty is invalid through ElementInternals.
    el.value = "";
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Select                                                                      */
/* -------------------------------------------------------------------------- */

export const selectSpec: Spec<AngaSelect> = {
  name: "anga-select",
  async run(el, flush) {
    el.options = [
      { value: "in", label: "India" },
      { value: "us", label: "United States" },
      { value: "xx", label: "Nowhere", disabled: true },
    ];
    el.placeholder = "Choose a country";
    el.value = "";
    await flush();

    const shadow = shadowOf(el);
    const control = shadow.querySelector<HTMLSelectElement>("select");
    const label = shadow.querySelector("label");
    expect(control).toBeTruthy();
    expect(label!.getAttribute("for")).toBe(control!.id);

    // The placeholder is a disabled first option; the real options follow.
    expect(control!.options).toHaveLength(4);
    expect(control!.options[0]!.textContent?.trim()).toBe("Choose a country");
    expect(control!.options[0]!.disabled).toBe(true);
    expect(control!.value).toBe("");

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    control!.value = "us";
    control!.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    await flush();
    expect(el.value).toBe("us");
    expect(control!.value).toBe("us");
    expect(changes.at(-1)).toEqual({ value: "us" });

    // Without a placeholder the first enabled option is the default, matching
    // a native select.
    el.placeholder = "";
    el.value = "";
    await flush();
    expect(el.value).toBe("in");
    expect(control!.value).toBe("in");

    // Required with the placeholder still selected is invalid.
    el.placeholder = "Choose a country";
    el.value = "";
    el.required = true;
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Checkbox                                                                    */
/* -------------------------------------------------------------------------- */

export const checkboxSpec: Spec<AngaCheckbox> = {
  name: "anga-checkbox",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const control = shadow.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(control).toBeTruthy();
    expect(control!.checked).toBeFalsy();
    expect(control!.indeterminate).toBe(false);

    // The indeterminate state lives on the native control, where assistive
    // technology exposes it as mixed.
    el.indeterminate = true;
    await flush();
    expect(control!.indeterminate).toBe(true);
    el.indeterminate = false;
    await flush();
    expect(control!.indeterminate).toBe(false);

    const changes: Array<{ checked: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ checked: boolean }>).detail),
    );

    control!.click();
    await flush();
    expect(el.checked).toBe(true);
    expect(el.hasAttribute("checked")).toBe(true);
    expect(changes.at(-1)).toEqual({ checked: true });

    control!.click();
    await flush();
    expect(el.checked).toBe(false);
    expect(changes.at(-1)).toEqual({ checked: false });

    // Required + unchecked is invalid through ElementInternals.
    el.required = true;
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Checkbox group                                                              */
/* -------------------------------------------------------------------------- */

export const checkboxGroupSpec: Spec<AngaCheckboxGroup> = {
  name: "anga-checkbox-group",
  async run(el, flush) {
    el.options = [
      { value: "email", label: "Email", description: "At most one per day" },
      { value: "sms", label: "SMS" },
      { value: "post", label: "Post", disabled: true },
    ];
    el.value = [];
    await flush();

    const shadow = shadowOf(el);
    const group = shadow.querySelector('[role="group"]');
    expect(group).toBeTruthy();
    const boxes = Array.from(shadow.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    expect(boxes).toHaveLength(3);
    expect(boxes.map((box) => box.checked)).toEqual([false, false, false]);
    expect(boxes[2]!.disabled).toBe(true);

    const changes: Array<{ value: string[] }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string[] }>).detail),
    );

    boxes[1]!.click();
    await flush();
    expect(el.value).toEqual(["sms"]);
    expect(boxes[1]!.checked).toBe(true);
    expect(changes.at(-1)).toEqual({ value: ["sms"] });

    boxes[0]!.click();
    await flush();
    expect(el.value).toEqual(["email", "sms"]);
    expect(changes.at(-1)).toEqual({ value: ["email", "sms"] });

    boxes[1]!.click();
    await flush();
    expect(el.value).toEqual(["email"]);

    // A programmatic value checks the matching box and clears the rest.
    el.value = ["sms"];
    await flush();
    expect(boxes[0]!.checked).toBe(false);
    expect(boxes[1]!.checked).toBe(true);

    // Required means at least one, which a native checkbox cannot express.
    el.value = [];
    el.required = true;
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Radio group                                                                 */
/* -------------------------------------------------------------------------- */

export const radioGroupSpec: Spec<AngaRadioGroup> = {
  name: "anga-radio-group",
  async run(el, flush) {
    el.options = [
      { value: "starter", label: "Starter", description: "Free forever" },
      { value: "pro", label: "Pro" },
      { value: "enterprise", label: "Enterprise", disabled: true },
    ];
    el.value = "";
    await flush();

    const shadow = shadowOf(el);
    const group = shadow.querySelector('[role="radiogroup"]');
    expect(group).toBeTruthy();
    const radios = Array.from(shadow.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    expect(radios).toHaveLength(3);
    expect(radios.map((radio) => radio.checked)).toEqual([false, false, false]);
    expect(radios[2]!.disabled).toBe(true);

    // Every radio shares one native group name, which is what enables the
    // browser's arrow-key selection.
    expect(new Set(radios.map((radio) => radio.name)).size).toBe(1);

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    radios[1]!.click();
    await flush();
    expect(el.value).toBe("pro");
    expect(radios[1]!.checked).toBe(true);
    expect(radios[0]!.checked).toBe(false);
    expect(changes.at(-1)).toEqual({ value: "pro" });

    // A programmatic value selects the matching radio.
    el.value = "starter";
    await flush();
    expect(radios[0]!.checked).toBe(true);
    expect(radios[1]!.checked).toBe(false);

    // Required + empty is invalid through ElementInternals.
    el.value = "";
    el.required = true;
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Switch                                                                      */
/* -------------------------------------------------------------------------- */

export const switchSpec: Spec<AngaSwitch> = {
  name: "anga-switch",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const control = shadow.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(control).toBeTruthy();
    expect(control!.getAttribute("role")).toBe("switch");
    expect(control!.checked).toBeFalsy();

    const changes: Array<{ checked: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ checked: boolean }>).detail),
    );

    control!.click();
    await flush();
    expect(el.checked).toBe(true);
    expect(changes.at(-1)).toEqual({ checked: true });

    control!.click();
    await flush();
    expect(el.checked).toBe(false);
    expect(changes.at(-1)).toEqual({ checked: false });
  },
};

/* -------------------------------------------------------------------------- */
/* Error summary                                                               */
/* -------------------------------------------------------------------------- */

export const errorSummarySpec: Spec<AngaErrorSummary> = {
  name: "anga-error-summary",
  async run(el, flush) {
    const shadow = shadowOf(el);
    expect(shadow.querySelector('[role="alert"]')).toBeNull();

    const target = document.createElement("button");
    target.textContent = "Email field";
    document.body.append(target);

    el.heading = "Check these fields";
    el.errors = [{ label: "Email", message: "Enter an email", element: target }];
    await flush();

    const alert = shadow.querySelector('[role="alert"]');
    expect(alert).toBeTruthy();
    expect(alert!.getAttribute("tabindex")).toBe("-1");
    expect(alert!.textContent).toContain("Check these fields");
    expect(alert!.textContent).toContain("Email");
    expect(alert!.textContent).toContain("Enter an email");

    // The summary itself can be focused after a failed submit. Focus lands on
    // the host from the document's point of view; the inner panel is what the
    // shadow root marks as active.
    el.focus();
    expect(document.activeElement).toBe(el);
    expect(shadow.activeElement).toBe(alert);

    // Activating an entry moves focus to the control that failed.
    shadow.querySelector<HTMLButtonElement>('[part="link"]')!.click();
    await flush();
    expect(document.activeElement).toBe(target);

    el.errors = [];
    await flush();
    expect(shadow.querySelector('[role="alert"]')).toBeNull();
    target.remove();
  },
};

/* -------------------------------------------------------------------------- */
/* Tabs                                                                        */
/* -------------------------------------------------------------------------- */

export const tabsSpec: Spec<AngaTabs> = {
  name: "anga-tabs",
  async run(el, flush) {
    const tabs = Array.from(el.querySelectorAll<AngaTab>("anga-tab"));
    const panels = Array.from(el.querySelectorAll<AngaTabPanel>("anga-tab-panel"));
    expect(tabs).toHaveLength(3);
    expect(panels).toHaveLength(3);

    const tablist = shadowOf(el).querySelector('[role="tablist"]');
    expect(tablist).toBeTruthy();

    // Roving tabindex: exactly one tab is in the tab sequence.
    await flush();
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);

    // Every tab controls a panel, and every panel is labelled by its tab.
    tabs.forEach((tab, index) => {
      expect(tab.getAttribute("aria-controls")).toBe(panels[index]!.id);
      expect(panels[index]!.getAttribute("aria-labelledby")).toBe(tab.id);
      expect(panels[index]!.hidden).toBe(index !== 0);
      expect(panels[index]!.hasAttribute("data-anga-active")).toBe(index === 0);
    });

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    // Automatic activation moves selection and focus with arrow keys.
    tabs[0]!.focus();
    keydown(tabs[0]!, "ArrowRight");
    await flush();
    expect(el.value).toBe("two");
    expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs[1]);

    keydown(tabs[1]!, "End");
    await flush();
    expect(el.value).toBe("three");

    keydown(tabs[2]!, "Home");
    await flush();
    expect(el.value).toBe("one");

    // Wrap-around in both directions.
    keydown(tabs[0]!, "ArrowLeft");
    await flush();
    expect(el.value).toBe("three");

    // Clicking selects.
    tabs[1]!.click();
    await flush();
    expect(el.value).toBe("two");
    expect(changes.map((change) => change.value)).toContain("two");

    // Disabled tabs are skipped.
    const disabled = document.createElement("anga-tab") as AngaTab;
    disabled.textContent = "Disabled";
    disabled.panel = "disabled";
    disabled.disabled = true;
    el.append(disabled);
    await flush();
    tabs[1]!.focus();
    keydown(tabs[1]!, "ArrowRight");
    await flush();
    expect(el.value).toBe("three");
  },
};

/* -------------------------------------------------------------------------- */
/* Combobox                                                                    */
/* -------------------------------------------------------------------------- */

export const comboboxSpec: Spec<AngaCombobox> = {
  name: "anga-combobox",
  async run(el, flush) {
    el.options = [
      { value: "bei", label: "Beijing" },
      { value: "sha", label: "Shanghai" },
      { value: "shen", label: "Shenzhen", disabled: true },
    ];
    await flush();

    const shadow = shadowOf(el);
    const input = shadow.querySelector("input");
    expect(input).toBeTruthy();
    expect(input!.getAttribute("role")).toBe("combobox");
    expect(input!.getAttribute("aria-expanded")).toBe("false");
    expect(input!.getAttribute("aria-autocomplete")).toBe("list");

    const listbox = shadow.querySelector('[role="listbox"]');
    expect(listbox).toBeTruthy();
    expect(input!.getAttribute("aria-controls")).toBe(listbox!.id);

    // Opening with ArrowDown highlights the first enabled option, and the id
    // resolves inside the same shadow root (the reason options are data).
    keydown(input!, "ArrowDown");
    await flush();
    expect(el.open).toBe(true);
    expect(input!.getAttribute("aria-expanded")).toBe("true");

    const activeOption = (): Element | null => {
      const id = input!.getAttribute("aria-activedescendant");
      return id ? shadow.querySelector(`[id="${id}"]`) : null;
    };
    expect(activeOption()?.textContent).toContain("Beijing");

    // Disabled options are skipped, with wrap-around.
    keydown(input!, "ArrowDown");
    await flush();
    expect(activeOption()?.textContent).toContain("Shanghai");
    keydown(input!, "ArrowDown");
    await flush();
    expect(activeOption()?.textContent).toContain("Beijing");

    // Typing filters by label.
    input!.value = "sha";
    input!.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush();
    const options = shadow.querySelectorAll('[role="option"]');
    expect(options).toHaveLength(1);
    expect(options[0]!.textContent).toContain("Shanghai");

    // Enter selects, closes and shows the selected label.
    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    keydown(input!, "Enter");
    await flush();
    expect(el.value).toBe("sha");
    expect(changes.at(-1)).toEqual({ value: "sha" });
    expect(el.open).toBe(false);
    expect(input!.value).toBe("Shanghai");

    // No matches is announced, and Escape restores the selected label.
    input!.value = "zzz";
    input!.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush();
    expect(shadow.querySelector(".empty")?.textContent).toContain("No matches");
    keydown(input!, "Escape");
    await flush();
    expect(el.open).toBe(false);
    expect(input!.value).toBe("Shanghai");

    // Blurring on an exact label commits that option instead of discarding it.
    input!.value = "Shanghai";
    input!.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush();
    input!.blur();
    await flush();
    expect(el.value).toBe("sha");

    // Required + empty is invalid through ElementInternals.
    el.value = "";
    el.required = true;
    await flush();
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);

    // The native change on blur must not leak as a detail-less duplicate.
    const detailLess: unknown[] = [];
    el.addEventListener("change", (event) => {
      if (!(event as CustomEvent).detail) detailLess.push(true);
    });
    input!.blur();
    await flush();
    expect(detailLess).toEqual([]);
  },
};

/* -------------------------------------------------------------------------- */
/* Tabs, data-driven                                                           */
/* -------------------------------------------------------------------------- */

export const tabsDataSpec: Spec<AngaTabs> = {
  name: "anga-tabs (data-driven)",
  async run(el, flush) {
    el.tabs = [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    await flush();

    const rendered = Array.from(el.querySelectorAll<AngaTab>("anga-tab"));
    expect(rendered).toHaveLength(3);
    expect(rendered.map((tab) => tab.textContent?.trim())).toEqual(["One", "Two", "Three"]);
    expect(rendered.map((tab) => tab.panel)).toEqual(["one", "two", "three"]);

    // Shrinking the array removes the extra tab; growing it adds one back.
    el.tabs = el.tabs.slice(0, 2);
    await flush();
    expect(el.querySelectorAll("anga-tab")).toHaveLength(2);
    el.tabs = [...el.tabs, { value: "three", label: "Three" }];
    await flush();
    expect(el.querySelectorAll("anga-tab")).toHaveLength(3);

    // Everything else is the same component contract.
    await tabsSpec.run(el, flush);
  },
};

/* -------------------------------------------------------------------------- */
/* Dialog                                                                      */
/* -------------------------------------------------------------------------- */

export const dialogSpec: Spec<AngaDialog> = {
  name: "anga-dialog",
  async run(el, flush) {
    const dialog = shadowOf(el).querySelector("dialog");
    expect(dialog).toBeTruthy();

    await flush();
    expect(dialog!.open).toBe(true);
    // The accessible name is a plain string derived from the slotted title.
    expect(dialog!.getAttribute("aria-label")).toBe("Delete project");

    // Modal dialogs lock page scroll while open.
    expect(document.documentElement.style.overflow).toBe("hidden");

    const closes: unknown[] = [];
    el.addEventListener("close", (event) => closes.push((event as CustomEvent).detail));

    el.close();
    await flush();
    expect(el.open).toBe(false);
    expect(dialog!.open).toBe(false);
    expect(closes).toHaveLength(1);
    expect(document.documentElement.style.overflow).not.toBe("hidden");

    // A non-closable dialog must keep the cancel event from closing it.
    el.closable = false;
    el.open = true;
    await flush();
    const cancel = new Event("cancel", { cancelable: true });
    dialog!.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog!.open).toBe(true);

    el.closable = true;
    el.close();
    await flush();
  },
};

/* -------------------------------------------------------------------------- */
/* Menu                                                                        */
/* -------------------------------------------------------------------------- */

export const menuSpec: Spec<AngaMenu> = {
  name: "anga-menu",
  async run(el, flush) {
    const trigger = el.querySelector<HTMLButtonElement>('[slot="trigger"]');
    const items = Array.from(el.querySelectorAll<AngaMenuItem>("anga-menu-item"));
    expect(trigger).toBeTruthy();
    expect(items).toHaveLength(3);

    // The trigger is wired, and the panel is modal-free.
    expect(trigger!.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger!.getAttribute("aria-expanded")).toBe("false");

    const selected: Array<{ value: string }> = [];
    el.addEventListener("select", (event) =>
      selected.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    trigger!.click();
    await flush();
    expect(el.open).toBe(true);
    expect(trigger!.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(items[0]);

    // Roving focus skips the disabled third item and wraps.
    keydown(items[0]!, "ArrowDown");
    await flush();
    expect(document.activeElement).toBe(items[1]);
    keydown(items[1]!, "ArrowDown");
    await flush();
    expect(document.activeElement).toBe(items[0]);
    keydown(items[0]!, "ArrowUp");
    await flush();
    expect(document.activeElement).toBe(items[1]);

    keydown(items[1]!, "Enter");
    await flush();
    expect(selected.at(-1)).toEqual({ value: "b" });
    expect(el.open).toBe(false);
    expect(trigger!.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);

    // ArrowDown on the trigger opens and focuses the first item.
    keydown(trigger!, "ArrowDown");
    await flush();
    expect(el.open).toBe(true);
    expect(document.activeElement).toBe(items[0]);

    // Escape closes and restores focus.
    keydown(items[0]!, "Escape");
    await flush();
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(trigger);

    // A disabled item is inert.
    trigger!.click();
    await flush();
    items[2]!.click();
    await flush();
    expect(el.open).toBe(true);
    expect(selected).toHaveLength(1);

    // Clicking an enabled item selects and closes.
    items[0]!.click();
    await flush();
    expect(selected.at(-1)).toEqual({ value: "a" });
    expect(el.open).toBe(false);

    // A pointerdown outside closes the menu.
    trigger!.click();
    await flush();
    document.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await flush();
    expect(el.open).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Tooltip                                                                     */
/* -------------------------------------------------------------------------- */

export const tooltipSpec: Spec<AngaTooltip> = {
  name: "anga-tooltip",
  async run(el, flush) {
    el.delay = 0;
    await flush();

    const trigger = el.querySelector("button");
    const bubble = shadowOf(el).querySelector('[role="tooltip"]');
    expect(trigger).toBeTruthy();
    expect(bubble).toBeTruthy();

    // The trigger is described from the same light-DOM tree, not a shadow id.
    const describedBy = (trigger!.getAttribute("aria-describedby") ?? "").split(/\s+/);
    const description = describedBy
      .map((id) => el.querySelector<HTMLElement>(`#${id}`))
      .find((node) => node?.hasAttribute("data-anga-tooltip-description"));
    expect(description?.textContent).toBe("Deletes the project");
    expect(describedBy).not.toContain(bubble!.id);

    trigger!.dispatchEvent(new FocusEvent("focus"));
    await flush();
    expect(el.open).toBe(true);

    keydown(trigger!, "Escape");
    await flush();
    expect(el.open).toBe(false);

    // Hover (delay 0) shows, leaving hides.
    trigger!.dispatchEvent(new Event("pointerenter"));
    await flush();
    expect(el.open).toBe(true);
    trigger!.dispatchEvent(new Event("pointerleave"));
    await flush();
    expect(el.open).toBe(false);

    // Disabled tooltips never show and do not describe the trigger.
    el.disabled = true;
    await flush();
    trigger!.dispatchEvent(new FocusEvent("focus"));
    await flush();
    expect(el.open).toBe(false);
    expect(trigger!.getAttribute("aria-describedby")).toBeNull();
  },
};

/* -------------------------------------------------------------------------- */
/* Message scroller                                                            */
/* -------------------------------------------------------------------------- */

export const messageScrollerSpec: Spec<AngaMessageScroller> = {
  name: "anga-message-scroller",
  async run(el, flush) {
    const shadow = shadowOf(el);
    const viewport = shadow.querySelector<HTMLElement>('[part~="viewport"]');
    const content = shadow.querySelector<HTMLElement>('[part~="content"]');
    const button = shadow.querySelector<HTMLButtonElement>('[part~="button"]');
    expect(viewport).toBeTruthy();
    expect(content).toBeTruthy();
    expect(button).toBeTruthy();

    // The viewport is a labelled, keyboard-focusable region; the transcript is
    // a log so new rows are announced without reading every streamed token.
    expect(viewport!.getAttribute("role")).toBe("region");
    expect(viewport!.getAttribute("aria-label")).toBe("Conversation");
    expect(viewport!.getAttribute("tabindex")).toBe("0");
    expect(content!.getAttribute("role")).toBe("log");
    expect(content!.getAttribute("aria-relevant")).toBe("additions");

    const items = Array.from(el.querySelectorAll<AngaMessageItem>("anga-message-item"));
    expect(items).toHaveLength(2);
    expect(items[0]!.messageId).toBe("m1");
    expect(items[0]!.scrollAnchor).toBe(true);
    expect(items[1]!.scrollAnchor).toBe(false);

    // The opening position has been applied, so the pending marker is gone.
    await flush();
    expect(el.hasAttribute("data-pending-scroll")).toBe(false);
    expect(viewport!.hasAttribute("data-pending-scroll")).toBe(false);

    // busy is forwarded to the live region.
    el.busy = true;
    await flush();
    expect(content!.getAttribute("aria-busy")).toBe("true");
    el.busy = false;
    await flush();
    expect(content!.getAttribute("aria-busy")).toBeNull();

    // The public commands are present; an unknown id is reported rather than
    // guessed at, and the scroll state is a pair of booleans.
    expect(el.scrollToMessage("m2")).toBe(true);
    expect(el.scrollToMessage("missing")).toBe(false);
    expect(el.getScrollable()).toEqual({ start: expect.any(Boolean), end: expect.any(Boolean) });
    el.scrollToStart();
    el.scrollToEnd();
    await flush();

    // A custom button replaces the built-in control.
    const custom = document.createElement("button");
    custom.slot = "button";
    custom.textContent = "Jump";
    el.append(custom);
    await flush();
    expect(shadow.querySelector('[part~="button"]')).toBeNull();
  },
};

/* -------------------------------------------------------------------------- */
/* Spinner                                                                     */
/* -------------------------------------------------------------------------- */

export const spinnerSpec: Spec<AngaSpinner> = {
  name: "anga-spinner",
  async run(el, flush) {
    const spinner = shadowOf(el).querySelector('[part~="spinner"]');
    expect(spinner).toBeTruthy();
    expect(el.size).toBe("md");
    expect(spinner!.getAttribute("aria-hidden")).toBe("true");
    expect(spinner!.getAttribute("role")).toBeNull();

    el.size = "sm";
    el.label = "Loading";
    await flush();
    expect(el.getAttribute("size")).toBe("sm");
    expect(spinner!.getAttribute("role")).toBe("status");
    expect(spinner!.getAttribute("aria-label")).toBe("Loading");
    expect(spinner!.hasAttribute("aria-hidden")).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Message                                                                     */
/* -------------------------------------------------------------------------- */

export const messageSpec: Spec<AngaMessage> = {
  name: "anga-message",
  async run(el, flush) {
    el.align = "end";
    el.name = "Ada Lovelace";
    el.time = "10:02";
    el.status = "Delivered";
    el.avatarSrc = "/ada.png";
    el.avatarAlt = "Ada";
    await flush();

    const shadow = shadowOf(el);
    expect(el.getAttribute("align")).toBe("end");
    expect(shadow.querySelector('[part~="row"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="avatar"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="header"]')?.textContent).toContain("Ada Lovelace");
    expect(shadow.querySelector('[part~="header"]')?.textContent).toContain("10:02");
    expect(shadow.querySelector('[part~="footer"]')?.textContent).toContain("Delivered");

    const image = shadow.querySelector("img");
    expect(image?.getAttribute("src")).toBe("/ada.png");
    expect(image?.getAttribute("alt")).toBe("Ada");

    // Without an image, the sender name seeds initials.
    el.avatarSrc = "";
    el.avatarAlt = "";
    await flush();
    expect(shadow.querySelector(".avatar-fallback")?.textContent).toBe("AL");

    // Named slots take over the fallback for that part.
    const avatar = document.createElement("span");
    avatar.slot = "avatar";
    avatar.textContent = "A";
    const footer = document.createElement("button");
    footer.type = "button";
    footer.slot = "footer";
    footer.textContent = "Copy";
    el.append(avatar, footer);
    await flush();

    expect(shadow.querySelector("img")).toBeNull();
    expect(shadow.querySelector(".avatar-fallback")).toBeNull();
    expect(shadow.querySelector('[part~="footer"]')?.hasAttribute("hidden")).toBe(false);
    expect(el.querySelector('[slot="footer"]')?.textContent).toBe("Copy");
  },
};

/* -------------------------------------------------------------------------- */
/* Bubble                                                                      */
/* -------------------------------------------------------------------------- */

export const bubbleSpec: Spec<AngaBubble> = {
  name: "anga-bubble",
  async run(el, flush) {
    el.variant = "outline";
    el.align = "end";
    await flush();

    const shadow = shadowOf(el);
    expect(el.getAttribute("variant")).toBe("outline");
    expect(el.getAttribute("align")).toBe("end");
    expect(shadow.querySelector('[part~="bubble"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="actions"]')?.hasAttribute("hidden")).toBe(true);
    expect(shadow.querySelector('[part~="reactions"]')?.hasAttribute("hidden")).toBe(true);

    const actions = document.createElement("button");
    actions.type = "button";
    actions.slot = "actions";
    actions.textContent = "Copy";
    el.append(actions);
    await flush();
    expect(shadow.querySelector('[part~="actions"]')?.hasAttribute("hidden")).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Marker                                                                      */
/* -------------------------------------------------------------------------- */

export const markerSpec: Spec<AngaMarker> = {
  name: "anga-marker",
  async run(el, flush) {
    el.variant = "status";
    el.tone = "running";
    el.live = true;
    await flush();

    const shadow = shadowOf(el);
    const marker = shadow.querySelector('[part~="marker"]');
    expect(marker).toBeTruthy();
    expect(el.getAttribute("variant")).toBe("status");
    expect(el.getAttribute("tone")).toBe("running");
    expect(el.hasAttribute("live")).toBe(true);
    expect(marker!.getAttribute("role")).toBe("status");
    expect(marker!.getAttribute("aria-live")).toBe("polite");
    expect(shadow.querySelector('[part~="line"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="icon"]')?.hasAttribute("hidden")).toBe(true);

    const icon = document.createElement("anga-spinner");
    icon.slot = "icon";
    el.append(icon);
    await flush();
    expect(shadow.querySelector('[part~="icon"]')?.hasAttribute("hidden")).toBe(false);

    el.live = false;
    el.variant = "separator";
    await flush();
    expect(marker!.getAttribute("role")).toBe("separator");
    expect(marker!.hasAttribute("aria-live")).toBe(false);
  },
};

/* -------------------------------------------------------------------------- */
/* Attachment                                                                  */
/* -------------------------------------------------------------------------- */

export const attachmentSpec: Spec<AngaAttachment> = {
  name: "anga-attachment",
  async run(el, flush) {
    el.name = "brief.pdf";
    el.size = 2048;
    el.type = "application/pdf";
    el.status = "uploading";
    el.progress = 40;
    el.removable = true;
    await flush();

    const shadow = shadowOf(el);
    expect(shadow.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("brief.pdf");
    expect(shadow.querySelector('[part~="media"]')?.textContent).toContain("PDF");
    expect(shadow.querySelector('[part~="meta"]')?.textContent).toContain("brief.pdf");
    expect(shadow.querySelector('[part~="meta"]')?.textContent).toContain("2 KB");

    // Progress is an accessible value and a visible fill.
    const progress = shadow.querySelector('[part~="progress"]');
    expect(progress?.hasAttribute("hidden")).toBe(false);
    expect(progress?.getAttribute("role")).toBe("progressbar");
    expect(progress?.getAttribute("aria-valuenow")).toBe("40");
    expect(progress?.getAttribute("aria-label")).toBe("brief.pdf upload progress");
    expect(progress?.querySelector<HTMLElement>(".bar")?.style.inlineSize).toBe("40%");

    // A thumbnail replaces the badge and uses the file name as alt text.
    el.src = "/brief.png";
    await flush();
    expect(shadow.querySelector("img")?.getAttribute("src")).toBe("/brief.png");
    expect(shadow.querySelector("img")?.getAttribute("alt")).toBe("");

    const removed: Array<{ name: string }> = [];
    el.addEventListener("remove", (event) =>
      removed.push((event as unknown as CustomEvent<{ name: string }>).detail),
    );
    shadow.querySelector<HTMLButtonElement>('[part~="actions"] .remove')!.click();
    await flush();
    expect(removed.at(-1)).toEqual({ name: "brief.pdf" });

    // Error swaps in a retry action and hides the progress bar.
    el.status = "error";
    await flush();
    expect(shadow.querySelector('[part~="progress"]')?.hasAttribute("hidden")).toBe(true);
    const retried: Array<{ name: string }> = [];
    el.addEventListener("retry", (event) =>
      retried.push((event as unknown as CustomEvent<{ name: string }>).detail),
    );
    shadow.querySelector<HTMLButtonElement>('[part~="actions"] .retry')!.click();
    await flush();
    expect(retried.at(-1)).toEqual({ name: "brief.pdf" });
  },
};

/* -------------------------------------------------------------------------- */
/* Prompt input                                                                */
/* -------------------------------------------------------------------------- */

export const promptInputSpec: Spec<AngaPromptInput> = {
  name: "anga-prompt-input",
  async run(el, flush) {
    el.label = "Message";
    el.placeholder = "Ask anything";
    el.value = "Hello";
    el.maxRows = 6;
    el.accept = "image/*,.pdf";
    await flush();

    const shadow = shadowOf(el);
    const group = shadow.querySelector('[part~="group"]');
    const textarea = shadow.querySelector<HTMLTextAreaElement>("textarea");
    expect(group?.getAttribute("role")).toBe("group");
    expect(group?.getAttribute("aria-label")).toBe("Message");
    expect(group?.getAttribute("aria-busy")).toBeNull();
    expect(textarea).toBeTruthy();
    expect(textarea!.getAttribute("aria-label")).toBe("Message");
    expect(textarea!.getAttribute("rows")).toBe("1");
    expect(textarea!.getAttribute("aria-invalid")).toBeNull();
    expect(el.getAttribute("max-rows")).toBe("6");
    expect(textarea!.getAttribute("style")).toContain("max-block-size: 9em");
    expect(textarea!.value).toBe("Hello");

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    textarea!.value = "Hello there";
    textarea!.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }));
    await flush();
    expect(el.value).toBe("Hello there");
    expect(changes.at(-1)).toEqual({ value: "Hello there" });

    const submits: Array<{ text: string; files: File[] }> = [];
    el.addEventListener("submit", (event) =>
      submits.push((event as unknown as CustomEvent<{ text: string; files: File[] }>).detail),
    );

    keydown(textarea!, "Enter");
    await flush();
    expect(submits.at(-1)).toEqual({ text: "Hello there", files: [] });
    // The composer clears after a send.
    expect(el.value).toBe("");
    expect(changes.at(-1)).toEqual({ value: "" });

    // Shift+Enter is a newline, not a send.
    el.value = "Line one";
    await flush();
    textarea!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        shiftKey: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    await flush();
    expect(submits).toHaveLength(1);

    // IME composition owns Enter even without shift.
    textarea!.dispatchEvent(new Event("compositionstart", { bubbles: true, composed: true }));
    keydown(textarea!, "Enter");
    await flush();
    expect(submits).toHaveLength(1);
    textarea!.dispatchEvent(new Event("compositionend", { bubbles: true, composed: true }));

    // Streaming swaps the default control for Stop and marks the group busy.
    el.status = "streaming";
    await flush();
    expect(group?.getAttribute("aria-busy")).toBe("true");
    const button = shadow.querySelector<HTMLButtonElement>('[part~="button"]');
    expect(button?.textContent?.trim()).toBe("Stop");
    expect(button?.getAttribute("aria-label")).toBe("Stop generating");
    const stops: Array<{ value: string }> = [];
    el.addEventListener("stop", (event) =>
      stops.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    button!.click();
    await flush();
    expect(stops.at(-1)).toEqual({ value: "Line one" });

    // accept filters files; multiple allows more than one.
    el.status = "idle";
    el.value = "";
    await flush();
    const png = new File(["png"], "shot.png", { type: "image/png" });
    const txt = new File(["txt"], "notes.txt", { type: "text/plain" });
    el.addFiles([txt]);
    expect(el.files).toHaveLength(0);
    el.addFiles([png, txt]);
    expect(el.files).toHaveLength(1);
    await flush();
    expect(shadow.querySelectorAll("anga-attachment")).toHaveLength(1);

    const chip = shadow.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>(
      "anga-attachment",
    )!;
    await chip.updateComplete;
    expect(chip.getAttribute("name")).toBe("shot.png");
    expect(chip.shadowRoot?.querySelector('[part~="actions"] .remove')).toBeTruthy();

    // Removing the chip drops the file from the composer.
    chip.shadowRoot!.querySelector<HTMLButtonElement>('[part~="actions"] .remove')!.click();
    await flush();
    expect(el.files).toHaveLength(0);
    expect(shadow.querySelectorAll("anga-attachment")).toHaveLength(0);

    // A submit carries the remaining files and clears them.
    el.addFiles([png]);
    el.value = "Please review";
    await flush();
    keydown(textarea!, "Enter");
    await flush();
    const sent = submits.at(-1)!;
    expect(sent.text).toBe("Please review");
    expect(sent.files).toHaveLength(1);
    expect(sent.files[0]!.name).toBe("shot.png");
    expect(el.files).toHaveLength(0);

    // Error is exposed on the textarea and the group.
    el.status = "error";
    await flush();
    expect(textarea!.getAttribute("aria-invalid")).toBe("true");

    // Disabled closes every control.
    el.status = "idle";
    el.disabled = true;
    await flush();
    expect(textarea!.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part~="attach"]')!.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>('[part~="button"]')!.disabled).toBe(true);
    el.disabled = false;
  },
};

/* -------------------------------------------------------------------------- */
/* Disclosure                                                                  */
/* -------------------------------------------------------------------------- */

export const disclosureSpec: Spec<AngaDisclosure> = {
  name: "anga-disclosure",
  async run(el, flush) {
    el.summary = "Reasoning";
    el.variant = "bordered";
    await flush();

    const shadow = shadowOf(el);
    const details = shadow.querySelector<HTMLDetailsElement>("details");
    const summary = shadow.querySelector<HTMLElement>("summary");
    expect(details).toBeTruthy();
    expect(summary).toBeTruthy();
    expect(el.hasAttribute("open")).toBe(false);
    expect(details!.open).toBe(false);
    expect(shadow.querySelector('[part~="label"]')?.textContent).toContain("Reasoning");
    expect(shadow.querySelector('[part~="icon"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="content"]')).toBeTruthy();

    const changes: Array<{ open: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean }>).detail),
    );

    // A reader toggle arrives through the native toggle event.
    details!.open = true;
    details!.dispatchEvent(new Event("toggle"));
    await flush();
    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(changes.at(-1)).toEqual({ open: true });

    details!.open = false;
    details!.dispatchEvent(new Event("toggle"));
    await flush();
    expect(el.open).toBe(false);
    expect(changes.at(-1)).toEqual({ open: false });

    // Programmatic open changes do not emit change.
    const before = changes.length;
    el.open = true;
    await flush();
    details!.dispatchEvent(new Event("toggle"));
    await flush();
    expect(changes).toHaveLength(before);

    // Disabled leaves the tab order and blocks both activation paths.
    el.disabled = true;
    await flush();
    expect(summary!.getAttribute("aria-disabled")).toBe("true");
    expect(summary!.getAttribute("tabindex")).toBe("-1");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true });
    summary!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    summary!.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);

    el.disabled = false;
    await flush();
    expect(summary!.hasAttribute("aria-disabled")).toBe(false);
    expect(summary!.hasAttribute("tabindex")).toBe(false);

    // A summary slot replaces the prop text.
    const custom = document.createElement("strong");
    custom.slot = "summary";
    custom.textContent = "Custom trigger";
    el.append(custom);
    await flush();
    expect(el.querySelector('[slot="summary"]')?.textContent).toBe("Custom trigger");
    expect(shadow.querySelector('[part~="label"]')?.textContent).not.toContain("Reasoning");
  },
};

/* -------------------------------------------------------------------------- */
/* Progress                                                                    */
/* -------------------------------------------------------------------------- */

export const progressSpec: Spec<AngaProgress> = {
  name: "anga-progress",
  async run(el, flush) {
    el.label = "Uploading";
    el.value = 25;
    el.max = 50;
    el.valueText = "1 of 2 files";
    el.showValue = true;
    el.tone = "success";
    el.size = "lg";
    await flush();

    const shadow = shadowOf(el);
    const track = shadow.querySelector('[part~="track"]');
    const fill = shadow.querySelector<HTMLElement>('[part~="fill"]');
    expect(track).toBeTruthy();
    expect(fill).toBeTruthy();
    expect(track!.getAttribute("role")).toBe("progressbar");
    expect(track!.getAttribute("aria-label")).toBe("Uploading");
    expect(track!.getAttribute("aria-valuemin")).toBe("0");
    expect(track!.getAttribute("aria-valuemax")).toBe("50");
    expect(track!.getAttribute("aria-valuenow")).toBe("25");
    expect(track!.getAttribute("aria-valuetext")).toBe("1 of 2 files");
    expect(fill!.style.inlineSize).toBe("50%");
    expect(shadow.querySelector('[part~="value"]')?.textContent).toContain("50%");
    expect(el.getAttribute("tone")).toBe("success");
    expect(el.getAttribute("size")).toBe("lg");

    // Values clamp to the track.
    el.value = -10;
    await flush();
    expect(track!.getAttribute("aria-valuenow")).toBe("0");
    expect(fill!.style.inlineSize).toBe("0%");

    el.value = 100;
    await flush();
    expect(track!.getAttribute("aria-valuenow")).toBe("50");
    expect(fill!.style.inlineSize).toBe("100%");

    // Indeterminate omits the value and shows the sliding stripe.
    el.indeterminate = true;
    await flush();
    expect(track!.hasAttribute("aria-valuenow")).toBe(false);
    expect(track!.hasAttribute("aria-valuemax")).toBe(false);
    expect(fill!.hasAttribute("style")).toBe(false);
    expect(shadow.querySelector('[part~="value"]')?.textContent).toContain("…");

    // An unlabelled bar is decorative.
    el.indeterminate = false;
    el.label = "";
    await flush();
    expect(track!.hasAttribute("role")).toBe(false);
    expect(track!.getAttribute("aria-hidden")).toBe("true");
  },
};

/* -------------------------------------------------------------------------- */
/* Popover                                                                     */
/* -------------------------------------------------------------------------- */

export const popoverSpec: Spec<AngaPopover> = {
  name: "anga-popover",
  async run(el, flush) {
    el.label = "Citation";
    el.panelRole = "dialog";
    await flush();

    const shadow = shadowOf(el);
    const trigger = el.querySelector<HTMLButtonElement>('[slot="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part~="panel"]')!;
    expect(trigger).toBeTruthy();
    expect(panel).toBeTruthy();
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-label")).toBe("Citation");
    expect(panel.getAttribute("popover")).toBe("manual");
    expect(panel.getAttribute("tabindex")).toBe("-1");

    const changes: Array<{ open: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean }>).detail),
    );

    trigger.click();
    await flush();
    expect(el.open).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(changes.at(-1)).toEqual({ open: true });

    // Escape closes and returns focus to the trigger.
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await flush();
    expect(el.open).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(changes.at(-1)).toEqual({ open: false });
    expect(document.activeElement).toBe(trigger);

    // Programmatic open and close do not emit change.
    const before = changes.length;
    el.open = true;
    await flush();
    expect(el.open).toBe(true);
    el.open = false;
    await flush();
    expect(changes).toHaveLength(before);

    // An outside pointerdown dismisses.
    trigger.click();
    await flush();
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true }));
    await flush();
    expect(el.open).toBe(false);

    // A non-dismissible popover ignores outside pointers and Escape.
    el.dismissible = false;
    await flush();
    trigger.click();
    await flush();
    expect(el.open).toBe(true);
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true }));
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await flush();
    expect(el.open).toBe(true);
    el.dismissible = true;
    el.open = false;
    await flush();

    // panel-role=none leaves the content semantics alone.
    el.panelRole = "none";
    await flush();
    expect(panel.hasAttribute("role")).toBe(false);
    expect(panel.hasAttribute("aria-label")).toBe(false);
    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);

    // Focus can move to the first focusable content element.
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = "Use this source";
    el.append(action);
    el.panelRole = "dialog";
    el.focusOnOpen = true;
    el.open = true;
    await flush();
    expect(document.activeElement).toBe(action);
    el.open = false;
  },
};

/* -------------------------------------------------------------------------- */
/* Code block                                                                  */
/* -------------------------------------------------------------------------- */

export const codeBlockSpec: Spec<AngaCodeBlock> = {
  name: "anga-code-block",
  async run(el, flush) {
    el.code = "const answer = 42;\nconsole.log(answer);";
    el.language = "ts";
    el.filename = "answer.ts";
    el.label = "";
    el.copyable = true;
    await flush();

    const shadow = shadowOf(el);
    const root = shadow.querySelector('[part~="root"]');
    const pre = shadow.querySelector<HTMLPreElement>("pre");
    const copy = shadow.querySelector<HTMLButtonElement>('[part~="copy"]');
    expect(root?.getAttribute("role")).toBe("group");
    expect(root?.getAttribute("aria-label")).toBe("answer.ts");
    expect(shadow.querySelector('[part~="filename"]')?.textContent).toContain("answer.ts");
    expect(shadow.querySelector('[part~="language"]')?.textContent).toContain("ts");
    expect(pre?.textContent).toContain("const answer = 42;");
    expect(pre?.getAttribute("tabindex")).toBe("0");
    expect(copy).toBeTruthy();
    expect(copy!.getAttribute("aria-label")).toBe("Copy code from answer.ts");

    const copies: Array<{ code: string; copied: boolean }> = [];
    el.addEventListener("copy", (event) =>
      copies.push((event as unknown as CustomEvent<{ code: string; copied: boolean }>).detail),
    );
    copy!.click();
    await flush();
    expect(copies.at(-1)?.code).toBe(el.code);
    expect(typeof copies.at(-1)?.copied).toBe("boolean");

    // The code prop wins over the slot.
    const slotted = document.createElement("span");
    slotted.textContent = "slotted";
    el.append(slotted);
    await flush();
    expect(pre?.textContent).toContain("const answer");
    expect(pre?.textContent).not.toContain("slotted");

    // Without a prop, the default slot supplies the code.
    el.code = "";
    await flush();
    const slot = shadow.querySelector<HTMLSlotElement>("slot:not([name])");
    expect(slot?.assignedElements({ flatten: true }).map((node) => node.textContent)).toEqual([
      "slotted",
    ]);
    copy!.click();
    await flush();
    expect(copies.at(-1)?.code).toBe("slotted");

    // The accessible name falls back through filename and language.
    el.filename = "";
    el.label = "";
    el.language = "css";
    await flush();
    expect(root?.getAttribute("aria-label")).toBe("css");

    // Copy and wrap are opt-outs.
    el.copyable = false;
    el.wrap = true;
    await flush();
    expect(shadow.querySelector('[part~="copy"]')).toBeNull();
    expect(el.hasAttribute("wrap")).toBe(true);
  },
};

/* -------------------------------------------------------------------------- */
/* Trace                                                                       */
/* -------------------------------------------------------------------------- */

export const traceSpec: Spec<AngaTrace> = {
  name: "anga-trace",
  async run(el, flush) {
    el.label = "Agent trace";
    await flush();

    const shadow = shadowOf(el);
    const list = shadow.querySelector('[part~="list"]');
    expect(list).toBeTruthy();
    expect(list!.getAttribute("role")).toBe("list");
    expect(list!.getAttribute("aria-label")).toBe("Agent trace");
    expect(shadow.querySelector("slot")).toBeTruthy();

    el.label = "";
    await flush();
    expect(list!.getAttribute("aria-label")).toBe("Agent trace");
  },
};

export const traceItemSpec: Spec<AngaTraceItem> = {
  name: "anga-trace-item",
  async run(el, flush) {
    el.title = "Search";
    el.status = "running";
    el.duration = "1.2s";
    el.collapsible = true;
    el.open = false;
    await flush();

    const shadow = shadowOf(el);
    const row = shadow.querySelector('[part~="item"]');
    const status = shadow.querySelector('[part~="status"]');
    const disclosure = shadow.querySelector<AngaDisclosure>("anga-disclosure");
    expect(row).toBeTruthy();
    expect(row!.textContent).toContain("Search");
    expect(row!.textContent).toContain("1.2s");
    expect(status!.textContent).toContain("Running");
    expect(disclosure).toBeTruthy();
    expect(disclosure!.open).toBe(false);
    expect(el.getAttribute("role")).toBe("listitem");

    // The inner disclosure forwards a reader toggle.
    const changes: Array<{ open: boolean }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ open: boolean }>).detail),
    );
    disclosure!.dispatchEvent(
      new CustomEvent("change", {
        detail: { open: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flush();
    expect(el.open).toBe(true);
    expect(el.hasAttribute("open")).toBe(true);
    expect(changes.at(-1)).toEqual({ open: true });

    // Programmatic open updates the disclosure without echoing change.
    const before = changes.length;
    el.open = false;
    await flush();
    expect(disclosure!.open).toBe(false);
    expect(changes).toHaveLength(before);

    // Status words follow the prop.
    el.status = "error";
    await flush();
    expect(status!.textContent).toContain("Error");
    el.status = "done";
    await flush();
    expect(status!.textContent).toContain("Done");
    el.status = "pending";
    await flush();
    expect(status!.textContent).toContain("Pending");

    // A title slot replaces the title prop.
    const custom = document.createElement("strong");
    custom.slot = "title";
    custom.textContent = "Custom step";
    el.append(custom);
    await flush();
    expect(el.querySelector('[slot="title"]')?.textContent).toBe("Custom step");
    expect(shadow.querySelector('[part~="title"]')?.textContent).not.toContain("Search");

    // A static row keeps the content part but drops the disclosure.
    el.collapsible = false;
    await flush();
    expect(shadow.querySelector("anga-disclosure")).toBeNull();
    expect(shadow.querySelector('[part~="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part~="content"]')!.hasAttribute("hidden")).toBe(true);
  },
};
