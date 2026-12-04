import { expect } from "vite-plus/test";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTab } from "../src/web/tabs/tab-element.ts";
import type { AngaTabPanel } from "../src/web/tabs/panel-element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";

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
