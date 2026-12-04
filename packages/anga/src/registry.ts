import type { ComponentManifest } from "./core/manifest.ts";
import { comboboxManifest } from "./web/combobox/manifest.ts";
import { dialogManifest } from "./web/dialog/manifest.ts";
import { inputManifest } from "./web/input/manifest.ts";
import { menuItemManifest, menuManifest, menuSeparatorManifest } from "./web/menu/manifest.ts";
import { switchManifest } from "./web/switch/manifest.ts";
import { tabManifest, tabPanelManifest, tabsManifest } from "./web/tabs/manifest.ts";
import { tooltipManifest } from "./web/tooltip/manifest.ts";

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
];
