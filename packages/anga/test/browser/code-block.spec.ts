import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Code block behaviour: the header, the focusable code region, the copy event
 * and the wrap variant. Clipboard success is deliberately not asserted because
 * Firefox and WebKit may reject the write in headless runs.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/#/code-block");
  await page.waitForFunction(() => customElements.get("anga-code-block") !== undefined);
});

test("renders the header, code and copy action", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Code block", level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /CodeBlock.*anga-code-block/, level: 3 }),
  ).toBeVisible();

  const block = page.locator("#demo-code");
  await expect(block.locator('[part~="filename"]')).toHaveText("answer.ts");
  await expect(block.locator('[part~="language"]')).toHaveText("ts");
  await expect(block.locator('[part~="pre"]')).toContainText("const answer = 42;");
  await expect(block.locator('[part~="pre"]')).toContainText("console.log(answer);");

  const copy = block.locator('[part~="copy"]');
  await expect(copy).toHaveAttribute("aria-label", "Copy code from answer.ts");
});

test("copy emits the code and reports success", async ({ page }) => {
  await page.evaluate(() => {
    const log: Array<{ code: string; copied: boolean }> = [];
    (window as unknown as { copyLog: typeof log }).copyLog = log;
    document.querySelector("#demo-code")!.addEventListener("copy", (event) => {
      log.push((event as unknown as CustomEvent<{ code: string; copied: boolean }>).detail);
    });
  });

  await page.locator("#demo-code").locator('[part~="copy"]').click();

  await expect
    .poll(() => page.evaluate(() => (window as unknown as { copyLog: unknown[] }).copyLog.length))
    .toBe(1);

  const detail = await page.evaluate(() => {
    const entry = (window as unknown as { copyLog: Array<{ code: string; copied: boolean }> })
      .copyLog[0]!;
    return { code: entry.code, copied: entry.copied };
  });
  expect(detail.code).toContain("const answer = 42;");
  expect(typeof detail.copied).toBe("boolean");

  await expect(page.locator("#demo-code-status")).toContainText(/Copied|Clipboard unavailable/);
});

test("the slot supplies code when the prop is empty", async ({ page }) => {
  await page.evaluate(() => {
    const block = document.createElement("anga-code-block");
    block.id = "slot-code";
    block.setAttribute("language", "js");
    block.textContent = "const slotted = 1;";
    document.body.append(block);

    const log: Array<{ code: string; copied: boolean }> = [];
    (window as unknown as { slotCopyLog: typeof log }).slotCopyLog = log;
    block.addEventListener("copy", (event) => {
      log.push((event as unknown as CustomEvent<{ code: string; copied: boolean }>).detail);
    });
  });

  await page.waitForFunction(() =>
    Boolean(document.querySelector("#slot-code")?.shadowRoot?.querySelector('[part~="copy"]')),
  );
  await page.locator("#slot-code").locator('[part~="copy"]').click();

  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { slotCopyLog: unknown[] }).slotCopyLog.length),
    )
    .toBe(1);

  const code = await page.evaluate(
    () => (window as unknown as { slotCopyLog: Array<{ code: string }> }).slotCopyLog[0]!.code,
  );
  expect(code).toBe("const slotted = 1;");
});

test("wrap switches the code region to pre-wrap", async ({ page }) => {
  const whiteSpace = await page.evaluate(() => {
    const code = document
      .querySelector("#demo-code-wrap")!
      .shadowRoot!.querySelector<HTMLElement>('[part~="code"]')!;
    return getComputedStyle(code).whiteSpace;
  });
  expect(whiteSpace).toBe("pre-wrap");
});

test("the code block docs demo has no serious axe violations", async ({ page }) => {
  const results = await new AxeBuilder({ page }).include("#docs-code-block").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
