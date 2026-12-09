import { afterEach, describe, it } from "vite-plus/test";
import "../../src/web/timeline/element.ts";
import type { AngaTimeline } from "../../src/web/timeline/element.ts";
import { timelineFixture } from "../fixtures/timeline.ts";
import { cleanup, expect, mount, shadowOf, settle } from "./support.ts";

afterEach(cleanup);

async function create() {
  const host = await mount(`<anga-timeline></anga-timeline>`);
  const el = host.querySelector("anga-timeline") as AngaTimeline;
  Object.assign(el, timelineFixture);
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

describe("anga-timeline", () => {
  it("renders the ordered event list", async () => {
    const { shadow } = await create();
    const list = shadow.querySelector('[part="list"]')!;
    const items = shadow.querySelectorAll('[part="item"]');

    expect(list.tagName).toBe("OL");
    expect(list.getAttribute("aria-label")).toBe("Activity");
    expect(items).toHaveLength(2);
    expect(items[0]!.querySelector('[part="title"]')?.textContent?.trim()).toBe("Created");
    expect(items[0]!.querySelector('[part="description"]')?.textContent?.trim()).toBe(
      "Project created",
    );
    expect(items[0]!.querySelector('[part="marker"]')).toBeTruthy();
    expect(items[0]!.querySelector('[part="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part="empty"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("renders time as a time element", async () => {
    const { shadow } = await create();
    const items = shadow.querySelectorAll('[part="item"]');
    const time = items[0]!.querySelector<HTMLTimeElement>('[part="time"]')!;

    expect(time.tagName).toBe("TIME");
    expect(time.textContent?.trim()).toBe("09:30");
    expect(time.hasAttribute("hidden")).toBe(false);
  });

  it("carries the status on the marker", async () => {
    const { shadow } = await create();
    const items = shadow.querySelectorAll('[part="item"]');

    expect(items[0]!.getAttribute("data-status")).toBe("success");
    expect(items[0]!.querySelector('[part="marker"]')?.getAttribute("data-status")).toBe("success");
    expect(items[1]!.querySelector('[part="marker"]')?.getAttribute("data-status")).toBe("warning");
  });

  it("keeps the line node and hides it on the last item", async () => {
    const { shadow } = await create();
    const items = shadow.querySelectorAll('[part="item"]');

    expect(items[0]!.querySelector('[part="line"]')).toBeTruthy();
    expect(items[0]!.hasAttribute("data-last")).toBe(false);
    expect(items[1]!.hasAttribute("data-last")).toBe(true);
    expect(items[1]!.querySelector('[part="line"]')).toBeTruthy();
  });

  it("shows the empty part when there are no events", async () => {
    const { host, el, shadow } = await create();

    el.items = [];
    await settle(host);

    expect(shadow.querySelectorAll('[part="item"]')).toHaveLength(0);
    const empty = shadow.querySelector('[part="empty"]')!;
    expect(empty.hasAttribute("hidden")).toBe(false);
    expect(empty.textContent?.trim()).toBe("No events");
  });
});
