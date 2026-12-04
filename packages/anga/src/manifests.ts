import { comboboxManifest } from "./web/combobox/manifest.ts";
import { dialogManifest } from "./web/dialog/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { menuItemManifest, menuManifest, menuSeparatorManifest } from "./web/menu/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";
import { tooltipManifest } from "./web/tooltip/manifest.ts";

/** Every documented element, in display order. Used by docs and the generator. */
export const manifests = [
  inputManifest,
  switchManifest,
  comboboxManifest,
  tabsManifest,
  tabManifest,
  tabPanelManifest,
  dialogManifest,
  menuManifest,
  menuItemManifest,
  menuSeparatorManifest,
  tooltipManifest,
] as const;

export type { ComponentManifest } from "./core/manifest.ts";
export { defineManifest } from "./core/manifest.ts";
