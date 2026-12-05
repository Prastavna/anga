import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Real-browser checks for the things happy-dom cannot do: form participation,
 * the native dialog focus trap, top-layer behaviour and actual keyboard events.
 *
 * These run against the playground, which imports the component source.
 */

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => customElements.get("anga-input") !== undefined);
});

test("form-associated input submits, validates and resets", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const form = document.createElement("form");
    form.innerHTML = `<anga-input name="email" label="Email" required></anga-input>`;
    document.body.append(form);
    const input = form.querySelector("anga-input") as HTMLElement & {
      value: string;
      updateComplete: Promise<unknown>;
      validationMessage: string;
      formResetCallback?: () => void;
    };
    await input.updateComplete;

    const emptyValidity = form.checkValidity();
    const emptyMessage = input.validationMessage;
    const emptyData = [...new FormData(form).entries()];

    form.reset();
    input.value = "ada@example.com";
    await input.updateComplete;
    const data = [...new FormData(form).entries()];

    // Native input types still participate in constraint validation.
    const emailForm = document.createElement("form");
    emailForm.innerHTML = `<anga-input name="email" label="Email" type="email"></anga-input>`;
    document.body.append(emailForm);
    const email = emailForm.querySelector("anga-input") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    await email.updateComplete;
    const innerEmail = email.shadowRoot!.querySelector<HTMLInputElement>("input")!;
    innerEmail.value = "not-an-email";
    innerEmail.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }));
    await email.updateComplete;
    const emailValidity = emailForm.checkValidity();
    emailForm.remove();

    // The error prop is a custom error, not just a visual state.
    const errorForm = document.createElement("form");
    errorForm.innerHTML = `<anga-input name="code" label="Code" error="Invalid code"></anga-input>`;
    document.body.append(errorForm);
    const errored = errorForm.querySelector("anga-input") as HTMLElement & {
      updateComplete: Promise<unknown>;
      value: string;
    };
    await errored.updateComplete;
    errored.value = "abc";
    await errored.updateComplete;
    const errorValidity = errorForm.checkValidity();
    errorForm.remove();

    form.remove();
    return { emptyValidity, emptyMessage, emptyData, data, emailValidity, errorValidity };
  });

  expect(result.emptyValidity).toBe(false);
  expect(result.emptyMessage).toContain("fill out");
  expect(result.emptyData).toEqual([["email", ""]]);
  expect(result.data).toEqual([["email", "ada@example.com"]]);
  expect(result.emailValidity).toBe(false);
  expect(result.errorValidity).toBe(false);
});

test("new form primitives submit, validate and reset", async ({ page }) => {
  const result = await page.evaluate(async () => {
    type Control = HTMLElement & {
      value?: string | boolean;
      checked?: boolean;
      options?: Array<{ value: string; label: string }>;
      updateComplete: Promise<unknown>;
    };

    const form = document.createElement("form");
    form.innerHTML = `
      <anga-textarea name="notes" label="Notes" required></anga-textarea>
      <anga-select name="language" label="Language" placeholder="Pick one"></anga-select>
      <anga-checkbox name="alerts" value="email" label="Alerts"></anga-checkbox>
      <anga-radio-group name="plan" label="Plan" required value="monthly"></anga-radio-group>
    `;
    document.body.append(form);
    const [notes, language, alerts, plan] = [...form.children] as Control[];
    language!.options = [
      { value: "html", label: "HTML" },
      { value: "js", label: "JavaScript" },
    ];
    plan!.options = [
      { value: "monthly", label: "Monthly" },
      { value: "annual", label: "Annual" },
    ];
    await Promise.all([
      notes!.updateComplete,
      language!.updateComplete,
      alerts!.updateComplete,
      plan!.updateComplete,
    ]);

    const emptyValid = form.checkValidity();
    const empty = [...new FormData(form).entries()];

    notes!.value = "line one\nline two";
    language!.value = "js";
    alerts!.checked = true;
    plan!.value = "annual";
    await Promise.all([
      notes!.updateComplete,
      language!.updateComplete,
      alerts!.updateComplete,
      plan!.updateComplete,
    ]);

    const filled = [...new FormData(form).entries()];
    const filledValid = form.checkValidity();

    form.reset();
    await Promise.all([
      notes!.updateComplete,
      language!.updateComplete,
      alerts!.updateComplete,
      plan!.updateComplete,
    ]);
    const reset = {
      notes: notes!.value,
      language: language!.value,
      alerts: alerts!.checked,
      plan: plan!.value,
    };

    form.remove();
    return { emptyValid, empty, filled, filledValid, reset };
  });

  expect(result.emptyValid).toBe(false);
  // Textarea and select are successful controls even when empty. The radio
  // group starts on its markup default; the unchecked checkbox contributes
  // nothing.
  expect(result.empty).toEqual([
    ["notes", ""],
    ["language", ""],
    ["plan", "monthly"],
  ]);
  expect(result.filled).toEqual([
    ["notes", "line one\nline two"],
    ["language", "js"],
    ["alerts", "email"],
    ["plan", "annual"],
  ]);
  expect(result.filledValid).toBe(true);
  expect(result.reset).toEqual({ notes: "", language: "", alerts: false, plan: "monthly" });
});

