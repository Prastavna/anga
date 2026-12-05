import { expect, test, type Page } from "@playwright/test";

/**
 * Browser coverage for the composer: real Enter and Shift+Enter, IME
 * composition, paste and drop, attachment chips and the send/stop switch.
 */

type ComposerEvent = { text: string; files: File[] };
type StopEvent = { value: string };

async function mountComposer(page: Page): Promise<void> {
  await page.evaluate(() => {
    const el = document.createElement("anga-prompt-input");
    el.id = "test-composer";
    el.setAttribute("label", "Message");
    el.setAttribute("placeholder", "Ask a follow-up");
    el.setAttribute("accept", "image/*,.pdf,.txt");
    document.body.append(el);

    const log = { submit: [] as unknown[], stop: [] as unknown[] };
    (window as unknown as { composerLog: typeof log }).composerLog = log;
    el.addEventListener("submit", (event) => {
      log.submit.push((event as unknown as CustomEvent<ComposerEvent>).detail);
    });
    el.addEventListener("stop", (event) => {
      log.stop.push((event as unknown as CustomEvent<StopEvent>).detail);
    });
  });

  await page.waitForFunction(() =>
    Boolean(document.querySelector("#test-composer")?.shadowRoot?.querySelector("textarea")),
  );
}

const submitCount = (page: Page): Promise<number> =>
  page.evaluate(
    () => (window as unknown as { composerLog: { submit: unknown[] } }).composerLog.submit.length,
  );

test.beforeEach(async ({ page }) => {
  await page.goto("/chat.html");
  await page.waitForFunction(() => customElements.get("anga-prompt-input") !== undefined);
});

test("Enter sends, Shift+Enter adds a line and IME never sends", async ({ page }) => {
  await mountComposer(page);
  const textarea = page.locator("#test-composer textarea");

  await textarea.fill("Hello there");
  await textarea.press("Enter");

  await expect.poll(() => submitCount(page)).toBe(1);
  const first = await page.evaluate(() => {
    const entry = (
      window as unknown as { composerLog: { submit: Array<{ text: string; files: File[] }> } }
    ).composerLog.submit[0]!;
    return { text: entry.text, files: entry.files.length };
  });
  expect(first).toEqual({ text: "Hello there", files: 0 });
  await expect(textarea).toHaveValue("");

  await textarea.fill("Line one");
  await textarea.press("Shift+Enter");
  await expect(textarea).toHaveValue("Line one\n");
  expect(await submitCount(page)).toBe(1);

  await textarea.fill("Composing");
  await page.evaluate(() => {
    document
      .querySelector("#test-composer")!
      .shadowRoot!.querySelector("textarea")!
      .dispatchEvent(new Event("compositionstart", { bubbles: true }));
  });
  await textarea.press("Enter");
  expect(await submitCount(page)).toBe(1);

  await page.evaluate(() => {
    document
      .querySelector("#test-composer")!
      .shadowRoot!.querySelector("textarea")!
      .dispatchEvent(new Event("compositionend", { bubbles: true }));
  });
});

test("the composer never submits an ancestor form", async ({ page }) => {
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "test-form";
    form.innerHTML = '<button type="submit">Save</button>';
    document.body.append(form);

    const el = document.createElement("anga-prompt-input");
    el.id = "form-composer";
    el.setAttribute("label", "Message");
    form.prepend(el);

    const state = { submitted: false };
    (window as unknown as { formState: typeof state }).formState = state;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      state.submitted = true;
    });
  });

  const textarea = page.locator("#form-composer textarea");
  await textarea.fill("Hello");
  await textarea.press("Enter");

  expect(
    await page.evaluate(
      () => (window as unknown as { formState: { submitted: boolean } }).formState.submitted,
    ),
  ).toBe(false);
});

