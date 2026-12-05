import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  Checkbox,
  Combobox,
  Dialog,
  Input,
  Menu,
  MenuItem,
  RadioGroup,
  Select,
  Switch,
  Tab,
  TabPanel,
  Tabs,
  Textarea,
  Tooltip,
} from "../src/react/index.ts";
import type { AngaCheckbox } from "../src/web/checkbox/element.ts";
import type { AngaCombobox } from "../src/web/combobox/element.ts";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaMenu } from "../src/web/menu/element.ts";
import type { AngaRadioGroup } from "../src/web/radio-group/element.ts";
import type { AngaSelect } from "../src/web/select/element.ts";
import type { AngaTextarea } from "../src/web/textarea/element.ts";
import type { AngaTooltip } from "../src/web/tooltip/element.ts";
import {
  checkboxSpec,
  comboboxSpec,
  dialogSpec,
  inputSpec,
  menuSpec,
  radioGroupSpec,
  selectSpec,
  switchSpec,
  tabsDataSpec,
  tabsSpec,
  textareaSpec,
  tooltipSpec,
  type Flush,
  type Spec,
} from "./specs.ts";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function flush(element: HTMLElement): Flush {
  return async () => {
    const update = (element as unknown as { updateComplete?: Promise<unknown> }).updateComplete;
    if (update) await update;
    await tick();
  };
}

async function conform<T extends HTMLElement>(
  spec: Spec<T>,
  tag: string,
  ui: ReactNode,
): Promise<void> {
  const { container } = render(ui);
  const element = container.querySelector(tag) as T | null;
  expect(element).toBeTruthy();
  await flush(element!)();
  await spec.run(element!, flush(element!));
}

afterEach(() => {
  for (const dialog of document.querySelectorAll<AngaDialog>("anga-dialog[open]")) dialog.close();
  cleanup();
  document.documentElement.style.overflow = "";
});

describe("react adapters", () => {
  it("maps props to element properties and events to handlers", async () => {
    const seen: Array<{ value: string }> = [];
    const { container } = render(
      <Input label="Email" hint="h" required onInput={(event) => seen.push(event.detail)} />,
    );
    const element = container.querySelector("anga-input") as AngaInput;
    await flush(element)();

    expect(element.label).toBe("Email");
    expect(element.required).toBe(true);
    expect(element.hint).toBe("h");

    const control = element.shadowRoot!.querySelector("input")!;
    control.value = "ada";
    control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await flush(element)();
    expect(seen.at(-1)).toEqual({ value: "ada" });
  });

  it("anga-input behaves per spec", async () => {
    await conform(
      inputSpec,
      "anga-input",
      <Input label="Email" hint="We never share it." error="Enter an email" required />,
    );
  });

  it("anga-textarea behaves per spec", async () => {
    await conform<AngaTextarea>(
      textareaSpec,
      "anga-textarea",
      <Textarea label="Notes" hint="Markdown is fine." error="Too short" required />,
    );
  });

  it("anga-select behaves per spec", async () => {
    await conform<AngaSelect>(
      selectSpec,
      "anga-select",
      <Select label="Country" hint="Where you live" error="Choose one" />,
    );
  });

  it("anga-checkbox behaves per spec", async () => {
    await conform<AngaCheckbox>(
      checkboxSpec,
      "anga-checkbox",
      <Checkbox label="Email alerts" hint="At most one per day" />,
    );
  });

  it("anga-radio-group behaves per spec", async () => {
    await conform<AngaRadioGroup>(
      radioGroupSpec,
      "anga-radio-group",
      <RadioGroup label="Plan" hint="Change any time" error="Pick a plan" />,
    );
  });

  it("anga-switch behaves per spec", async () => {
    await conform(switchSpec, "anga-switch", <Switch label="Notifications" />);
  });

  it("anga-tabs behaves per spec", async () => {
    await conform(
      tabsSpec,
      "anga-tabs",
      <Tabs label="Sections">
        <Tab slot="tab" panel="one">
          One
        </Tab>
        <Tab slot="tab" panel="two">
          Two
        </Tab>
        <Tab slot="tab" panel="three">
          Three
        </Tab>
        <TabPanel name="one">Panel one</TabPanel>
        <TabPanel name="two">Panel two</TabPanel>
        <TabPanel name="three">Panel three</TabPanel>
      </Tabs>,
    );
  });

  it("anga-dialog behaves per spec", async () => {
    await conform(
      dialogSpec,
      "anga-dialog",
      <Dialog open label="Delete project">
        <h2 slot="title">Delete project</h2>
        <p>This cannot be undone.</p>
      </Dialog>,
    );
  });

  it("fires onClose when the dialog closes", async () => {
    const closes: unknown[] = [];
    const { container } = render(
      <Dialog open label="x" onClose={() => closes.push(true)}>
        body
      </Dialog>,
    );
    const element = container.querySelector("anga-dialog") as AngaDialog;
    await flush(element)();
    element.close();
    await flush(element)();
    expect(closes).toHaveLength(1);
  });

  it("anga-tabs accepts data-driven tabs", async () => {
    await conform(
      tabsDataSpec,
      "anga-tabs",
      <Tabs
        label="Sections"
        tabs={[
          { value: "one", label: "One" },
          { value: "two", label: "Two" },
          { value: "three", label: "Three" },
        ]}
      >
        <TabPanel name="one">Panel one</TabPanel>
        <TabPanel name="two">Panel two</TabPanel>
        <TabPanel name="three">Panel three</TabPanel>
      </Tabs>,
    );
  });

  it("anga-combobox behaves per spec", async () => {
    await conform<AngaCombobox>(comboboxSpec, "anga-combobox", <Combobox label="City" />);
  });

  it("anga-menu behaves per spec", async () => {
    await conform<AngaMenu>(
      menuSpec,
      "anga-menu",
      <Menu label="Actions">
        <button slot="trigger" type="button">
          Open
        </button>
        <MenuItem value="a">Alpha</MenuItem>
        <MenuItem value="b">Beta</MenuItem>
        <MenuItem value="c" disabled>
          Gamma
        </MenuItem>
      </Menu>,
    );
  });

  it("anga-tooltip behaves per spec", async () => {
    await conform<AngaTooltip>(
      tooltipSpec,
      "anga-tooltip",
      <Tooltip content="Deletes the project">
        <button type="button">Delete</button>
      </Tooltip>,
    );
  });
});
