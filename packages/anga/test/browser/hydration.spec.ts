import { expect, test } from "@playwright/test";
import { html } from "lit";
import { renderToString } from "../../src/ssr/index.ts";

/**
 * Hydration gate.
 *
 * The server renderer runs in Node, the markup is parsed by Chromium as
 * declarative shadow DOM, and only then is the client entry loaded. That proves
 * three things at once: DSD is real, hydration reuses the server roots rather
 * than re-rendering them, and every interactive element still works afterwards.
 */

test("server-rendered markup hydrates and stays interactive", async ({ page }) => {
  const server = await renderToString(html`
    <anga-input id="email" name="email" label="Email" hint="Receipts only" required></anga-input>

    <anga-switch id="digest" name="digest" label="Digest"></anga-switch>

    <anga-tabs id="tabs" label="Sections">
      <anga-tab slot="tab" panel="one">One</anga-tab>
      <anga-tab slot="tab" panel="two">Two</anga-tab>
      <anga-tab-panel name="one">Panel one</anga-tab-panel>
      <anga-tab-panel name="two">Panel two</anga-tab-panel>
    </anga-tabs>

    <anga-combobox id="city" label="City"></anga-combobox>

    <anga-menu id="menu" label="Actions">
      <button slot="trigger" type="button">Open</button>
      <anga-menu-item value="a">Alpha</anga-menu-item>
      <anga-menu-item value="b">Beta</anga-menu-item>
    </anga-menu>

    <anga-tooltip id="tooltip" content="Deletes the project">
      <button type="button">Delete</button>
    </anga-tooltip>
  `);

  const ssrInputId = /id="(anga-input-[^"]+)"/.exec(server)?.[1];
  expect(ssrInputId).toBeTruthy();

  const messages: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      messages.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => messages.push(`pageerror: ${error.message}`));

  // A blank document with no element definitions, so the next assertion can
  // prove the browser created the shadow roots from markup alone.
  await page.goto("/blank.html");
  await page.setContent(`<!doctype html><html><body>${server}</body></html>`);

  const hasServerShadowRoot = await page.evaluate(() =>
    Boolean(document.querySelector("anga-input")?.shadowRoot),
  );
  expect(hasServerShadowRoot).toBe(true);
  expect(await page.evaluate(() => customElements.get("anga-input"))).toBeUndefined();

  // Inactive panels are hidden in the first response, before any element is
  // defined, so the server markup paints the same state the client settles on
  // instead of showing every panel for a frame.
  const beforeHydration = await page.evaluate(() =>
    [...document.querySelectorAll("anga-tab-panel")].map(
      (panel) => getComputedStyle(panel).display,
    ),
  );
  expect(beforeHydration[0]).not.toBe("none");
  expect(beforeHydration[1]).toBe("none");

  await page.addScriptTag({ type: "module", url: "/src/hydrate.ts" });
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);
  await page.waitForFunction(() =>
    Boolean(document.querySelector("anga-input")?.shadowRoot?.querySelector("input")),
  );

  // Hydration reuses the server-rooted DOM: ids generated on the server are
  // still the ones in the live tree.
  const hydrated = await page.evaluate(() => {
    const host = document.querySelector("anga-input")!;
    const input = host.shadowRoot!.querySelector("input")!;
    return {
      id: input.id,
      describedBy: input.getAttribute("aria-describedby"),
      role: document.querySelector("anga-tab")?.getAttribute("role"),
      selected: document.querySelectorAll("anga-tab")[0]?.getAttribute("aria-selected"),
      panelActive: document.querySelectorAll("anga-tab-panel")[0]?.hasAttribute("data-anga-active"),
      menuTrigger: document
        .querySelector("anga-menu [slot='trigger']")
        ?.getAttribute("aria-haspopup"),
      tooltipDescribedBy: document
        .querySelector("anga-tooltip button")
        ?.getAttribute("aria-describedby"),
    };
  });

  expect(hydrated.id).toBe(ssrInputId);
  expect(hydrated.describedBy).toBeTruthy();
  expect(hydrated.role).toBe("tab");
  expect(hydrated.selected).toBe("true");
  expect(hydrated.panelActive).toBe(true);
  expect(hydrated.menuTrigger).toBe("menu");
  expect(hydrated.tooltipDescribedBy).toBeTruthy();

  // Input still participates in the form after hydration.
  await page.locator("anga-input input").fill("ada@example.com");
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-input") as HTMLElement & { value: string }).value,
    ),
  ).toBe("ada@example.com");

  // Switch still toggles.
  await page.locator("anga-switch label").click();
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-switch") as HTMLElement & { checked: boolean }).checked,
    ),
  ).toBe(true);

  // Tabs still select and reveal panels.
  await page.locator("anga-tabs anga-tab").nth(1).click();
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-tabs") as HTMLElement & { value: string }).value,
    ),
  ).toBe("two");
  expect(
    await page.evaluate(() =>
      document.querySelectorAll("anga-tab-panel")[1]?.hasAttribute("data-anga-active"),
    ),
  ).toBe(true);

  // Combobox accepts options after hydration and still selects with the keyboard.
  await page.evaluate(() => {
    const el = document.querySelector("anga-combobox") as HTMLElement & {
      options: Array<{ value: string; label: string }>;
    };
    el.options = [
      { value: "bei", label: "Beijing" },
      { value: "sha", label: "Shanghai" },
    ];
  });
  await page.locator("anga-combobox input").click();
  await page.keyboard.press("Enter");
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-combobox") as HTMLElement & { value: string }).value,
    ),
  ).toBe("bei");

  // Menu still opens, focuses and selects.
  await page.evaluate(() => {
    (window as unknown as { selectDetail: unknown }).selectDetail = null;
    document.querySelector("anga-menu")?.addEventListener("select", (event) => {
      (window as unknown as { selectDetail: unknown }).selectDetail = (
        event as CustomEvent<{ value: string }>
      ).detail;
    });
  });
  await page.locator("anga-menu button").click();
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-menu") as HTMLElement & { open: boolean }).open,
    ),
  ).toBe(true);
  await page.keyboard.press("Enter");
  expect(
    await page.evaluate(() => (window as unknown as { selectDetail: unknown }).selectDetail),
  ).toEqual({ value: "a" });

  // Tooltip still appears on focus and dismisses with Escape.
  await page.locator("anga-tooltip button").focus();
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-tooltip") as HTMLElement & { open: boolean }).open,
    ),
  ).toBe(true);
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(
      () => (document.querySelector("anga-tooltip") as HTMLElement & { open: boolean }).open,
    ),
  ).toBe(false);

  // No hydration warnings and no console errors. Lit's dev-mode notice is
  // environmental, not a defect.
  const relevant = messages.filter((message) => !message.includes("Lit is in dev mode"));
  expect(relevant).toEqual([]);
});