test("paste and drop add attachment chips, and submit carries the files", async ({ page }) => {
  await mountComposer(page);

  await page.evaluate(() => {
    const host = document.querySelector("#test-composer")!;
    const textarea = host.shadowRoot!.querySelector("textarea")!;
    const file = new File(["hello"], "pasted.txt", { type: "text/plain" });
    const event = new Event("paste", { bubbles: true, composed: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { files: [file] } });
    textarea.dispatchEvent(event);
  });

  const chips = page.locator("#test-composer anga-attachment");
  await expect(chips).toHaveCount(1);
  await expect(chips.first().locator(".name")).toHaveText("pasted.txt");

  await page.evaluate(() => {
    const host = document.querySelector("#test-composer")!;
    const group = host.shadowRoot!.querySelector(".group")!;
    const file = new File(["pdf"], "dropped.pdf", { type: "application/pdf" });
    const event = new Event("drop", { bubbles: true, composed: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: { files: [file] } });
    group.dispatchEvent(event);
  });

  await expect(chips).toHaveCount(2);

  const textarea = page.locator("#test-composer textarea");
  await textarea.fill("Please review");
  await textarea.press("Enter");
  await expect.poll(() => submitCount(page)).toBe(1);

  const files = await page.evaluate(() => {
    const entry = (
      window as unknown as { composerLog: { submit: Array<{ text: string; files: File[] }> } }
    ).composerLog.submit[0]!;
    return entry.files.map((file) => file.name);
  });
  expect(files).toEqual(["pasted.txt", "dropped.pdf"]);
  await expect(chips).toHaveCount(0);
});

test("removing a chip drops the file before submit", async ({ page }) => {
  await mountComposer(page);

  await page.evaluate(() => {
    const el = document.querySelector("#test-composer") as HTMLElement & {
      addFiles(files: File[]): void;
    };
    el.addFiles([
      new File(["one"], "one.txt", { type: "text/plain" }),
      new File(["two"], "two.txt", { type: "text/plain" }),
    ]);
  });

  const chips = page.locator("#test-composer anga-attachment");
  await expect(chips).toHaveCount(2);
  await chips.first().locator(".remove").click();
  await expect(chips).toHaveCount(1);

  const textarea = page.locator("#test-composer textarea");
  await textarea.fill("Only one");
  await textarea.press("Enter");
  await expect.poll(() => submitCount(page)).toBe(1);

  const names = await page.evaluate(() => {
    const entry = (
      window as unknown as { composerLog: { submit: Array<{ text: string; files: File[] }> } }
    ).composerLog.submit[0]!;
    return entry.files.map((file) => file.name);
  });
  expect(names).toEqual(["two.txt"]);
});

test("the chat fixture composes a turn and clears the field", async ({ page }) => {
  const before = await page.evaluate(() => document.querySelectorAll("anga-message-item").length);

  const textarea = page.locator("#composer textarea");
  await textarea.fill("What changed?");
  await textarea.press("Enter");

  await expect(textarea).toHaveValue("");
  await expect
    .poll(() => page.evaluate(() => document.querySelectorAll("anga-message-item").length))
    .toBeGreaterThan(before);

  const userText = await page.evaluate(() => {
    const items = [...document.querySelectorAll("anga-message-item")];
    return items.at(-2)?.textContent ?? "";
  });
  expect(userText).toContain("What changed?");
});

test("a streaming composer turns the default control into Stop", async ({ page }) => {
  await mountComposer(page);
  await page.evaluate(() => {
    (document.querySelector("#test-composer") as HTMLElement).setAttribute("status", "streaming");
  });

  const button = page.locator("#test-composer").locator('[part~="button"]');
  await expect(button).toHaveText(/Stop/);
  await expect(button).toHaveAttribute("aria-label", "Stop generating");

  await button.click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { composerLog: { stop: unknown[] } }).composerLog.stop.length,
      ),
    )
    .toBe(1);

  const stop = await page.evaluate(() => {
    const entry = (window as unknown as { composerLog: { stop: Array<{ value: string }> } })
      .composerLog.stop[0]!;
    return { value: entry.value };
  });
  expect(stop).toEqual({ value: "" });
});
