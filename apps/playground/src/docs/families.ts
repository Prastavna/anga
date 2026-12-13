export interface ComponentEntry {
  slug: string;
  title: string;
}

export interface ComponentFamily {
  name: string;
  blurb: string;
  items: ComponentEntry[];
}

/**
 * The catalogue taxonomy. Keep every reference page in exactly one family so
 * the docs sidebar, the overview cards and the playground index agree.
 */
export const families: ComponentFamily[] = [
  {
    name: "Foundation",
    blurb: "Display primitives and the small pieces pages are built from.",
    items: [
      { slug: "card", title: "Card" },
      { slug: "badge", title: "Badge" },
      { slug: "avatar", title: "Avatar" },
      { slug: "avatar-group", title: "AvatarGroup" },
      { slug: "skeleton", title: "Skeleton" },
      { slug: "separator", title: "Separator" },
      { slug: "label", title: "Label" },
      { slug: "empty", title: "Empty" },
      { slug: "item", title: "Item" },
      { slug: "kbd", title: "Kbd" },
      { slug: "icon", title: "Icon" },
      { slug: "prose", title: "Prose" },
      { slug: "aspect-ratio", title: "AspectRatio" },
      { slug: "direction", title: "Direction" },
      { slug: "descriptions", title: "Descriptions" },
    ],
  },
  {
    name: "Buttons and actions",
    blurb: "Triggers for a single action, and toggles for a mode.",
    items: [
      { slug: "button", title: "Button" },
      { slug: "toggle", title: "Toggle" },
      { slug: "toggle-group", title: "ToggleGroup" },
      { slug: "button-group", title: "ButtonGroup" },
      { slug: "split-button", title: "SplitButton" },
    ],
  },
  {
    name: "Forms",
    blurb: "Fields, pickers and validation that submit as native form data.",
    items: [
      { slug: "input", title: "Input" },
      { slug: "textarea", title: "Textarea" },
      { slug: "select", title: "Select" },
      { slug: "combobox", title: "Combobox" },
      { slug: "multi-select", title: "MultiSelect" },
      { slug: "checkbox", title: "Checkbox" },
      { slug: "checkbox-group", title: "Checkbox group" },
      { slug: "radio-group", title: "Radio group" },
      { slug: "switch", title: "Switch" },
      { slug: "slider", title: "Slider" },
      { slug: "rating", title: "Rating" },
      { slug: "input-group", title: "InputGroup" },
      { slug: "input-otp", title: "InputOtp" },
      { slug: "field", title: "Field" },
      { slug: "forms", title: "Forms & validation" },
      { slug: "calendar", title: "Calendar" },
      { slug: "date-picker", title: "DatePicker" },
      { slug: "date-range-picker", title: "DateRangePicker" },
      { slug: "time-input", title: "TimeInput" },
      { slug: "masked-input", title: "MaskedInput" },
      { slug: "file-upload", title: "File upload" },
      { slug: "number-input", title: "Number input" },
      { slug: "color-picker", title: "ColorPicker" },
    ],
  },
  {
    name: "Overlays",
    blurb: "Surfaces in the top layer: dialogs, popovers and hover cards.",
    items: [
      { slug: "dialog", title: "Dialog" },
      { slug: "alert-dialog", title: "AlertDialog" },
      { slug: "sheet", title: "Sheet" },
      { slug: "drawer", title: "Drawer" },
      { slug: "popover", title: "Popover" },
      { slug: "tooltip", title: "Tooltip" },
      { slug: "hover-card", title: "HoverCard" },
      { slug: "context-menu", title: "ContextMenu" },
      { slug: "tour", title: "Tour" },
    ],
  },
  {
    name: "Menus and navigation",
    blurb: "Command lists and the paths that move between pages.",
    items: [
      { slug: "menu", title: "Menu" },
      { slug: "menu-label", title: "MenuLabel" },
      { slug: "menu-group", title: "MenuGroup" },
      { slug: "menubar", title: "Menubar" },
      { slug: "command", title: "Command" },
      { slug: "navigation-menu", title: "NavigationMenu" },
      { slug: "navigation-menu-item", title: "NavigationMenuItem" },
      { slug: "breadcrumb", title: "Breadcrumb" },
      { slug: "pagination", title: "Pagination" },
      { slug: "stepper", title: "Stepper" },
    ],
  },
  {
    name: "Disclosure and layout",
    blurb: "Sections that open, scroll, split or collapse.",
    items: [
      { slug: "tabs", title: "Tabs" },
      { slug: "accordion", title: "Accordion" },
      { slug: "accordion-item", title: "AccordionItem" },
      { slug: "collapsible", title: "Collapsible" },
      { slug: "disclosure", title: "Disclosure" },
      { slug: "scroll-area", title: "ScrollArea" },
      { slug: "resizable", title: "Resizable" },
      { slug: "carousel", title: "Carousel" },
      { slug: "sidebar", title: "Sidebar" },
      { slug: "infinite-scroll", title: "InfiniteScroll" },
    ],
  },
  {
    name: "Feedback and status",
    blurb: "Messages, progress and transient notices.",
    items: [
      { slug: "alert", title: "Alert" },
      { slug: "toast", title: "Toast" },
      { slug: "toaster", title: "Toaster" },
      { slug: "progress", title: "Progress" },
      { slug: "timeline", title: "Timeline" },
    ],
  },
  {
    name: "Data display",
    blurb: "Tabular and charted data with sorting and selection.",
    items: [
      { slug: "table", title: "Table" },
      { slug: "data-table", title: "DataTable" },
      { slug: "tree", title: "Tree" },
      { slug: "statistic", title: "Statistic" },
      { slug: "list", title: "List" },
      { slug: "chart", title: "Chart" },
      { slug: "pie-chart", title: "PieChart" },
      { slug: "scatter-chart", title: "ScatterChart" },
      { slug: "heatmap-chart", title: "HeatmapChart" },
      { slug: "radar-chart", title: "RadarChart" },
      { slug: "footprint-chart", title: "FootprintChart" },
      { slug: "gauge-chart", title: "GaugeChart" },
      { slug: "treemap-chart", title: "TreemapChart" },
      { slug: "funnel-chart", title: "FunnelChart" },
      { slug: "waterfall-chart", title: "WaterfallChart" },
      { slug: "depth-chart", title: "DepthChart" },
      { slug: "financial-chart", title: "FinancialChart" },
    ],
  },
  {
    name: "AI surfaces",
    blurb: "Chat, code and reasoning compositions.",
    items: [
      { slug: "chat", title: "Chat" },
      { slug: "code-block", title: "Code block" },
      { slug: "trace", title: "Trace" },
    ],
  },
];
