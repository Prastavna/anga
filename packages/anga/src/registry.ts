import type { ComponentManifest } from "./core/manifest.ts";
import { dialogManifest } from "./web/dialog/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";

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
  { manifest: inputManifest, entry: "input/element.ts", className: "AngaInput" },
  { manifest: switchManifest, entry: "switch/element.ts", className: "AngaSwitch" },
  { manifest: tabsManifest, entry: "tabs/tabs-element.ts", className: "AngaTabs" },
  { manifest: tabManifest, entry: "tabs/tab-element.ts", className: "AngaTab" },
  { manifest: tabPanelManifest, entry: "tabs/panel-element.ts", className: "AngaTabPanel" },
  { manifest: dialogManifest, entry: "dialog/element.ts", className: "AngaDialog" },
];
