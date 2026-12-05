import { expect, test, type Page } from "@playwright/test";

/**
 * Browser-only behaviour for the message scroller: anchoring, live-edge
 * following, release on intent, prepend preservation and jump-to-message.
 * happy-dom has no layout, so none of this is meaningful in the unit suite.
 */

type Metrics = {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  atEnd: boolean;
  firstVisibleId: string | null;
  firstVisibleOffset: number | null;
  lastAnchorId: string | null;
  lastAnchorTop: number | null;
  lastBottom: number | null;
};

type ChatScroller = HTMLElement & {
  scrollToMessage(messageId: string): boolean;
};

async function metrics(page: Page): Promise<Metrics> {
  return page.evaluate(() => {
    const host = document.querySelector("#scroller")!;
    const viewport = host.shadowRoot!.querySelector<HTMLElement>(".viewport")!;
    const rect = viewport.getBoundingClientRect();
    const items = [...host.querySelectorAll<HTMLElement>("anga-message-item")];

    const firstVisible = items.find((item) => item.getBoundingClientRect().bottom > rect.top + 1);
    const anchors = items.filter((item) => item.hasAttribute("scroll-anchor"));
    const lastAnchor = anchors.at(-1) ?? null;
    const last = items.at(-1) ?? null;

    return {
      scrollTop: viewport.scrollTop,
      scrollHeight: viewport.scrollHeight,
      clientHeight: viewport.clientHeight,
      atEnd: viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 2,
      firstVisibleId: firstVisible?.getAttribute("message-id") ?? null,
      firstVisibleOffset: firstVisible ? firstVisible.getBoundingClientRect().top - rect.top : null,
      lastAnchorId: lastAnchor?.getAttribute("message-id") ?? null,
      lastAnchorTop: lastAnchor ? lastAnchor.getBoundingClientRect().top - rect.top : null,
      lastBottom: last ? last.getBoundingClientRect().bottom - rect.top : null,
    };
  });
}

async function waitForStream(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const host = document.querySelector("#scroller");
    return host?.getAttribute("data-streaming") === "true";
  });
  await page.waitForFunction(() => {
    const host = document.querySelector("#scroller");
    return host?.getAttribute("data-streaming") === "false";
  });
  await page.waitForTimeout(80);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/chat.html");
  await page.waitForFunction(() => customElements.get("anga-message-scroller") !== undefined);
  await page.waitForFunction(() => {
    const host = document.querySelector("anga-message-scroller");
    return host !== null && !host.hasAttribute("data-pending-scroll");
  });
  // Let the initial ResizeObserver pass settle before measuring.
  await page.waitForTimeout(80);
});

test("opens at the last anchor and exposes an accessible transcript", async ({ page }) => {
  const structure = await page.evaluate(() => {
    const host = document.querySelector("#scroller")!;
    const viewport = host.shadowRoot!.querySelector<HTMLElement>(".viewport")!;
    const content = host.shadowRoot!.querySelector<HTMLElement>(".content")!;
    return {
      role: viewport.getAttribute("role"),
      label: viewport.getAttribute("aria-label"),
      tabindex: viewport.getAttribute("tabindex"),
      logRole: content.getAttribute("role"),
      relevant: content.getAttribute("aria-relevant"),
      pending:
        host.hasAttribute("data-pending-scroll") || viewport.hasAttribute("data-pending-scroll"),
    };
  });

  expect(structure).toEqual({
    role: "region",
    label: "Conversation",
    tabindex: "0",
    logRole: "log",
    relevant: "additions",
    pending: false,
  });

  const info = await metrics(page);
  expect(info.scrollTop).toBeGreaterThan(0);
  expect(info.atEnd).toBe(false);
  expect(info.lastAnchorId).toBe("u4");
  expect(info.lastAnchorTop).not.toBeNull();
  expect(info.lastAnchorTop!).toBeGreaterThanOrEqual(-1);
  expect(info.lastAnchorTop!).toBeLessThan(120);
});

test("anchors a new turn and follows the reply while at the live edge", async ({ page }) => {
  await page.locator("#jump").click();
  await expect.poll(async () => (await metrics(page)).atEnd).toBe(true);

  const before = await metrics(page);
  await page.locator("#send").click();
  await waitForStream(page);

  const after = await metrics(page);
  expect(after.scrollHeight).toBeGreaterThan(before.scrollHeight);
  expect(after.atEnd).toBe(true);
  expect(after.lastBottom).not.toBeNull();
  expect(after.lastBottom!).toBeLessThanOrEqual(after.clientHeight + 2);
});

test("releases auto-follow when the reader scrolls up and resumes on jump", async ({ page }) => {
  await page.locator("#jump").click();
  await expect.poll(async () => (await metrics(page)).atEnd).toBe(true);

  await page.evaluate(() => {
    const host = document.querySelector("#scroller")!;
    host.shadowRoot!.querySelector<HTMLElement>(".viewport")!.scrollTop = 0;
  });
  await expect(page.locator("#scroller")).not.toHaveAttribute("data-live-edge", "");

  const before = await metrics(page);
  expect(before.scrollTop).toBeLessThan(5);

  await page.locator("#send").click();
  await waitForStream(page);

  const after = await metrics(page);
  // The reader stayed where they were; the new turn did not steal position.
  expect(after.scrollTop).toBeLessThan(10);
  expect(after.atEnd).toBe(false);

  await page.locator("#jump").click();
  await expect.poll(async () => (await metrics(page)).atEnd).toBe(true);
});

test("preserves the visible row when history is prepended", async ({ page }) => {
  await page.evaluate(() => {
    const host = document.querySelector("#scroller")!;
    host.shadowRoot!.querySelector<HTMLElement>(".viewport")!.scrollTop = 500;
  });
  await page.waitForTimeout(80);

  const before = await metrics(page);
  expect(before.firstVisibleId).not.toBeNull();
  expect(before.firstVisibleOffset).not.toBeNull();

  await page.locator("#prepend").click();
  await expect(page.locator("#scroller")).toHaveAttribute("data-prepend-count", "1");

  await expect
    .poll(async () => {
      const after = await metrics(page);
      if (after.firstVisibleId !== before.firstVisibleId) return false;
      return Math.abs((after.firstVisibleOffset ?? 0) - (before.firstVisibleOffset ?? 0)) < 2;
    })
    .toBe(true);

  const after = await metrics(page);
  expect(after.scrollHeight).toBeGreaterThan(before.scrollHeight);
  expect(after.scrollTop).toBeGreaterThan(before.scrollTop);
});

test("jumps to a message by id and keeps the control inert at the end", async ({ page }) => {
  const result = await page.evaluate(() => {
    const scroller = (window as unknown as { __chat: { scroller: ChatScroller } }).__chat.scroller;
    const found = scroller.scrollToMessage("u2");
    const missing = scroller.scrollToMessage("missing");
    return { found, missing };
  });

  expect(result).toEqual({ found: true, missing: false });

  await expect
    .poll(async () => {
      const info = await metrics(page);
      return info.firstVisibleId;
    })
    .toBe("u2");

  const button = page.locator("#scroller").locator('[part~="button"]');
  await expect(button).not.toHaveAttribute("inert", "");
  await expect(button).toHaveAttribute("tabindex", "0");

  await page.locator("#jump").click();
  await expect.poll(async () => (await metrics(page)).atEnd).toBe(true);
  await expect(button).toHaveAttribute("inert", "");
  await expect(button).toHaveAttribute("tabindex", "-1");
  await expect(button).toHaveAttribute("data-active", "false");
});