test("an SSR open dialog is visible, then upgrades to modal", async ({ page }) => {
  const server = await renderToString(html`
    <anga-dialog open label="SSR dialog">
      <button type="button">Close</button>
    </anga-dialog>
  `);

  await page.goto("/blank.html");
  await page.setContent(`<!doctype html><html><body>${server}</body></html>`);

  const before = await page.evaluate(() => {
    const dialog = document.querySelector("anga-dialog")?.shadowRoot?.querySelector("dialog");
    return dialog ? { open: dialog.open, display: getComputedStyle(dialog).display } : null;
  });
  expect(before?.open).toBe(true);
  expect(before?.display).not.toBe("none");

  await page.addScriptTag({ type: "module", url: "/src/hydrate.ts" });
  await page.waitForFunction(() => customElements.get("anga-dialog") !== undefined);
  await page.waitForFunction(() =>
    Boolean(document.querySelector("anga-dialog")?.shadowRoot?.querySelector("dialog")),
  );
  await page.evaluate(
    () =>
      (document.querySelector("anga-dialog") as HTMLElement & { updateComplete: Promise<unknown> })
        .updateComplete,
  );

  const after = await page.evaluate(() => {
    const dialog = document.querySelector("anga-dialog")?.shadowRoot?.querySelector("dialog");
    return dialog
      ? {
          open: dialog.open,
          modal: dialog.matches(":modal"),
          label: dialog.getAttribute("aria-label"),
        }
      : null;
  });
  expect(after).toEqual({ open: true, modal: true, label: "SSR dialog" });
});
