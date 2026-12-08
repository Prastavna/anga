import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/input-otp/element.ts";
import type { AngaInputOtp } from "../../src/web/input-otp/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

const fieldsOf = (el: AngaInputOtp): HTMLInputElement[] =>
  Array.from(shadowOf(el).querySelectorAll<HTMLInputElement>(".digit"));

const typeIn = (field: HTMLInputElement, text: string): void => {
  field.value = text;
  field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
};

describe("anga-input-otp", () => {
  it("renders one named cell per digit inside a labelled group", async () => {
    const host = await mount(`
      <anga-input-otp label="Code" hint="Enter the code" length="4"></anga-input-otp>
    `);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const shadow = shadowOf(el);
    const group = shadow.querySelector('[part="group"]')!;
    const fields = fieldsOf(el);

    expect(fields).toHaveLength(4);
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Code");
    expect(fields[0]!.getAttribute("aria-label")).toBe("Digit 1 of 4");
    expect(fields[3]!.getAttribute("aria-label")).toBe("Digit 4 of 4");
    expect(fields[0]!.getAttribute("autocomplete")).toBe("one-time-code");

    const hintId = shadow.querySelector<HTMLElement>('[part="hint"]')!.id;
    expect(fields[0]!.getAttribute("aria-describedby")).toContain(hintId);
  });

  it("fills cells in order and moves focus forward", async () => {
    const host = await mount(`<anga-input-otp label="Code" length="4"></anga-input-otp>`);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const shadow = shadowOf(el);
    const fields = fieldsOf(el);

    const inputs: Array<{ value: string }> = [];
    el.addEventListener("input", (event) =>
      inputs.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    typeIn(fields[0]!, "1");
    await settle(host);
    expect(el.value).toBe("1");
    expect(inputs.at(-1)).toEqual({ value: "1" });
    expect(shadow.activeElement).toBe(fields[1]);

    typeIn(fields[1]!, "2");
    typeIn(fields[2]!, "3");
    typeIn(fields[3]!, "4");
    await settle(host);
    expect(el.value).toBe("1234");
  });

  it("emits change and complete once when every cell is filled", async () => {
    const host = await mount(`<anga-input-otp label="Code" length="4"></anga-input-otp>`);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const fields = fieldsOf(el);

    const changes: Array<{ value: string }> = [];
    const completes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );
    el.addEventListener("complete", (event) =>
      completes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    for (const [index, char] of ["1", "2", "3", "4"].entries()) {
      typeIn(fields[index]!, char);
      await settle(host);
    }

    expect(completes).toEqual([{ value: "1234" }]);
    expect(changes.at(-1)).toEqual({ value: "1234" });

    typeIn(fields[3]!, "4");
    await settle(host);
    expect(completes).toHaveLength(1);
  });

  it("emits change on blur", async () => {
    const host = await mount(`
      <anga-input-otp label="Code" length="4" value="12"></anga-input-otp>
    `);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const fields = fieldsOf(el);

    const changes: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    fields[1]!.dispatchEvent(new Event("blur"));
    expect(changes.at(-1)).toEqual({ value: "12" });
  });

  it("clears on Backspace and moves back", async () => {
    const host = await mount(`
      <anga-input-otp label="Code" length="4" value="1234"></anga-input-otp>
    `);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const shadow = shadowOf(el);
    const fields = fieldsOf(el);

    keydown(fields[3]!, "Backspace");
    await settle(host);
    expect(el.value).toBe("123");
    expect(shadow.activeElement).toBe(fields[2]);
  });

  it("moves with ArrowLeft, ArrowRight, Home and End", async () => {
    const host = await mount(`<anga-input-otp label="Code" length="4"></anga-input-otp>`);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const shadow = shadowOf(el);
    const fields = fieldsOf(el);

    fields[1]!.focus();
    keydown(fields[1]!, "ArrowRight");
    expect(shadow.activeElement).toBe(fields[2]);
    keydown(fields[2]!, "ArrowLeft");
    expect(shadow.activeElement).toBe(fields[1]);
    keydown(fields[1]!, "End");
    expect(shadow.activeElement).toBe(fields[3]);
    keydown(fields[3]!, "Home");
    expect(shadow.activeElement).toBe(fields[0]);
  });

  it("distributes a pasted code and trims it to length", async () => {
    const host = await mount(`<anga-input-otp label="Code"></anga-input-otp>`);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const fields = fieldsOf(el);

    const completes: Array<{ value: string }> = [];
    el.addEventListener("complete", (event) =>
      completes.push((event as unknown as CustomEvent<{ value: string }>).detail),
    );

    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", {
      value: { getData: () => "12-34-56-78" },
    });
    fields[0]!.dispatchEvent(paste);
    await settle(host);

    expect(el.value).toBe("123456");
    expect(fields.map((field) => field.value).join("")).toBe("123456");
    expect(completes).toEqual([{ value: "123456" }]);
  });

  it("filters by pattern", async () => {
    const host = await mount(`
      <anga-input-otp label="Code" length="4" pattern="alphanumeric"></anga-input-otp>
    `);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const fields = fieldsOf(el);

    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", {
      value: { getData: () => "ab-12" },
    });
    fields[0]!.dispatchEvent(paste);
    await settle(host);
    expect(el.value).toBe("ab12");

    el.pattern = "numeric";
    el.value = "";
    await settle(host);
    typeIn(fields[0]!, "x7");
    await settle(host);
    expect(el.value).toBe("7");
  });

  it("requires a complete code", async () => {
    const host = await mount(`<anga-input-otp label="Code" length="4" required></anga-input-otp>`);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;

    await settle(host);
    expect(el.validity?.valueMissing).toBe(true);
    expect(el.checkValidity()).toBe(false);

    el.value = "1234";
    await settle(host);
    expect(el.validity?.valueMissing).toBe(false);
    expect(el.checkValidity()).toBe(true);
  });

  it("disables every cell and shows separators when set", async () => {
    const host = await mount(`
      <anga-input-otp label="Code" length="4" separator="-" disabled></anga-input-otp>
    `);
    const el = host.querySelector("anga-input-otp") as AngaInputOtp;
    const shadow = shadowOf(el);
    const separators = Array.from(shadow.querySelectorAll<HTMLElement>('[part="separator"]'));

    expect(fieldsOf(el).every((field) => field.disabled)).toBe(true);
    expect(separators).toHaveLength(3);
    expect(separators.every((separator) => !separator.hasAttribute("hidden"))).toBe(true);
    expect(separators[0]!.textContent).toBe("-");
  });
});
