import { expect, test } from "@playwright/test";

/**
 * The docs pages are generated from the manifests at runtime, so a broken
 * manifest or renderer fails here rather than on the deployed site.
 */

test("docs render a component page and its reference tables", async ({ page }) => {
  await page.goto("/docs/#/input");

  await expect(page.getByRole("heading", { name: "Input", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accessibility" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tailwind" })).toBeVisible();

  // Generated rows come from the manifest, not hand-written HTML.
  await expect(page.locator(".docs-table").first()).toContainText("autocomplete");
  await expect(page.locator(".docs-table").first()).toContainText("Requires a value");
});

test("the Tailwind example reaches the shadow root", async ({ page }) => {
  await page.goto("/docs/#/input");

  const radius = await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('anga-input[class*="control-height"]')!;
    const control = host.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;
    return getComputedStyle(control).borderRadius;
  });

  // `[&::part(control)]:rounded-xl` is 0.75rem in the default scale.
  expect(radius).toBe("12px");
});

test("new form primitives have reference pages", async ({ page }) => {
  const primitives = [
    ["button", "anga-button"],
    ["textarea", "anga-textarea"],
    ["select", "anga-select"],
    ["checkbox", "anga-checkbox"],
    ["checkbox-group", "anga-checkbox-group"],
    ["radio-group", "anga-radio-group"],
  ] as const;

  for (const [slug, tag] of primitives) {
    await page.goto(`/docs/#/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: new RegExp(tag), level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Accessibility" })).toBeVisible();
  }
});

test("the form guide validates, announces and focuses the summary", async ({ page }) => {
  await page.goto("/docs/#/forms");

  await expect(page.getByRole("heading", { name: "Forms & validation", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /ErrorSummary.*anga-error-summary/, level: 3 }),
  ).toBeVisible();

  const form = page.locator("form[data-demo-form]");
  await form.getByRole("button", { name: "Save settings" }).click();

  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Work email");
  await expect(alert).toContainText("Topics");

  // The host is the active element when focus lands inside its shadow root.
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.localName))
    .toBe("anga-error-summary");

  // Activating an entry focuses the control that failed.
  await alert.getByRole("button").first().click();
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.localName))
    .toBe("anga-input");
});

test("docs navigation routes between pages and groups subcomponents", async ({ page }) => {
  await page.goto("/docs/");

  await page.getByRole("link", { name: "Tabs", exact: true }).click();
  await expect(page).toHaveURL(/#\/tabs$/);
  await expect(page.getByRole("heading", { name: "Tabs", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /TabPanel.*anga-tab-panel/, level: 3 }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Dialog", exact: true }).click();
  await expect(page).toHaveURL(/#\/dialog$/);
  await expect(page.getByRole("heading", { name: "Dialog", level: 1 })).toBeVisible();
  await expect(page.locator('nav a[aria-current="page"]')).toHaveText("Dialog");
});

test("docs pages do not overflow a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const route of ["/docs/#/input", "/docs/#/chat"]) {
    await page.goto(route);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, route).toBeLessThanOrEqual(0);
  }
});

test("the skip link focuses the content without leaving the route", async ({ page }) => {
  await page.goto("/docs/#/input");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");

  expect(await page.evaluate(() => document.activeElement?.id)).toBe("docs-main");
  await expect(page).toHaveURL(/#\/input$/);
  await expect(page.getByRole("heading", { name: "Input", level: 1 })).toBeVisible();
});

test("the chat page renders the transcript and streams a reply", async ({ page }) => {
  await page.goto("/docs/#/chat");
  await expect(page.getByRole("heading", { name: "Chat", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /MessageScroller.*anga-message-scroller/, level: 3 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /PromptInput.*anga-prompt-input/, level: 3 }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Attachment.*anga-attachment/, level: 3 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Properties" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accessibility" }).first()).toBeVisible();

  await page.locator("#docs-chat-send").click();
  await expect(page.locator("#docs-chat-status")).toContainText("Reply complete", {
    timeout: 10_000,
  });

  const appended = await page.evaluate(() => {
    const host = document.querySelector("#docs-chat")!;
    return host.querySelectorAll('anga-message-item[message-id^="docs-new-a-"]').length;
  });
  expect(appended).toBe(1);
});

test("chat primitives expose their parts and semantics", async ({ page }) => {
  await page.goto("/docs/#/chat");
  await page.waitForFunction(() => customElements.get("anga-message") !== undefined);

  const result = await page.evaluate(() => {
    const parts = (host: Element) =>
      [...(host.shadowRoot?.querySelectorAll("[part]") ?? [])].map((element) =>
        element.getAttribute("part"),
      );

    const scroller = document.querySelector("#docs-chat")!;
    const message = document.querySelector("anga-message")!;
    const bubble = message.querySelector("anga-bubble")!;
    const marker = document.querySelector('anga-marker[variant="date"]')!;
    const spinner = document.querySelector("anga-spinner")!;
    const composer = document.querySelector("#docs-composer")!;
    const attachment = document.querySelector("anga-message anga-attachment")!;

    return {
      viewportRole: scroller.shadowRoot!.querySelector(".viewport")!.getAttribute("role"),
      messageParts: parts(message),
      bubbleParts: parts(bubble),
      markerParts: parts(marker),
      markerRole: marker.shadowRoot!.querySelector('[part~="marker"]')!.getAttribute("role"),
      spinnerParts: parts(spinner),
      spinnerHidden: spinner
        .shadowRoot!.querySelector('[part~="spinner"]')!
        .getAttribute("aria-hidden"),
      composerParts: parts(composer),
      composerRole: composer.shadowRoot!.querySelector('[part~="group"]')!.getAttribute("role"),
      attachmentParts: parts(attachment),
    };
  });

  expect(result.viewportRole).toBe("region");
  expect(result.messageParts).toEqual(
    expect.arrayContaining(["row", "avatar", "content", "header", "footer"]),
  );
  expect(result.bubbleParts).toEqual(
    expect.arrayContaining(["bubble", "content", "actions", "reactions"]),
  );
  expect(result.markerParts).toEqual(expect.arrayContaining(["marker", "line", "icon", "content"]));
  expect(result.markerRole).toBeNull();
  expect(result.spinnerParts).toEqual(["spinner"]);
  expect(result.spinnerHidden).toBe("true");
  expect(result.composerParts).toEqual(
    expect.arrayContaining([
      "group",
      "attachments",
      "field",
      "textarea",
      "actions",
      "attach",
      "send",
      "button",
    ]),
  );
  expect(result.composerRole).toBe("group");
  expect(result.attachmentParts).toEqual(
    expect.arrayContaining(["media", "meta", "progress", "actions"]),
  );
});

test("chat tokens reach the bubble surface", async ({ page }) => {
  await page.goto("/docs/#/chat");

  const radius = await page.evaluate(() => {
    const message = document.querySelector<HTMLElement>("anga-message")!;
    message.style.setProperty("--anga-chat-bubble-radius", "1rem");
    const bubble = message.querySelector("anga-bubble")!;
    return getComputedStyle(bubble.shadowRoot!.querySelector('[part~="bubble"]')!).borderRadius;
  });

  expect(radius).toBe("16px");
});
