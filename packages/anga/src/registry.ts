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
import { fieldManifest } from "./web/field/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { inputGroupManifest } from "./web/input-group/manifest.ts";
import { inputOtpManifest } from "./web/input-otp/manifest.ts";
import { iconManifest } from "./web/icon/manifest.ts";
import { labelManifest } from "./web/label/manifest.ts";
import { markerManifest } from "./web/marker/manifest.ts";
import {
  menuGroupManifest,
  menuItemManifest,
  menuLabelManifest,
  menuManifest,
  menuSeparatorManifest,
  submenuManifest,
} from "./web/menu/manifest.ts";
import { messageManifest } from "./web/message/manifest.ts";
import { messageItemManifest, messageScrollerManifest } from "./web/message-scroller/manifest.ts";
import { popoverManifest } from "./web/popover/manifest.ts";
import { promptInputManifest } from "./web/prompt-input/manifest.ts";
import { progressManifest } from "./web/progress/manifest.ts";
import { radioGroupManifest } from "./web/radio-group/manifest.ts";
import { selectManifest } from "./web/select/manifest.ts";
import { separatorManifest } from "./web/separator/manifest.ts";
import { skeletonManifest } from "./web/skeleton/manifest.ts";
import { sliderManifest } from "./web/slider/manifest.ts";
import { spinnerManifest } from "./web/spinner/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";
import { textareaManifest } from "./web/textarea/manifest.ts";
import { toggleManifest } from "./web/toggle/manifest.ts";
import { toggleGroupManifest } from "./web/toggle-group/manifest.ts";
import { tooltipManifest } from "./web/tooltip/manifest.ts";
import { traceManifest } from "./web/trace/manifest.ts";
import { traceItemManifest } from "./web/trace-item/manifest.ts";

import { tableManifest } from "./web/table/manifest.ts";
import { dataTableManifest } from "./web/data-table/manifest.ts";
import { paginationManifest } from "./web/pagination/manifest.ts";
import { breadcrumbManifest } from "./web/breadcrumb/manifest.ts";
import { calendarManifest } from "./web/calendar/manifest.ts";
import { datePickerManifest } from "./web/date-picker/manifest.ts";
import { dateRangePickerManifest } from "./web/date-range-picker/manifest.ts";
import { commandManifest } from "./web/command/manifest.ts";
import { proseManifest } from "./web/prose/manifest.ts";
import { kbdManifest } from "./web/kbd/manifest.ts";
import { itemManifest } from "./web/item/manifest.ts";
import { aspectRatioManifest } from "./web/aspect-ratio/manifest.ts";
import { directionManifest } from "./web/direction/manifest.ts";
import { chartManifest } from "./web/chart/manifest.ts";
import { depthChartManifest } from "./web/depth-chart/manifest.ts";
import { pieChartManifest } from "./web/pie-chart/manifest.ts";
import { scatterChartManifest } from "./web/scatter-chart/manifest.ts";
import { financialChartManifest } from "./web/financial-chart/manifest.ts";
import { heatmapChartManifest } from "./web/heatmap-chart/manifest.ts";
import { footprintChartManifest } from "./web/footprint-chart/manifest.ts";
import { gaugeChartManifest } from "./web/gauge-chart/manifest.ts";
import { treemapChartManifest } from "./web/treemap-chart/manifest.ts";
import { funnelChartManifest } from "./web/funnel-chart/manifest.ts";
import { waterfallChartManifest } from "./web/waterfall-chart/manifest.ts";
import { radarChartManifest } from "./web/radar-chart/manifest.ts";
import { toastManifest } from "./web/toast/manifest.ts";
import { toasterManifest } from "./web/toaster/manifest.ts";
import { sheetManifest } from "./web/sheet/manifest.ts";
import { alertDialogManifest } from "./web/alert-dialog/manifest.ts";
import { drawerManifest } from "./web/drawer/manifest.ts";
import { hoverCardManifest } from "./web/hover-card/manifest.ts";
import { contextMenuManifest } from "./web/context-menu/manifest.ts";
import { menubarManifest } from "./web/menubar/manifest.ts";

import { scrollAreaManifest } from "./web/scroll-area/manifest.ts";
import { resizableManifest } from "./web/resizable/manifest.ts";
import { carouselManifest } from "./web/carousel/manifest.ts";

import { navigationMenuManifest } from "./web/navigation-menu/manifest.ts";
import { navigationMenuItemManifest } from "./web/navigation-menu-item/manifest.ts";
import { accordionManifest } from "./web/accordion/manifest.ts";
import { accordionItemManifest } from "./web/accordion-item/manifest.ts";
import { collapsibleManifest } from "./web/collapsible/manifest.ts";

