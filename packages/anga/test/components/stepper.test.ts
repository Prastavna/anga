import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/stepper/element.ts";
import type { AngaStepper } from "../../src/web/stepper/element.ts";
import { stepperFixture } from "../fixtures/stepper.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

async function create() {
  const host = await mount(`<anga-stepper></anga-stepper>`);
  const el = host.querySelector("anga-stepper") as AngaStepper;
  Object.assign(el, stepperFixture);
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

describe("anga-stepper", () => {
  it("renders the ordered step list and its parts", async () => {
    const { shadow } = await create();
    const list = shadow.querySelector('[part="list"]')!;
    const steps = shadow.querySelectorAll('[part="step"]');

    expect(list.tagName).toBe("OL");
    expect(list.getAttribute("aria-label")).toBe("Checkout");
    expect(steps).toHaveLength(3);

    expect(steps[0]!.querySelector('[part="label"]')?.textContent?.trim()).toBe("Cart");
    expect(steps[0]!.querySelector('[part="description"]')?.textContent?.trim()).toBe("Review");
    expect(steps[0]!.querySelector('[part="connector"]')).toBeTruthy();
    expect(steps[0]!.querySelector('[part="indicator"]')?.textContent?.trim()).toBe("1");

    expect(shadow.querySelector('[part="panel"]')).toBeTruthy();
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("marks the active step with aria-current", async () => {
    const { shadow } = await create();
    const steps = shadow.querySelectorAll('[part="step"]');

    expect(steps[0]!.hasAttribute("aria-current")).toBe(false);
    expect(steps[1]!.getAttribute("aria-current")).toBe("step");
    expect(steps[2]!.hasAttribute("aria-current")).toBe(false);
    expect(steps[1]!.getAttribute("data-state")).toBe("active");
    expect(steps[0]!.getAttribute("data-state")).toBe("complete");
  });

  it("changes the active step on click and emits change", async () => {
    const { host, el, shadow } = await create();
    const events: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      events.push((event as CustomEvent<{ value: string }>).detail),
    );

    shadow.querySelectorAll<HTMLButtonElement>('[part="step"] button')[2]!.click();
    await settle(host);

    expect(el.value).toBe("three");
    expect(events.at(-1)).toEqual({ value: "three" });
    const steps = shadow.querySelectorAll('[part="step"]');
    expect(steps[2]!.getAttribute("aria-current")).toBe("step");
  });

  it("blocks jumping ahead of the first incomplete step in linear mode", async () => {
    const { host, el, shadow } = await create();
    const events: Array<{ value: string }> = [];
    el.addEventListener("change", (event) =>
      events.push((event as CustomEvent<{ value: string }>).detail),
    );

    el.linear = true;
    el.value = "one";
    await settle(host);

    const buttons = Array.from(shadow.querySelectorAll<HTMLButtonElement>('[part="step"] button'));
    expect(buttons[2]!.disabled).toBe(true);

    buttons[2]!.click();
    await settle(host);
    expect(el.value).toBe("one");
    expect(events).toHaveLength(0);

    buttons[1]!.click();
    await settle(host);
    expect(el.value).toBe("two");
    expect(events.at(-1)).toEqual({ value: "two" });
  });

  it("reflects the vertical orientation", async () => {
    const { host, el, shadow } = await create();

    el.orientation = "vertical";
    await settle(host);

    expect(el.orientation).toBe("vertical");
    expect(el.getAttribute("orientation")).toBe("vertical");
    expect(shadow.querySelector('[part="root"]')?.getAttribute("data-orientation")).toBe(
      "vertical",
    );
    expect(shadow.querySelector('[part="list"]')?.tagName).toBe("OL");
  });
});
