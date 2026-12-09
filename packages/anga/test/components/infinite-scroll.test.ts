import { afterEach, beforeEach, describe, it } from "vite-plus/test";
import "../../src/web/infinite-scroll/element.ts";
import type { AngaInfiniteScroll } from "../../src/web/infinite-scroll/element.ts";
import { infiniteScrollFixture } from "../fixtures/infinite-scroll.ts";
import { cleanup, expect, mount, settle, shadowOf } from "./support.ts";

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];

  readonly root: Element | Document | null;
  readonly rootMargin: string;
  readonly thresholds: number[] = [];
  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback;
    this.root = (options.root as Element | Document | null | undefined) ?? null;
    this.rootMargin = options.rootMargin ?? "0px";
    MockIntersectionObserver.instances.push(this);
  }

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(isIntersecting = true): void {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

beforeEach(() => {
  MockIntersectionObserver.instances = [];
  Object.assign(globalThis, {
    IntersectionObserver: MockIntersectionObserver as unknown as typeof IntersectionObserver,
  });
});

afterEach(() => {
  cleanup();
  delete (globalThis as unknown as { IntersectionObserver?: typeof IntersectionObserver })
    .IntersectionObserver;
});

async function setup() {
  const host = await mount(`<anga-infinite-scroll><p>Rows</p></anga-infinite-scroll>`);
  const el = host.querySelector("anga-infinite-scroll") as AngaInfiniteScroll;
  await settle(host);
  return { host, el, shadow: shadowOf(el) };
}

describe("anga-infinite-scroll", () => {
  it("renders the sentinel and a hidden polite status", async () => {
    const { el, shadow } = await setup();
    Object.assign(el, infiniteScrollFixture);
    await settle(el);

    expect(shadow.querySelector('[part="root"]')).toBeTruthy();
    expect(shadow.querySelector('[part="content"]')).toBeTruthy();
    expect(shadow.querySelector('[part="sentinel"]')).toBeTruthy();

    const status = shadow.querySelector('[part="status"]')!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.hasAttribute("hidden")).toBe(false);
    expect(status.textContent?.trim()).toBe("Loading more");

    expect(shadow.querySelector('[part="sentinel"]')?.textContent).toContain("Load more");
  });

  it("hides the status when not loading", async () => {
    const { shadow } = await setup();
    expect(shadow.querySelector('[part="status"]')?.hasAttribute("hidden")).toBe(true);
  });

  it("emits load once per intersection", async () => {
    const { el } = await setup();
    const loads: Event[] = [];
    el.addEventListener("load", (event) => loads.push(event));

    const observer = MockIntersectionObserver.instances.at(-1)!;
    observer.trigger(true);
    await settle(el);
    expect(loads).toHaveLength(1);

    observer.trigger(true);
    await settle(el);
    expect(loads).toHaveLength(1);

    el.loading = true;
    await settle(el);
    el.loading = false;
    await settle(el);
    observer.trigger(true);
    await settle(el);
    expect(loads).toHaveLength(2);
  });

  it("does not emit while loading or disabled", async () => {
    const { el } = await setup();
    const loads: Event[] = [];
    el.addEventListener("load", (event) => loads.push(event));

    const observer = MockIntersectionObserver.instances.at(-1)!;

    el.loading = true;
    await settle(el);
    observer.trigger(true);
    expect(loads).toHaveLength(0);

    el.loading = false;
    await settle(el);
    observer.trigger(true);
    expect(loads).toHaveLength(1);

    el.disabled = true;
    await settle(el);
    observer.trigger(true);
    expect(loads).toHaveLength(1);
  });

  it("resolves a scroll root selector", async () => {
    const scroller = document.createElement("div");
    scroller.id = "feed-scroller";
    document.body.append(scroller);

    const host = await mount(`<anga-infinite-scroll root="#feed-scroller"></anga-infinite-scroll>`);
    const el = host.querySelector("anga-infinite-scroll") as AngaInfiniteScroll;
    await settle(host);

    const observer = MockIntersectionObserver.instances.at(-1)!;
    expect(observer.root).toBe(scroller);
    expect(observer.rootMargin).toBe("0px 0px 200px 0px");
    expect(el.loading).toBe(false);
  });
});
