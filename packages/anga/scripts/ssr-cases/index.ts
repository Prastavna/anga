import type { SsrCase } from "./types.ts";
import { iconCase } from "./icon.ts";
import { timeInputCase } from "./time-input.ts";
import { maskedInputCase } from "./masked-input.ts";
import { fileUploadCase } from "./file-upload.ts";
import { numberInputCase } from "./number-input.ts";
import { dataTableCase } from "./data-table.ts";
import { treeCase, treeCheckableCase } from "./tree.ts";
import { infiniteScrollCase } from "./infinite-scroll.ts";
import { multiSelectCase } from "./multi-select.ts";
import { stepperCase } from "./stepper.ts";
import { timelineCase } from "./timeline.ts";
import { tourCase } from "./tour.ts";
import { descriptionsCase } from "./descriptions.ts";
import { statisticCase } from "./statistic.ts";
import { listCase } from "./list.ts";
import { colorPickerCase } from "./color-picker.ts";
import { buttonGroupCase } from "./button-group.ts";
import { splitButtonCase } from "./split-button.ts";
import { avatarGroupCase } from "./avatar-group.ts";
import { ratingCase } from "./rating.ts";
import { chartCase } from "./chart.ts";
import { depthChartCase } from "./depth-chart.ts";
import { pieChartCase } from "./pie-chart.ts";
import { scatterChartCase } from "./scatter-chart.ts";
import { financialChartCase } from "./financial-chart.ts";
import {
  footprintChartCase,
  funnelChartCase,
  gaugeChartCase,
  heatmapChartCase,
  radarChartCase,
  treemapChartCase,
  waterfallChartCase,
} from "./chart-family.ts";

/** SSR cases added after the original gate. One module per component. */
export const extraCases: SsrCase[] = [
  iconCase,
  timeInputCase,
  maskedInputCase,
  fileUploadCase,
  numberInputCase,
  dataTableCase,
  treeCase,
  treeCheckableCase,
  infiniteScrollCase,
  multiSelectCase,
  stepperCase,
  timelineCase,
  tourCase,
  descriptionsCase,
  statisticCase,
  listCase,
  colorPickerCase,
  buttonGroupCase,
  splitButtonCase,
  avatarGroupCase,
  ratingCase,
  chartCase,
  depthChartCase,
  pieChartCase,
  scatterChartCase,
  financialChartCase,
  heatmapChartCase,
  radarChartCase,
  footprintChartCase,
  gaugeChartCase,
  treemapChartCase,
  funnelChartCase,
  waterfallChartCase,
];
