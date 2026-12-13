import type { DocsPage } from "../content.ts";
import { iconPage } from "./icon.ts";
import { timeInputPage } from "./time-input.ts";
import { maskedInputPage } from "./masked-input.ts";
import { fileUploadPage } from "./file-upload.ts";
import { numberInputPage } from "./number-input.ts";
import { dataTablePage } from "./data-table.ts";
import { treePage } from "./tree.ts";
import { infiniteScrollPage } from "./infinite-scroll.ts";
import { multiSelectPage } from "./multi-select.ts";
import { stepperPage } from "./stepper.ts";
import { timelinePage } from "./timeline.ts";
import { tourPage } from "./tour.ts";
import { descriptionsPage } from "./descriptions.ts";
import { statisticPage } from "./statistic.ts";
import { listPage } from "./list.ts";
import { colorPickerPage } from "./color-picker.ts";
import { buttonGroupPage } from "./button-group.ts";
import { splitButtonPage } from "./split-button.ts";
import { avatarGroupPage } from "./avatar-group.ts";
import { ratingPage } from "./rating.ts";
import { chartPage } from "./chart.ts";
import { pieChartPage } from "./pie-chart.ts";
import { scatterChartPage } from "./scatter-chart.ts";
import { depthChartPage } from "./depth-chart.ts";
import { financialChartPage } from "./financial-chart.ts";
import { heatmapChartPage } from "./heatmap-chart.ts";
import { radarChartPage } from "./radar-chart.ts";
import { footprintChartPage } from "./footprint-chart.ts";
import { gaugeChartPage } from "./gauge-chart.ts";
import { treemapChartPage } from "./treemap-chart.ts";
import { funnelChartPage } from "./funnel-chart.ts";
import { waterfallChartPage } from "./waterfall-chart.ts";

/**
 * Pages added after the original catalogue. Each page lives in its own module
 * so a component change touches one file, not the 7k-line content file.
 */
export const newPages: DocsPage[] = [
  iconPage,
  timeInputPage,
  maskedInputPage,
  fileUploadPage,
  numberInputPage,
  dataTablePage,
  treePage,
  infiniteScrollPage,
  multiSelectPage,
  stepperPage,
  timelinePage,
  tourPage,
  descriptionsPage,
  statisticPage,
  listPage,
  colorPickerPage,
  buttonGroupPage,
  splitButtonPage,
  avatarGroupPage,
  ratingPage,
  chartPage,
  pieChartPage,
  scatterChartPage,
  depthChartPage,
  financialChartPage,
  heatmapChartPage,
  radarChartPage,
  footprintChartPage,
  gaugeChartPage,
  treemapChartPage,
  funnelChartPage,
  waterfallChartPage,
];
