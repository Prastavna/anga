/**
 * Manifest fixtures added after the original table. A component owns one file
 * so adding it does not edit the shared manifest test.
 */
import { timeInputFixture } from "./time-input.ts";
import { iconFixture } from "./icon.ts";
import { maskedInputFixture } from "./masked-input.ts";
import { fileUploadFixture } from "./file-upload.ts";
import { numberInputFixture } from "./number-input.ts";
import { dataTableFixture } from "./data-table.ts";
import { treeFixture } from "./tree.ts";
import { infiniteScrollFixture } from "./infinite-scroll.ts";
import { multiSelectFixture } from "./multi-select.ts";
import { stepperFixture } from "./stepper.ts";
import { timelineFixture } from "./timeline.ts";
import { tourFixture } from "./tour.ts";
import { descriptionsFixture } from "./descriptions.ts";
import { statisticFixture } from "./statistic.ts";
import { listFixture } from "./list.ts";
import { colorPickerFixture } from "./color-picker.ts";
import { buttonGroupFixture } from "./button-group.ts";
import { splitButtonFixture } from "./split-button.ts";
import { avatarGroupFixture } from "./avatar-group.ts";
import { ratingFixture } from "./rating.ts";
import { chartFixture } from "./chart.ts";
import { depthChartFixture } from "./depth-chart.ts";
import { pieChartFixture } from "./pie-chart.ts";
import { scatterChartFixture } from "./scatter-chart.ts";
import { financialChartFixture } from "./financial-chart.ts";
import { footprintChartFixture } from "./footprint-chart.ts";
import { heatmapChartFixture } from "./heatmap-chart.ts";
import { gaugeChartFixture } from "./gauge-chart.ts";
import { treemapChartFixture } from "./treemap-chart.ts";
import { funnelChartFixture } from "./funnel-chart.ts";
import { waterfallChartFixture } from "./waterfall-chart.ts";
import { radarChartFixture } from "./radar-chart.ts";

export const fixtures: Record<string, Record<string, unknown>> = {
  "anga-icon": iconFixture,
  "anga-time-input": timeInputFixture,
  "anga-masked-input": maskedInputFixture,
  "anga-file-upload": fileUploadFixture,
  "anga-number-input": numberInputFixture,
  "anga-data-table": dataTableFixture,
  "anga-tree": treeFixture,
  "anga-infinite-scroll": infiniteScrollFixture,
  "anga-multi-select": multiSelectFixture,
  "anga-stepper": stepperFixture,
  "anga-timeline": timelineFixture,
  "anga-tour": tourFixture,
  "anga-descriptions": descriptionsFixture,
  "anga-statistic": statisticFixture,
  "anga-list": listFixture,
  "anga-color-picker": colorPickerFixture,
  "anga-button-group": buttonGroupFixture,
  "anga-split-button": splitButtonFixture,
  "anga-avatar-group": avatarGroupFixture,
  "anga-rating": ratingFixture,
  "anga-chart": chartFixture,
  "anga-depth-chart": depthChartFixture,
  "anga-pie-chart": pieChartFixture,
  "anga-scatter-chart": scatterChartFixture,
  "anga-financial-chart": financialChartFixture,
  "anga-footprint-chart": footprintChartFixture,
  "anga-heatmap-chart": heatmapChartFixture,
  "anga-radar-chart": radarChartFixture,
  "anga-gauge-chart": gaugeChartFixture,
  "anga-treemap-chart": treemapChartFixture,
  "anga-funnel-chart": funnelChartFixture,
  "anga-waterfall-chart": waterfallChartFixture,
};