test("radio group uses native arrow-key selection", async ({ page }) => {
  await page.evaluate(async () => {
    const group = document.createElement("anga-radio-group") as HTMLElement & {
      options: Array<{ value: string; label: string }>;
      updateComplete: Promise<unknown>;
    };
    group.id = "arrow-test";
    group.setAttribute("label", "Plan");
    group.setAttribute("value", "monthly");
    group.options = [
      { value: "monthly", label: "Monthly" },
      { value: "annual", label: "Annual" },
    ];
    document.body.append(group);
    await group.updateComplete;
    group.shadowRoot!.querySelector<HTMLInputElement>('input[value="monthly"]')!.focus();
  });

  const value = () =>
    page.evaluate(
      () => (document.querySelector("#arrow-test") as HTMLElement & { value: string }).value,
    );

  await page.keyboard.press("ArrowDown");
  await expect.poll(value).toBe("annual");
  await page.keyboard.press("ArrowUp");
  await expect.poll(value).toBe("monthly");
});

test("dialog traps focus, closes on Escape and restores focus", async ({ page }) => {
  await page.evaluate(async () => {
    const trigger = document.createElement("button");
    trigger.id = "trigger";
    trigger.textContent = "open";
    document.body.append(trigger);
    trigger.focus();

    const dialog = document.createElement("anga-dialog");
    dialog.id = "test-dialog";
    dialog.setAttribute("label", "Delete project");
    dialog.innerHTML = '<button id="inside-a">Cancel</button><button id="inside-b">Delete</button>';
    document.body.append(dialog);
    (dialog as HTMLElement & { open: boolean }).open = true;
    await (dialog as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
  });

  const dialog = page.locator("#test-dialog dialog");
  await expect(dialog).toBeVisible();

  // Focus moved into the dialog.
  const insideDialog = await page.evaluate(() => {
    const active = document.activeElement;
    const host = document.querySelector("#test-dialog");
    return Boolean(host?.shadowRoot?.contains(active) || host?.contains(active));
  });
  expect(insideDialog).toBe(true);

  // Tab cycles inside the modal: it must never leave the dialog.
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => {
      const host = document.querySelector("#test-dialog")!;
      const active = document.activeElement;
      return Boolean(active && (host.contains(active) || host.shadowRoot?.contains(active)));
    });
    expect(inside).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("#test-dialog")).not.toHaveAttribute("open", "");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("trigger");
});

test("dialog uses its slotted title as the accessible name", async ({ page }) => {
  const name = await page.evaluate(async () => {
    const dialog = document.createElement("anga-dialog") as HTMLElement & {
      open: boolean;
      updateComplete: Promise<unknown>;
    };
    dialog.setAttribute("label", "Fallback label");
    dialog.innerHTML = '<h2 slot="title">Slotted title</h2><p>Body</p>';
    document.body.append(dialog);
    dialog.open = true;
    await dialog.updateComplete;
    await new Promise((resolve) => setTimeout(resolve, 0));
    const name = dialog.shadowRoot!.querySelector("dialog")!.getAttribute("aria-label");
    dialog.open = false;
    await dialog.updateComplete;
    dialog.remove();
    return name;
  });

  expect(name).toBe("Slotted title");
});

test("tabs implement roving tabindex and arrow keys", async ({ page }) => {
  const tabs = page.locator("anga-tabs").first().locator("anga-tab");
  await expect(tabs).toHaveCount(3);

  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(1)).toHaveAttribute("tabindex", "-1");

  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(0)).toHaveAttribute("tabindex", "-1");
  await expect(tabs.nth(1)).toHaveAttribute("tabindex", "0");

  // Disabled tabs are skipped: from "two" the selection wraps to "one".
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("Home");
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

  // Exactly one tab stop.
  const stops = await tabs.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("tabindex")),
  );
  expect(stops.filter((value) => value === "0")).toHaveLength(1);
});

