import { afterEach, describe, it } from "vite-plus/test";
import "../src/web/index.ts";
import type { AngaAttachment } from "../src/web/attachment/element.ts";
import type { AngaButton } from "../src/web/button/element.ts";
import type { AngaBubble } from "../src/web/bubble/element.ts";
import type { AngaCheckbox } from "../src/web/checkbox/element.ts";
import type { AngaCheckboxGroup } from "../src/web/checkbox-group/element.ts";
import type { AngaCodeBlock } from "../src/web/code-block/element.ts";
import type { AngaCombobox } from "../src/web/combobox/element.ts";
import type { AngaDialog } from "../src/web/dialog/element.ts";
import type { AngaDisclosure } from "../src/web/disclosure/element.ts";
import type { AngaErrorSummary } from "../src/web/error-summary/element.ts";
import type { AngaInput } from "../src/web/input/element.ts";
import type { AngaMenu } from "../src/web/menu/element.ts";
import type { AngaMarker } from "../src/web/marker/element.ts";
import type { AngaMessage } from "../src/web/message/element.ts";
import type { AngaRadioGroup } from "../src/web/radio-group/element.ts";
import type { AngaMessageScroller } from "../src/web/message-scroller/element.ts";
import type { AngaPopover } from "../src/web/popover/element.ts";
import type { AngaProgress } from "../src/web/progress/element.ts";
import type { AngaPromptInput } from "../src/web/prompt-input/element.ts";
import type { AngaSelect } from "../src/web/select/element.ts";
import type { AngaSpinner } from "../src/web/spinner/element.ts";
import type { AngaSwitch } from "../src/web/switch/element.ts";
import type { AngaTabs } from "../src/web/tabs/tabs-element.ts";
import type { AngaTextarea } from "../src/web/textarea/element.ts";
import type { AngaTooltip } from "../src/web/tooltip/element.ts";
import type { AngaTrace } from "../src/web/trace/element.ts";
import type { AngaTraceItem } from "../src/web/trace-item/element.ts";
import {
  attachmentSpec,
  buttonSpec,
  bubbleSpec,
  checkboxGroupSpec,
  checkboxSpec,
  codeBlockSpec,
  comboboxSpec,
  dialogSpec,
  disclosureSpec,
  errorSummarySpec,
  inputSpec,
  markerSpec,
  menuSpec,
  messageScrollerSpec,
  messageSpec,
  popoverSpec,
  progressSpec,
  promptInputSpec,
  radioGroupSpec,
  selectSpec,
  spinnerSpec,
  switchSpec,
  tabsDataSpec,
  tabsSpec,
  textareaSpec,
  tooltipSpec,
  traceItemSpec,
  traceSpec,
} from "./specs.ts";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function settle(root: ParentNode = document): Promise<void> {
  await tick();
  const nodes = Array.from(root.querySelectorAll("*"));
  await Promise.all(
    nodes.map(async (node) => {
      const update = (node as unknown as { updateComplete?: Promise<unknown> }).updateComplete;
      if (update) await update;
    }),
  );
  await tick();
}

async function mount(html: string): Promise<HTMLDivElement> {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  await settle(host);
  return host;
}

afterEach(() => {
  for (const dialog of document.querySelectorAll<AngaDialog>("anga-dialog[open]")) dialog.close();
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
});

