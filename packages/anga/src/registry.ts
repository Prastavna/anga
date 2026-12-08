import type { ComponentManifest } from "./core/manifest.ts";
import { alertManifest } from "./web/alert/manifest.ts";
import { attachmentManifest } from "./web/attachment/manifest.ts";
import { avatarManifest } from "./web/avatar/manifest.ts";
import { badgeManifest } from "./web/badge/manifest.ts";
import { buttonManifest } from "./web/button/manifest.ts";
import { bubbleManifest } from "./web/bubble/manifest.ts";
import { cardManifest } from "./web/card/manifest.ts";
import { checkboxManifest } from "./web/checkbox/manifest.ts";
import { checkboxGroupManifest } from "./web/checkbox-group/manifest.ts";
import { codeBlockManifest } from "./web/code-block/manifest.ts";
import { comboboxManifest } from "./web/combobox/manifest.ts";
import { dialogManifest } from "./web/dialog/manifest.ts";
import { disclosureManifest } from "./web/disclosure/manifest.ts";
import { emptyManifest } from "./web/empty/manifest.ts";
import { errorSummaryManifest } from "./web/error-summary/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { labelManifest } from "./web/label/manifest.ts";
import { markerManifest } from "./web/marker/manifest.ts";
import { menuItemManifest, menuManifest, menuSeparatorManifest } from "./web/menu/manifest.ts";
import { messageManifest } from "./web/message/manifest.ts";
import { messageItemManifest, messageScrollerManifest } from "./web/message-scroller/manifest.ts";
import { popoverManifest } from "./web/popover/manifest.ts";
import { promptInputManifest } from "./web/prompt-input/manifest.ts";
import { progressManifest } from "./web/progress/manifest.ts";
import { radioGroupManifest } from "./web/radio-group/manifest.ts";
import { selectManifest } from "./web/select/manifest.ts";
import { separatorManifest } from "./web/separator/manifest.ts";
import { skeletonManifest } from "./web/skeleton/manifest.ts";
import { spinnerManifest } from "./web/spinner/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";
import { textareaManifest } from "./web/textarea/manifest.ts";
import { tooltipManifest } from "./web/tooltip/manifest.ts";
import { traceManifest } from "./web/trace/manifest.ts";
import { traceItemManifest } from "./web/trace-item/manifest.ts";

export interface AdapterEntry {
  manifest: ComponentManifest;
  /** Path under src/web that exports the element class. */
  entry: string;
  /** Exported class name. */
  className: string;
}

/**
 * Manifest-only registry. It must never import element modules: the generator
 * runs in Node, where customElements does not exist.
 */
export const adapters: AdapterEntry[] = [
  { manifest: buttonManifest, entry: "button/element.ts", className: "AngaButton" },
  { manifest: inputManifest, entry: "input/element.ts", className: "AngaInput" },
  { manifest: textareaManifest, entry: "textarea/element.ts", className: "AngaTextarea" },
  { manifest: selectManifest, entry: "select/element.ts", className: "AngaSelect" },
  { manifest: checkboxManifest, entry: "checkbox/element.ts", className: "AngaCheckbox" },
  {
    manifest: checkboxGroupManifest,
    entry: "checkbox-group/element.ts",
    className: "AngaCheckboxGroup",
  },
  { manifest: radioGroupManifest, entry: "radio-group/element.ts", className: "AngaRadioGroup" },
  { manifest: switchManifest, entry: "switch/element.ts", className: "AngaSwitch" },
  { manifest: comboboxManifest, entry: "combobox/element.ts", className: "AngaCombobox" },
  { manifest: tabsManifest, entry: "tabs/tabs-element.ts", className: "AngaTabs" },
  { manifest: tabManifest, entry: "tabs/tab-element.ts", className: "AngaTab" },
  { manifest: tabPanelManifest, entry: "tabs/panel-element.ts", className: "AngaTabPanel" },
  { manifest: dialogManifest, entry: "dialog/element.ts", className: "AngaDialog" },
  { manifest: menuManifest, entry: "menu/element.ts", className: "AngaMenu" },
  { manifest: menuItemManifest, entry: "menu/item-element.ts", className: "AngaMenuItem" },
  {
    manifest: menuSeparatorManifest,
    entry: "menu/separator-element.ts",
    className: "AngaMenuSeparator",
  },
  { manifest: tooltipManifest, entry: "tooltip/element.ts", className: "AngaTooltip" },
  {
    manifest: errorSummaryManifest,
    entry: "error-summary/element.ts",
    className: "AngaErrorSummary",
  },
  {
    manifest: messageScrollerManifest,
    entry: "message-scroller/element.ts",
    className: "AngaMessageScroller",
  },
  {
    manifest: messageItemManifest,
    entry: "message-scroller/item-element.ts",
    className: "AngaMessageItem",
  },
  { manifest: messageManifest, entry: "message/element.ts", className: "AngaMessage" },
  { manifest: bubbleManifest, entry: "bubble/element.ts", className: "AngaBubble" },
  { manifest: markerManifest, entry: "marker/element.ts", className: "AngaMarker" },
  { manifest: spinnerManifest, entry: "spinner/element.ts", className: "AngaSpinner" },
  {
    manifest: promptInputManifest,
    entry: "prompt-input/element.ts",
    className: "AngaPromptInput",
  },
  { manifest: attachmentManifest, entry: "attachment/element.ts", className: "AngaAttachment" },
  { manifest: disclosureManifest, entry: "disclosure/element.ts", className: "AngaDisclosure" },
  { manifest: progressManifest, entry: "progress/element.ts", className: "AngaProgress" },
  { manifest: popoverManifest, entry: "popover/element.ts", className: "AngaPopover" },
  { manifest: codeBlockManifest, entry: "code-block/element.ts", className: "AngaCodeBlock" },
  { manifest: traceManifest, entry: "trace/element.ts", className: "AngaTrace" },
  { manifest: traceItemManifest, entry: "trace-item/element.ts", className: "AngaTraceItem" },
  { manifest: alertManifest, entry: "alert/element.ts", className: "AngaAlert" },
  { manifest: avatarManifest, entry: "avatar/element.ts", className: "AngaAvatar" },
  { manifest: badgeManifest, entry: "badge/element.ts", className: "AngaBadge" },
  { manifest: cardManifest, entry: "card/element.ts", className: "AngaCard" },
  { manifest: emptyManifest, entry: "empty/element.ts", className: "AngaEmpty" },
  { manifest: labelManifest, entry: "label/element.ts", className: "AngaLabel" },
  { manifest: separatorManifest, entry: "separator/element.ts", className: "AngaSeparator" },
  { manifest: skeletonManifest, entry: "skeleton/element.ts", className: "AngaSkeleton" },
];