test("fieldset disabling does not overwrite the author disabled state", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const form = document.createElement("form");
    form.innerHTML = `
      <fieldset>
        <anga-input name="email" label="Email"></anga-input>
        <anga-switch name="digest" label="Digest"></anga-switch>
        <anga-combobox name="city" label="City"></anga-combobox>
      </fieldset>
    `;
    document.body.append(form);

    const fieldset = form.querySelector("fieldset")!;
    const input = form.querySelector("anga-input") as HTMLElement & {
      disabled: boolean;
      updateComplete: Promise<unknown>;
    };
    const control = form.querySelector("anga-switch") as HTMLElement & {
      disabled: boolean;
      updateComplete: Promise<unknown>;
    };
    const combobox = form.querySelector("anga-combobox") as HTMLElement & {
      disabled: boolean;
      updateComplete: Promise<unknown>;
    };
    await Promise.all([input.updateComplete, control.updateComplete, combobox.updateComplete]);

    const snapshot = () => ({
      input: input.disabled,
      inputAttr: input.hasAttribute("disabled"),
      switch: control.disabled,
      switchAttr: control.hasAttribute("disabled"),
      combobox: combobox.disabled,
      comboboxAttr: combobox.hasAttribute("disabled"),
      controls: ["anga-input", "anga-switch", "anga-combobox"].map((tag) => {
        const host = form.querySelector(tag) as HTMLElement;
        return host.shadowRoot?.querySelector("input")?.disabled ?? null;
      }),
    });

    const before = snapshot();
    fieldset.disabled = true;
    await Promise.all([input.updateComplete, control.updateComplete, combobox.updateComplete]);
    const during = snapshot();

    fieldset.disabled = false;
    await Promise.all([input.updateComplete, control.updateComplete, combobox.updateComplete]);
    const after = snapshot();

    form.remove();
    return { before, during, after };
  });

  const publicState = {
    input: false,
    inputAttr: false,
    switch: false,
    switchAttr: false,
    combobox: false,
    comboboxAttr: false,
    controls: [false, false, false],
  };
  expect(result.before).toEqual(publicState);
  // Form-disabled state is internal; the public `disabled` attribute is untouched.
  expect(result.during).toEqual({
    ...publicState,
    controls: [true, true, true],
  });
  expect(result.after).toEqual(publicState);
});

test("switch restores its markup default on form reset", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const checkedForm = document.createElement("form");
    checkedForm.innerHTML = `<anga-switch name="a" label="A" checked></anga-switch>`;
    document.body.append(checkedForm);
    const checked = checkedForm.querySelector("anga-switch") as HTMLElement & {
      checked: boolean;
      updateComplete: Promise<unknown>;
    };
    await checked.updateComplete;
    const checkedBefore = checked.checked;
    checkedForm.reset();
    await checked.updateComplete;
    const checkedAfter = checked.checked;
    checkedForm.remove();

    const plainForm = document.createElement("form");
    plainForm.innerHTML = `<anga-switch name="b" label="B"></anga-switch>`;
    document.body.append(plainForm);
    const plain = plainForm.querySelector("anga-switch") as HTMLElement & {
      checked: boolean;
      updateComplete: Promise<unknown>;
    };
    await plain.updateComplete;
    plain.shadowRoot!.querySelector<HTMLInputElement>("input")!.click();
    await plain.updateComplete;
    const toggled = plain.checked;
    plainForm.reset();
    await plain.updateComplete;
    const reset = plain.checked;
    plainForm.remove();

    return { checkedBefore, checkedAfter, toggled, reset };
  });

  expect(result).toEqual({
    checkedBefore: true,
    checkedAfter: true,
    toggled: true,
    reset: false,
  });
});

