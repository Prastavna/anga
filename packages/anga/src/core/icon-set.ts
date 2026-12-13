import {
  check,
  copy,
  download,
  edit,
  minus,
  plus,
  save,
  search,
  trash,
  upload,
  x,
} from "@prastavna/icons/actions";
import {
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  arrowUpDown,
  chevronDown,
  chevronLeft,
  chevronRight,
  chevronUp,
  chevronsUpDown,
} from "@prastavna/icons/arrows";
import { bell, mail, user } from "@prastavna/icons/communication";
import { file, folder } from "@prastavna/icons/files";
import {
  externalLink,
  home,
  menu,
  moreHorizontal,
  panelLeft,
  panelRight,
} from "@prastavna/icons/navigation";
import { pause, play } from "@prastavna/icons/player";
import { calendar, clock } from "@prastavna/icons/time";
import { alertTriangle, eye, eyeOff, helpCircle, info, settings, star } from "@prastavna/icons/ui";

import { registerIcons } from "./icons.ts";

/**
 * The icons that ship with ANGA.
 *
 * The list covers the controls and the common page affordances. It is
 * intentionally small: apps register the rest from `@prastavna/icons` or their
 * own set, so the base bundle stays predictable.
 */
export const coreIcons = {
  check,
  copy,
  download,
  edit,
  minus,
  plus,
  save,
  search,
  trash,
  upload,
  x,
  "arrow-down": arrowDown,
  "arrow-left": arrowLeft,
  "arrow-right": arrowRight,
  "arrow-up": arrowUp,
  "arrow-up-down": arrowUpDown,
  "chevron-down": chevronDown,
  "chevron-left": chevronLeft,
  "chevron-right": chevronRight,
  "chevron-up": chevronUp,
  "chevrons-up-down": chevronsUpDown,
  bell,
  mail,
  user,
  file,
  folder,
  "external-link": externalLink,
  home,
  menu,
  "more-horizontal": moreHorizontal,
  "panel-left": panelLeft,
  "panel-right": panelRight,
  pause,
  play,
  calendar,
  clock,
  "alert-triangle": alertTriangle,
  eye,
  "eye-off": eyeOff,
  "help-circle": helpCircle,
  info,
  settings,
  star,
} as const;

registerIcons(coreIcons);
