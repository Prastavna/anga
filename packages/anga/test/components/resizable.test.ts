import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/resizable/element.ts";
import type { AngaResizable } from "../../src/web/resizable/element.ts";
import { cleanup, expect, keydown, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

function rect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    composed: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    pointerId: 1,
  });
}

async function fixture(markup = `<div slot="start">Start</div><div slot="end">End</div>`) {
  const host = await mount(`<anga-resizable value="50">${markup}</anga-resizable>`);
  const el = host.querySelector("anga-resizable") as AngaResizable;
  const shadow = shadowOf(el);
  return {
    host,
    el,
    shadow,
    handle: shadow.querySelector<HTMLElement>('[part="handle"]')!,
    start: shadow.querySelector<HTMLElement>('[part="start"]')!,
    end: shadow.querySelector<HTMLElement>('[part="end"]')!,
  };
}

describe("anga-resizable", () => {
  it("renders the documented parts and separator ARIA", async () => {
    const { el, shadow, handle, start, end } = await fixture();

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(start).toBeTruthy();
    expect(end).toBeTruthy();
    expect(handle.getAttribute("role")).toBe("separator");
    expect(handle.getAttribute("tabindex")).toBe("0");
    expect(handle.getAttribute("aria-orientation")).toBe("vertical");
    expect(handle.getAttribute("aria-valuenow")).toBe("50");
    expect(handle.getAttribute("aria-valuemin")).toBe("10");
    expect(handle.getAttribute("aria-valuemax")).toBe("90");
    expect(handle.getAttribute("aria-controls")).toBe(start.id);
    expect(start.style.flexBasis).toBe("50%");
    expect(el.value).toBe(50);

    el.focus();
    expect(shadow.activeElement).toBe(handle);
  });

  it("moves by step with the keyboard and clamps at the ends", async () => {
    const { host, el, handle } = await fixture();

    keydown(handle, "ArrowRight");
    await settle(host);
    expect(el.value).toBe(51);

    keydown(el, "ArrowRight");
    await settle(host);
    expect(el.value).toBe(52);

    keydown(handle, "ArrowLeft");
    await settle(host);
    expect(el.value).toBe(51);

    keydown(handle, "ArrowLeft");
    await settle(host);
    expect(el.value).toBe(50);

    keydown(handle, "Home");
    await settle(host);
    expect(el.value).toBe(10);
    expect(handle.getAttribute("aria-valuenow")).toBe("10");

    keydown(handle, "ArrowLeft");
    await settle(host);
    expect(el.value).toBe(10);

    keydown(handle, "End");
    await settle(host);
    expect(el.value).toBe(90);

    keydown(handle, "ArrowDown");
    await settle(host);
    expect(el.value).toBe(90);
  });

  it("clamps programmatic values and follows min and max", async () => {
    const { host, el } = await fixture();

    el.value = 5;
    await settle(host);
    expect(el.value).toBe(10);

    el.value = 150;
    await settle(host);
    expect(el.value).toBe(90);

    el.min = 20;
    el.max = 80;
    el.value = 10;
    await settle(host);
    expect(el.value).toBe(20);
  });

  it("emits change on every keyboard update", async () => {
    const { host, el, handle } = await fixture();
    const changes: Array<{ value: number }> = [];
    el.addEventListener("change", (event) =>
      changes.push((event as CustomEvent<{ value: number }>).detail),
    );

    keydown(handle, "ArrowRight");
    await settle(host);
    expect(changes.at(-1)).toEqual({ value: 51 });
  });

  it("drags with pointer events as a percentage of the container", async () => {
    const { host, el, handle } = await fixture();
    el.getBoundingClientRect = () => rect(200, 100);

    handle.dispatchEvent(pointer("pointerdown", 100, 0));
    handle.dispatchEvent(pointer("pointermove", 120, 0));
    await settle(host);
    expect(el.value).toBe(60);

    handle.dispatchEvent(pointer("pointermove", 200, 0));
    await settle(host);
    expect(el.value).toBe(90);

    handle.dispatchEvent(pointer("pointerup", 200, 0));
    await settle(host);
    expect(el.value).toBe(90);
  });

  it("uses the vertical axis when orientation is vertical", async () => {
    const { host, el, handle } = await fixture();
    el.orientation = "vertical";
    el.value = 50;
    await settle(host);
    el.getBoundingClientRect = () => rect(100, 200);

    expect(handle.getAttribute("aria-orientation")).toBe("horizontal");

    handle.dispatchEvent(pointer("pointerdown", 0, 100));
    handle.dispatchEvent(pointer("pointermove", 0, 120));
    await settle(host);
    expect(el.value).toBe(60);
  });
});