test("input and combobox submit their form on Enter", async ({ page }) => {
  await page.evaluate(async () => {
    (window as unknown as { submitted: Record<string, boolean> }).submitted = {};

    const inputForm = document.createElement("form");
    inputForm.innerHTML = `<anga-input name="query" label="Query"></anga-input><button type="submit">Go</button>`;
    inputForm.addEventListener("submit", (event) => {
      event.preventDefault();
      (window as unknown as { submitted: Record<string, boolean> }).submitted.input = true;
    });
    document.body.append(inputForm);
    const input = inputForm.querySelector("anga-input") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    await input.updateComplete;
    input.shadowRoot!.querySelector("input")!.focus();

    const comboboxForm = document.createElement("form");
    comboboxForm.innerHTML = `<anga-combobox id="enter-combobox" name="city" label="City"></anga-combobox><button type="submit">Go</button>`;
    comboboxForm.addEventListener("submit", (event) => {
      event.preventDefault();
      (window as unknown as { submitted: Record<string, boolean> }).submitted.combobox = true;
    });
    document.body.append(comboboxForm);
    const combobox = comboboxForm.querySelector("anga-combobox") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    await combobox.updateComplete;
  });

  await page.keyboard.press("Enter");
  await page.evaluate(() => {
    const combobox = document.querySelector("#enter-combobox") as HTMLElement & {
      shadowRoot: ShadowRoot;
    };
    combobox.shadowRoot.querySelector("input")!.focus();
  });
  await page.keyboard.press("Enter");

  expect(
    await page.evaluate(
      () => (window as unknown as { submitted: Record<string, boolean> }).submitted,
    ),
  ).toEqual({ input: true, combobox: true });
});

test("switch toggles with Space and participates in the form", async ({ page }) => {
  await page.evaluate(async () => {
    const form = document.createElement("form");
    form.id = "switch-test";
    form.innerHTML = `<anga-switch name="digest" label="Digest"></anga-switch>`;
    document.body.append(form);
    const host = form.querySelector("anga-switch") as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    await host.updateComplete;
    host.shadowRoot!.querySelector("input")!.focus();
  });

  await page.keyboard.press("Space");
  const state = await page.evaluate(() => {
    const form = document.querySelector<HTMLFormElement>("#switch-test")!;
    const control = form.querySelector("anga-switch") as HTMLElement & { checked: boolean };
    return {
      checked: control.checked,
      data: [...new FormData(form).entries()],
    };
  });
  expect(state.checked).toBe(true);
  expect(state.data).toEqual([["digest", "on"]]);
});

test("checkbox group and button participate in form submission and reset", async ({ page }) => {
  const result = await page.evaluate(async () => {
    type Control = HTMLElement & {
      value?: string[] | string;
      options?: Array<{ value: string; label: string }>;
      updateComplete: Promise<unknown>;
    };

    const form = document.createElement("form");
    form.innerHTML = `
      <anga-checkbox-group name="topics" label="Topics" required></anga-checkbox-group>
      <anga-button type="reset" variant="outline">Reset</anga-button>
      <anga-button type="submit" name="intent" value="save">Save</anga-button>
    `;
    document.body.append(form);

    const group = form.querySelector("anga-checkbox-group") as Control;
    group.options = [
      { value: "email", label: "Email" },
      { value: "product", label: "Product" },
    ];
    const reset = form.querySelector('anga-button[type="reset"]') as Control;
    const submit = form.querySelector('anga-button[type="submit"]') as Control;
    await Promise.all([group.updateComplete, reset.updateComplete, submit.updateComplete]);

    const events: Array<Array<[string, FormDataEntryValue]>> = [];
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      events.push([...new FormData(form).entries()]);
    });

    group.value = ["email", "product"];
    await group.updateComplete;
    submit.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    await submit.updateComplete;

    const afterSubmit = [...new FormData(form).entries()];

    reset.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    await Promise.all([group.updateComplete, reset.updateComplete]);
    const afterReset = [...new FormData(form).entries()];

    form.remove();
    return { events, afterSubmit, afterReset, resetValue: group.value };
  });

  expect(result.events).toEqual([
    [
      ["topics", "email"],
      ["topics", "product"],
      ["intent", "save"],
    ],
  ]);
  // The temporary submitter input is gone once the submit event has run.
  expect(result.afterSubmit).toEqual([
    ["topics", "email"],
    ["topics", "product"],
  ]);
  expect(result.afterReset).toEqual([]);
  expect(result.resetValue).toEqual([]);
});

test("the component playground has no serious axe violations", async ({ page }) => {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});

test("the chat docs demo has no serious axe violations", async ({ page }) => {
  await page.goto("/docs/#/chat");
  await page.waitForFunction(() => customElements.get("anga-message") !== undefined);

  const results = await new AxeBuilder({ page }).include("#docs-chat").analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