describe("web components", () => {
  it("anga-button behaves per spec", async () => {
    const host = await mount(`<anga-button>Save</anga-button>`);
    const el = host.querySelector("anga-button") as AngaButton;
    await buttonSpec.run(el, () => settle(host));
  });

  it("anga-input behaves per spec", async () => {
    const host = await mount(`
      <anga-input
        label="Email"
        hint="We never share it."
        error="Enter an email"
        required
      ></anga-input>
    `);
    const el = host.querySelector("anga-input") as AngaInput;
    await inputSpec.run(el, () => settle(host));
  });

  it("anga-textarea behaves per spec", async () => {
    const host = await mount(`
      <anga-textarea
        label="Notes"
        hint="Markdown is fine."
        error="Too short"
        required
      ></anga-textarea>
    `);
    const el = host.querySelector("anga-textarea") as AngaTextarea;
    await textareaSpec.run(el, () => settle(host));
  });

  it("anga-select behaves per spec", async () => {
    const host = await mount(`
      <anga-select label="Country" hint="Where you live" error="Choose one"></anga-select>
    `);
    const el = host.querySelector("anga-select") as AngaSelect;
    await selectSpec.run(el, () => settle(host));
  });

  it("anga-checkbox behaves per spec", async () => {
    const host = await mount(`
      <anga-checkbox label="Email alerts" hint="At most one per day"></anga-checkbox>
    `);
    const el = host.querySelector("anga-checkbox") as AngaCheckbox;
    await checkboxSpec.run(el, () => settle(host));
  });

  it("anga-checkbox-group behaves per spec", async () => {
    const host = await mount(`
      <anga-checkbox-group label="Topics" hint="Pick any" error="Pick one"></anga-checkbox-group>
    `);
    const el = host.querySelector("anga-checkbox-group") as AngaCheckboxGroup;
    await checkboxGroupSpec.run(el, () => settle(host));
  });

  it("anga-radio-group behaves per spec", async () => {
    const host = await mount(`
      <anga-radio-group label="Plan" hint="Change any time" error="Pick a plan"></anga-radio-group>
    `);
    const el = host.querySelector("anga-radio-group") as AngaRadioGroup;
    await radioGroupSpec.run(el, () => settle(host));
  });

  it("anga-switch behaves per spec", async () => {
    const host = await mount(`<anga-switch label="Notifications"></anga-switch>`);
    const el = host.querySelector("anga-switch") as AngaSwitch;
    await switchSpec.run(el, () => settle(host));
  });

  it("anga-tabs behaves per spec", async () => {
    const host = await mount(`
      <anga-tabs label="Sections">
        <anga-tab slot="tab" panel="one">One</anga-tab>
        <anga-tab slot="tab" panel="two">Two</anga-tab>
        <anga-tab slot="tab" panel="three">Three</anga-tab>
        <anga-tab-panel name="one">Panel one</anga-tab-panel>
        <anga-tab-panel name="two">Panel two</anga-tab-panel>
        <anga-tab-panel name="three">Panel three</anga-tab-panel>
      </anga-tabs>
    `);
    const el = host.querySelector("anga-tabs") as AngaTabs;
    await tabsSpec.run(el, () => settle(host));
  });

  it("anga-dialog behaves per spec", async () => {
    const host = await mount(`
      <anga-dialog open label="Delete project">
        <h2 slot="title">Delete project</h2>
        <p>This cannot be undone.</p>
      </anga-dialog>
    `);
    const el = host.querySelector("anga-dialog") as AngaDialog;
    await dialogSpec.run(el, () => settle(host));
  });

  it("anga-tabs accepts data-driven tabs", async () => {
    const host = await mount(`
      <anga-tabs label="Sections">
        <anga-tab-panel name="one">Panel one</anga-tab-panel>
        <anga-tab-panel name="two">Panel two</anga-tab-panel>
        <anga-tab-panel name="three">Panel three</anga-tab-panel>
      </anga-tabs>
    `);
    const el = host.querySelector("anga-tabs") as AngaTabs;
    await tabsDataSpec.run(el, () => settle(host));
  });

  it("anga-combobox behaves per spec", async () => {
    const host = await mount(`<anga-combobox label="City"></anga-combobox>`);
    const el = host.querySelector("anga-combobox") as AngaCombobox;
    await comboboxSpec.run(el, () => settle(host));
  });

  it("anga-menu behaves per spec", async () => {
    const host = await mount(`
      <anga-menu label="Actions">
        <button slot="trigger" type="button">Open</button>
        <anga-menu-item value="a">Alpha</anga-menu-item>
        <anga-menu-item value="b">Beta</anga-menu-item>
        <anga-menu-item value="c" disabled>Gamma</anga-menu-item>
      </anga-menu>
    `);
    const el = host.querySelector("anga-menu") as AngaMenu;
    await menuSpec.run(el, () => settle(host));
  });

  it("anga-tooltip behaves per spec", async () => {
    const host = await mount(`
      <anga-tooltip content="Deletes the project">
        <button type="button">Delete</button>
      </anga-tooltip>
    `);
    const el = host.querySelector("anga-tooltip") as AngaTooltip;
    await tooltipSpec.run(el, () => settle(host));
  });

  it("anga-error-summary behaves per spec", async () => {
    const host = await mount(`<anga-error-summary></anga-error-summary>`);
    const el = host.querySelector("anga-error-summary") as AngaErrorSummary;
    await errorSummarySpec.run(el, () => settle(host));
  });

  it("anga-message-scroller behaves per spec", async () => {
    const host = await mount(`
      <anga-message-scroller label="Conversation">
        <anga-message-item message-id="m1" scroll-anchor>Hello</anga-message-item>
        <anga-message-item message-id="m2">World</anga-message-item>
      </anga-message-scroller>
    `);
    const el = host.querySelector("anga-message-scroller") as AngaMessageScroller;
    await messageScrollerSpec.run(el, () => settle(host));
  });

  it("anga-spinner behaves per spec", async () => {
    const host = await mount(`<anga-spinner></anga-spinner>`);
    const el = host.querySelector("anga-spinner") as AngaSpinner;
    await spinnerSpec.run(el, () => settle(host));
  });

  it("anga-message behaves per spec", async () => {
    const host = await mount(`
      <anga-message>
        <anga-bubble><p>Hello</p></anga-bubble>
      </anga-message>
    `);
    const el = host.querySelector("anga-message") as AngaMessage;
    await messageSpec.run(el, () => settle(host));
  });

  it("anga-bubble behaves per spec", async () => {
    const host = await mount(`<anga-bubble><p>Hello</p></anga-bubble>`);
    const el = host.querySelector("anga-bubble") as AngaBubble;
    await bubbleSpec.run(el, () => settle(host));
  });

  it("anga-marker behaves per spec", async () => {
    const host = await mount(`<anga-marker>Thinking</anga-marker>`);
    const el = host.querySelector("anga-marker") as AngaMarker;
    await markerSpec.run(el, () => settle(host));
  });

  it("anga-prompt-input behaves per spec", async () => {
    const host = await mount(`<anga-prompt-input label="Message"></anga-prompt-input>`);
    const el = host.querySelector("anga-prompt-input") as AngaPromptInput;
    await promptInputSpec.run(el, () => settle(host));
  });

  it("anga-attachment behaves per spec", async () => {
    const host = await mount(`<anga-attachment name="brief.pdf"></anga-attachment>`);
    const el = host.querySelector("anga-attachment") as AngaAttachment;
    await attachmentSpec.run(el, () => settle(host));
  });

  it("anga-disclosure behaves per spec", async () => {
    const host = await mount(`<anga-disclosure summary="Details"></anga-disclosure>`);
    const el = host.querySelector("anga-disclosure") as AngaDisclosure;
    await disclosureSpec.run(el, () => settle(host));
  });

  it("anga-progress behaves per spec", async () => {
    const host = await mount(`<anga-progress label="Uploading"></anga-progress>`);
    const el = host.querySelector("anga-progress") as AngaProgress;
    await progressSpec.run(el, () => settle(host));
  });

  it("anga-popover behaves per spec", async () => {
    const host = await mount(`
      <anga-popover label="Citation">
        <button slot="trigger" type="button">Open</button>
        <p>Source</p>
      </anga-popover>
    `);
    const el = host.querySelector("anga-popover") as AngaPopover;
    await popoverSpec.run(el, () => settle(host));
  });

  it("anga-code-block behaves per spec", async () => {
    const host = await mount(`<anga-code-block></anga-code-block>`);
    const el = host.querySelector("anga-code-block") as AngaCodeBlock;
    await codeBlockSpec.run(el, () => settle(host));
  });

  it("anga-trace behaves per spec", async () => {
    const host = await mount(`
      <anga-trace label="Agent trace">
        <anga-trace-item title="Search" status="running" duration="1.2s">Read three files</anga-trace-item>
      </anga-trace>
    `);
    const el = host.querySelector("anga-trace") as AngaTrace;
    await traceSpec.run(el, () => settle(host));
  });

  it("anga-trace-item behaves per spec", async () => {
    const host = await mount(`
      <anga-trace-item title="Search" status="running" duration="1.2s">Read three files</anga-trace-item>
    `);
    const el = host.querySelector("anga-trace-item") as AngaTraceItem;
    await traceItemSpec.run(el, () => settle(host));
  });
});
