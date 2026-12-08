import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { dismissToast, toast, type AngaToaster } from "../../src/web/toaster/element.ts";
import { cleanup, mount, shadowOf, settle } from "./support.ts";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function mountToaster(markup = `<anga-toaster></anga-toaster>`): Promise<AngaToaster> {
  const host = await mount(markup);
  return host.querySelector("anga-toaster") as AngaToaster;
}

describe("anga-toaster", () => {
  it("renders a labelled region with the default position", async () => {
    const el = await mountToaster();
    const shadow = shadowOf(el);
    const region = shadow.querySelector('[part="region"]')!;

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("Notifications");
    expect(el.getAttribute("position")).toBe("bottom-end");
    expect(el.position).toBe("bottom-end");
  });

  it("reflects position and label", async () => {
    const el = await mountToaster(
      `<anga-toaster position="top-start" label="Alerts"></anga-toaster>`,
    );
    const region = shadowOf(el).querySelector('[part="region"]')!;

    expect(el.getAttribute("position")).toBe("top-start");
    expect(region.getAttribute("aria-label")).toBe("Alerts");
  });

  it("shows a toast with an id and data attribute", async () => {
    const el = await mountToaster();
    const id = el.show({ title: "Saved", description: "All good", variant: "success" });
    const node = el.querySelector<HTMLElement>(`[data-toast-id="${id}"]`)!;

    expect(id).toBeTruthy();
    expect(node).toBeTruthy();
    expect(node.localName).toBe("anga-toast");
    expect(node.getAttribute("variant")).toBe("success");
  });

  it("dismisses by id", async () => {
    const el = await mountToaster();
    const id = el.show({ title: "Saved" });

    el.dismiss(id);
    expect(el.querySelector("anga-toast")).toBeNull();
  });

  it("enforces max by removing the oldest toast", async () => {
    const el = await mountToaster(`<anga-toaster max="2"></anga-toaster>`);
    const first = el.show({ title: "One" });
    el.show({ title: "Two" });
    el.show({ title: "Three" });

    expect(el.querySelectorAll("anga-toast")).toHaveLength(2);
    expect(el.querySelector(`[data-toast-id="${first}"]`)).toBeNull();
  });

  it("removes a toast after its dismiss event", async () => {
    const el = await mountToaster();
    vi.useFakeTimers();
    const id = el.show({ title: "Saved", duration: 500 });

    await vi.advanceTimersByTimeAsync(500);
    expect(el.querySelector(`[data-toast-id="${id}"]`)).toBeNull();
  });

  it("clears every toast", async () => {
    const el = await mountToaster();
    el.show({ title: "One" });
    el.show({ title: "Two" });

    el.clear();
    expect(el.querySelectorAll("anga-toast")).toHaveLength(0);
  });

  it("creates a shared toaster for the module helpers", async () => {
    const id = toast({ title: "Saved" });
    const toaster = document.querySelector("anga-toaster") as AngaToaster;

    expect(toaster).toBeTruthy();
    expect(toaster.querySelector(`[data-toast-id="${id}"]`)).toBeTruthy();

    dismissToast(id);
    expect(toaster.querySelector("anga-toast")).toBeNull();
  });

  it("renders slotted toasts inside the region", async () => {
    const el = await mountToaster(
      `<anga-toaster><anga-toast title="Slotted"></anga-toast></anga-toaster>`,
    );
    await settle(el);
    expect(el.querySelector("anga-toast")?.isConnected).toBe(true);
    expect(shadowOf(el).querySelector("slot")).toBeTruthy();
  });
});
