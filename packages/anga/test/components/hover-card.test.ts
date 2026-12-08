import { afterEach, describe, it, vi } from "vite-plus/test";
import "../../src/web/hover-card/element.ts";
import type { AngaHoverCard } from "../../src/web/hover-card/element.ts";
import { cleanup, expect, mount, shadowOf } from "./support.ts";

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const markup = `
  <anga-hover-card label="Ada" delay="400" close-delay="200">
    <button slot="trigger" type="button">Ada</button>
    <p>Mathematician</p>
    <a href="#notes">Notes</a>
  </anga-hover-card>
`;

describe("anga-hover-card", () => {
  it("renders both parts and names the panel from label", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-hover-card") as AngaHoverCard;
    const shadow = shadowOf(el);
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    expect(shadow.querySelector('[part="trigger"]')).toBeTruthy();
    expect(panel).toBeTruthy();
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(panel.getAttribute("aria-label")).toBe("Ada");

    el.label = "";
    await el.updateComplete;
    expect(panel.getAttribute("role")).toBe("group");
    expect(panel.hasAttribute("aria-label")).toBe(false);
  });

  it("opens after delay, stays open over the panel, and closes after closeDelay", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-hover-card") as AngaHoverCard;
    const shadow = shadowOf(el);
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;
    const panel = shadow.querySelector<HTMLElement>('[part="panel"]')!;

    vi.useFakeTimers();

    trigger.dispatchEvent(new Event("pointerenter"));
    await el.updateComplete;
    expect(el.open).toBe(false);

    vi.advanceTimersByTime(400);
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(panel.hasAttribute("open")).toBe(true);

    trigger.dispatchEvent(new Event("pointerleave"));
    panel.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(200);
    await el.updateComplete;
    expect(el.open).toBe(true);

    panel.dispatchEvent(new Event("pointerleave"));
    vi.advanceTimersByTime(199);
    await el.updateComplete;
    expect(el.open).toBe(true);

    vi.advanceTimersByTime(1);
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(panel.hasAttribute("open")).toBe(false);
  });

  it("opens on focus and closes on Escape, restoring focus", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-hover-card") as AngaHoverCard;
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    vi.useFakeTimers();

    trigger.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    vi.advanceTimersByTime(400);
    await el.updateComplete;
    expect(el.open).toBe(true);

    trigger.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("does not open when disabled", async () => {
    const host = await mount(markup);
    const el = host.querySelector("anga-hover-card") as AngaHoverCard;
    const trigger = el.querySelector<HTMLButtonElement>('button[slot="trigger"]')!;

    el.disabled = true;
    vi.useFakeTimers();

    trigger.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(1000);
    await el.updateComplete;
    expect(el.open).toBe(false);
  });
});
