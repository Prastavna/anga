import { dialogManifest } from "./web/dialog/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";

/** Every documented element, in display order. Used by docs and the generator. */
export const manifests = [
  inputManifest,
  switchManifest,
  tabsManifest,
  tabManifest,
  tabPanelManifest,
  dialogManifest,
] as const;

export type { ComponentManifest } from "./core/manifest.ts";
export { defineManifest } from "./core/manifest.ts";
