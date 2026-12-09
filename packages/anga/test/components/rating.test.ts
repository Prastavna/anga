import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/rating/element.ts";
import type { AngaRating } from "../../src/web/rating/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";
import { internalsOf } from "../setup.ts";

afterEach(cleanup);

const rating = `
  <anga-rating
    label="Rating"
    value="3"
    max="5"
    name="rating"
    required
    hint="Hint"
    error="Error"
  ></anga-rating>
`;

function radios(el: AngaRating): HTMLInputElement[] {
  return Array.from(shadowOf(el).querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

function choose(input: HTMLInputElement): void {
  input.checked = true;
  input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
}

describe("anga-rating", () => {
  it("renders one native radio per star with label, hint and error", async () => {
    const host = await mount(rating);
    const el = host.querySelector("anga-rating") as AngaRating;
    const shadow = shadowOf(el);

    expect(radios(el)).toHaveLength(5);
    expect(shadow.querySelectorAll('[part="star"]')).toHaveLength(5);
    expect(shadow.querySelectorAll('[part="star-fill"]')).toHaveLength(5);
    expect(shadow.querySelector('[part="label"]')?.textContent).toContain("Rating");
    expect(shadow.querySelector('[part="hint"]')?.textContent).toContain("Hint");
    expect(shadow.querySelector('[part="error"]')?.textContent).toContain("Error");
    expect(radios(el)[2]!.checked).toBe(true);
  });

  it("selects a star and reports a numeric value", async () => {
    const host = await mount(rating);
    const el = host.querySelector("anga-rating") as AngaRating;
    const values: Array<{ value: number }> = [];
    el.addEventListener("change", (event) =>
      values.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );

    choose(radios(el)[3]!);
    await settle(host);

    expect(el.value).toBe(4);
    expect(values.at(-1)).toEqual({ value: 4 });
  });

  it("moves the selection with arrow keys", async () => {
    const host = await mount(rating);
    const el = host.querySelector("anga-rating") as AngaRating;

    keydown(radios(el)[2]!, "ArrowRight");
    await settle(host);
    expect(el.value).toBe(4);
    expect(radios(el)[3]!.checked).toBe(true);

    keydown(radios(el)[3]!, "ArrowLeft");
    await settle(host);
    expect(el.value).toBe(3);
    expect(radios(el)[2]!.checked).toBe(true);
  });

  it("clears an optional rating when the current star is clicked", async () => {
    const host = await mount(`<anga-rating label="Rating" name="rating" value="3"></anga-rating>`);
    const el = host.querySelector("anga-rating") as AngaRating;
    const changes: Array<{ value: number }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as unknown as CustomEvent<{ value: number }>).detail),
    );

    radios(el)[2]!.click();
    await settle(host);

    expect(el.value).toBe(0);
    expect(changes.at(-1)).toEqual({ value: 0 });
  });

  it("does not clear a required rating", async () => {
    const host = await mount(rating);
    const el = host.querySelector("anga-rating") as AngaRating;

    radios(el)[2]!.click();
    await settle(host);

    expect(el.value).toBe(3);
  });

  it("submits the value as a form string", async () => {
    const host = await mount(`
      <form>
        <anga-rating name="rating" label="Rating" value="4"></anga-rating>
      </form>
    `);
    const el = host.querySelector("anga-rating") as AngaRating;
    const internals = internalsOf(el)!;
    const captured: unknown[] = [];
    internals.setFormValue = (value) => captured.push(value);

    el.value = 5;
    await settle(host);
    expect(captured.at(-1)).toBe("5");

    el.value = 0;
    await settle(host);
    expect(captured.at(-1)).toBe(null);
  });

  it("renders a non-interactive display in readonly mode", async () => {
    const host = await mount(`
      <form>
        <anga-rating name="rating" label="Rating" value="4" readonly></anga-rating>
      </form>
    `);
    const el = host.querySelector("anga-rating") as AngaRating;
    const shadow = shadowOf(el);
    const control = shadow.querySelector<HTMLElement>('[part="control"]')!;
    const internals = internalsOf(el)!;
    const captured: unknown[] = [];
    internals.setFormValue = (value) => captured.push(value);

    expect(control.getAttribute("role")).toBe("img");
    expect(control.getAttribute("aria-label")).toBe("4 out of 5");
    expect(radios(el)).toHaveLength(0);

    el.value = 2;
    await settle(host);
    expect(captured.at(-1)).toBe("2");
  });
});
