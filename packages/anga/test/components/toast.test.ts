import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import "../../src/web/toast/element.ts";
import type { AngaToast } from "../../src/web/toast/element.ts";
import { cleanup, keydown, shadowOf } from "./support.ts";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function mountToast(markup: string): Promise<AngaToast> {
  const host = document.createElement("div");
  host.innerHTML = markup;
  document.body.append(host);
  const el = host.querySelector("anga-toast") as AngaToast;
  await el.updateComplete;
  return el;
}

function record(element: AngaToast, name: string): unknown[] {
  const events: unknown[] = [];
  element.addEventListener(name, (event) => events.push((event as CustomEvent).detail));
  return events;
}

describe("anga-toast", () => {
  it("renders every documented part", async () => {
    const el = await mountToast(`<anga-toast title="Saved" description="All good"></anga-toast>`);
    const shadow = shadowOf(el);
    for (const part of [
      "root",
      "icon",
      "content",
      "title",
      "description",
      "action",
      "close",
      "progress",
    ]) {
      expect(shadow.querySelector(`[part~="${part}"]`), part).toBeTruthy();
    }
    expect(shadow.querySelector('[part="action"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("uses status and polite for default, alert and assertive for danger", async () => {
    const el = await mountToast(`<anga-toast title="Saved"></anga-toast>`);
    const root = shadowOf(el).querySelector('[part="root"]')!;

    expect(root.getAttribute("role")).toBe("status");
    expect(root.getAttribute("aria-live")).toBe("polite");

    el.variant = "danger";
    await el.updateComplete;
    expect(root.getAttribute("role")).toBe("alert");
    expect(root.getAttribute("aria-live")).toBe("assertive");
  });

  it("dismisses on timeout", async () => {
    vi.useFakeTimers();
    const el = await mountToast(`<anga-toast title="Saved" duration="1000"></anga-toast>`);
    const dismissed = record(el, "dismiss");

    await vi.advanceTimersByTimeAsync(999);
    expect(dismissed).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(dismissed).toEqual([{ reason: "timeout" }]);
    expect(el.open).toBe(false);
  });

  it("pauses on hover and resumes with the remaining time", async () => {
    vi.useFakeTimers();
    const el = await mountToast(`<anga-toast title="Saved" duration="1000"></anga-toast>`);
    const dismissed = record(el, "dismiss");

    await vi.advanceTimersByTimeAsync(400);
    el.dispatchEvent(new Event("pointerenter"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(dismissed).toHaveLength(0);

    el.dispatchEvent(new Event("pointerleave"));
    await vi.advanceTimersByTimeAsync(599);
    expect(dismissed).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(dismissed).toEqual([{ reason: "timeout" }]);
  });

  it("dismisses from the close button without removing itself", async () => {
    const el = await mountToast(
      `<anga-toast title="Saved" close-label="Close message"></anga-toast>`,
    );
    const dismissed = record(el, "dismiss");
    const close = shadowOf(el).querySelector<HTMLButtonElement>('[part="close"]')!;

    expect(close.getAttribute("aria-label")).toBe("Close message");
    close.click();

    expect(dismissed).toEqual([{ reason: "user" }]);
    expect(el.open).toBe(false);
    expect(el.isConnected).toBe(true);
  });

  it("dismisses with Escape", async () => {
    const el = await mountToast(`<anga-toast title="Saved"></anga-toast>`);
    const dismissed = record(el, "dismiss");

    keydown(el, "Escape");
    expect(dismissed).toEqual([{ reason: "escape" }]);
  });

  it("emits action from the action button", async () => {
    const el = await mountToast(`<anga-toast title="Saved" action-label="Undo"></anga-toast>`);
    const actions = record(el, "action");
    const dismissed = record(el, "dismiss");
    const button = shadowOf(el).querySelector<HTMLButtonElement>('[part="action"]')!;

    expect(button.textContent).toContain("Undo");
    button.click();

    expect(actions).toHaveLength(1);
    expect(dismissed).toEqual([{ reason: "action" }]);
  });

  it("is sticky when duration is zero and hides the progress bar", async () => {
    vi.useFakeTimers();
    const el = await mountToast(`<anga-toast title="Saved" duration="0"></anga-toast>`);
    const dismissed = record(el, "dismiss");
    const progress = shadowOf(el).querySelector('[part="progress"]')!;

    expect(progress.hasAttribute("hidden")).toBe(true);
    await vi.advanceTimersByTimeAsync(60000);
    expect(dismissed).toHaveLength(0);
    expect(el.open).toBe(true);
  });

  it("follows duration in the progress animation", async () => {
    const el = await mountToast(`<anga-toast title="Saved" duration="2500"></anga-toast>`);
    const bar = shadowOf(el).querySelector<HTMLElement>('[part="progress"] .bar')!;

    expect(bar.style.animationDuration).toBe("2500ms");
  });
});