import { sidebarManifest } from "./web/sidebar/manifest.ts";
import { timeInputManifest } from "./web/time-input/manifest.ts";
import { maskedInputManifest } from "./web/masked-input/manifest.ts";
import { fileUploadManifest } from "./web/file-upload/manifest.ts";
import { numberInputManifest } from "./web/number-input/manifest.ts";
import { treeManifest } from "./web/tree/manifest.ts";
import { infiniteScrollManifest } from "./web/infinite-scroll/manifest.ts";
import { multiSelectManifest } from "./web/multi-select/manifest.ts";
import { stepperManifest } from "./web/stepper/manifest.ts";
import { timelineManifest } from "./web/timeline/manifest.ts";
import { tourManifest } from "./web/tour/manifest.ts";
import { descriptionsManifest } from "./web/descriptions/manifest.ts";
import { statisticManifest } from "./web/statistic/manifest.ts";
import { listManifest } from "./web/list/manifest.ts";
import { colorPickerManifest } from "./web/color-picker/manifest.ts";
import { buttonGroupManifest } from "./web/button-group/manifest.ts";
import { splitButtonManifest } from "./web/split-button/manifest.ts";
import { avatarGroupManifest } from "./web/avatar-group/manifest.ts";
import { ratingManifest } from "./web/rating/manifest.ts";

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
  { manifest: menuLabelManifest, entry: "menu/label-element.ts", className: "AngaMenuLabel" },
  { manifest: menuGroupManifest, entry: "menu/group-element.ts", className: "AngaMenuGroup" },
  {
    manifest: submenuManifest,
    entry: "menu/submenu-element.ts",
    className: "AngaSubmenu",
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
  { manifest: fieldManifest, entry: "field/element.ts", className: "AngaField" },
  { manifest: sliderManifest, entry: "slider/element.ts", className: "AngaSlider" },
  { manifest: toggleManifest, entry: "toggle/element.ts", className: "AngaToggle" },
  {
    manifest: toggleGroupManifest,
    entry: "toggle-group/element.ts",
    className: "AngaToggleGroup",
  },
  { manifest: inputOtpManifest, entry: "input-otp/element.ts", className: "AngaInputOtp" },
  {
    manifest: inputGroupManifest,
    entry: "input-group/element.ts",
    className: "AngaInputGroup",
  },
  { manifest: tableManifest, entry: "table/element.ts", className: "AngaTable" },
  { manifest: dataTableManifest, entry: "data-table/element.ts", className: "AngaDataTable" },
  { manifest: paginationManifest, entry: "pagination/element.ts", className: "AngaPagination" },
  { manifest: breadcrumbManifest, entry: "breadcrumb/element.ts", className: "AngaBreadcrumb" },
  { manifest: calendarManifest, entry: "calendar/element.ts", className: "AngaCalendar" },
  { manifest: datePickerManifest, entry: "date-picker/element.ts", className: "AngaDatePicker" },
  {
    manifest: dateRangePickerManifest,
    entry: "date-range-picker/element.ts",
    className: "AngaDateRangePicker",
  },
  { manifest: commandManifest, entry: "command/element.ts", className: "AngaCommand" },
  { manifest: proseManifest, entry: "prose/element.ts", className: "AngaProse" },
  { manifest: kbdManifest, entry: "kbd/element.ts", className: "AngaKbd" },
  { manifest: iconManifest, entry: "icon/element.ts", className: "AngaIcon" },
  { manifest: itemManifest, entry: "item/element.ts", className: "AngaItem" },
  { manifest: aspectRatioManifest, entry: "aspect-ratio/element.ts", className: "AngaAspectRatio" },
  { manifest: directionManifest, entry: "direction/element.ts", className: "AngaDirection" },
  { manifest: chartManifest, entry: "chart/element.ts", className: "AngaChart" },
  { manifest: depthChartManifest, entry: "depth-chart/element.ts", className: "AngaDepthChart" },
  { manifest: pieChartManifest, entry: "pie-chart/element.ts", className: "AngaPieChart" },
  {
    manifest: scatterChartManifest,
    entry: "scatter-chart/element.ts",
    className: "AngaScatterChart",
  },
  {
    manifest: financialChartManifest,
    entry: "financial-chart/element.ts",
    className: "AngaFinancialChart",
  },
  {
    manifest: heatmapChartManifest,
    entry: "heatmap-chart/element.ts",
    className: "AngaHeatmapChart",
  },
  {
    manifest: radarChartManifest,
    entry: "radar-chart/element.ts",
    className: "AngaRadarChart",
  },
  {
    manifest: footprintChartManifest,
    entry: "footprint-chart/element.ts",
    className: "AngaFootprintChart",
  },
  {
    manifest: gaugeChartManifest,
    entry: "gauge-chart/element.ts",
    className: "AngaGaugeChart",
  },
  {
    manifest: treemapChartManifest,
    entry: "treemap-chart/element.ts",
    className: "AngaTreemapChart",
  },
  {
    manifest: funnelChartManifest,
    entry: "funnel-chart/element.ts",
    className: "AngaFunnelChart",
  },
  {
    manifest: waterfallChartManifest,
    entry: "waterfall-chart/element.ts",
    className: "AngaWaterfallChart",
  },
  { manifest: toastManifest, entry: "toast/element.ts", className: "AngaToast" },
  { manifest: toasterManifest, entry: "toaster/element.ts", className: "AngaToaster" },
  { manifest: sheetManifest, entry: "sheet/element.ts", className: "AngaSheet" },
  { manifest: alertDialogManifest, entry: "alert-dialog/element.ts", className: "AngaAlertDialog" },
  { manifest: drawerManifest, entry: "drawer/element.ts", className: "AngaDrawer" },
  { manifest: hoverCardManifest, entry: "hover-card/element.ts", className: "AngaHoverCard" },
  { manifest: contextMenuManifest, entry: "context-menu/element.ts", className: "AngaContextMenu" },
  { manifest: menubarManifest, entry: "menubar/element.ts", className: "AngaMenubar" },
  { manifest: scrollAreaManifest, entry: "scroll-area/element.ts", className: "AngaScrollArea" },
  { manifest: resizableManifest, entry: "resizable/element.ts", className: "AngaResizable" },
  { manifest: carouselManifest, entry: "carousel/element.ts", className: "AngaCarousel" },
  {
    manifest: navigationMenuManifest,
    entry: "navigation-menu/element.ts",
    className: "AngaNavigationMenu",
  },
  {
    manifest: navigationMenuItemManifest,
    entry: "navigation-menu-item/element.ts",
    className: "AngaNavigationMenuItem",
  },
  { manifest: accordionManifest, entry: "accordion/element.ts", className: "AngaAccordion" },
  {
    manifest: accordionItemManifest,
    entry: "accordion-item/element.ts",
    className: "AngaAccordionItem",
  },
  { manifest: collapsibleManifest, entry: "collapsible/element.ts", className: "AngaCollapsible" },
  { manifest: sidebarManifest, entry: "sidebar/element.ts", className: "AngaSidebar" },
  { manifest: timeInputManifest, entry: "time-input/element.ts", className: "AngaTimeInput" },
  {
    manifest: maskedInputManifest,
    entry: "masked-input/element.ts",
    className: "AngaMaskedInput",
  },
  { manifest: fileUploadManifest, entry: "file-upload/element.ts", className: "AngaFileUpload" },
  {
    manifest: numberInputManifest,
    entry: "number-input/element.ts",
    className: "AngaNumberInput",
  },
  { manifest: treeManifest, entry: "tree/element.ts", className: "AngaTree" },
  {
    manifest: infiniteScrollManifest,
    entry: "infinite-scroll/element.ts",
    className: "AngaInfiniteScroll",
  },
  {
    manifest: multiSelectManifest,
    entry: "multi-select/element.ts",
    className: "AngaMultiSelect",
  },
  { manifest: stepperManifest, entry: "stepper/element.ts", className: "AngaStepper" },
  { manifest: timelineManifest, entry: "timeline/element.ts", className: "AngaTimeline" },
  { manifest: tourManifest, entry: "tour/element.ts", className: "AngaTour" },
  {
    manifest: descriptionsManifest,
    entry: "descriptions/element.ts",
    className: "AngaDescriptions",
  },
  { manifest: statisticManifest, entry: "statistic/element.ts", className: "AngaStatistic" },
  { manifest: listManifest, entry: "list/element.ts", className: "AngaList" },
  {
    manifest: colorPickerManifest,
    entry: "color-picker/element.ts",
    className: "AngaColorPicker",
  },
  { manifest: buttonGroupManifest, entry: "button-group/element.ts", className: "AngaButtonGroup" },
  { manifest: splitButtonManifest, entry: "split-button/element.ts", className: "AngaSplitButton" },
  { manifest: avatarGroupManifest, entry: "avatar-group/element.ts", className: "AngaAvatarGroup" },
  { manifest: ratingManifest, entry: "rating/element.ts", className: "AngaRating" },
];
