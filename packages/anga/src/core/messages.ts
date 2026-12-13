/**
 * UI strings that are not already exposed as props.
 *
 * Components read the catalog at render time, so an app can translate the
 * interface without patching every element. Per-instance props still win.
 */
export interface AngaMessages {
  close: string;
  dismiss: string;
  clear: string;
  clearTime: string;
  clearSelection: string;
  clearDate: string;
  clearDateRange: string;
  clearMonth: string;
  clearYear: string;
  chooseDate: string;
  chooseMonth: string;
  chooseYear: string;
  chooseDateRange: string;
  clearColour: string;
  attachFiles: string;
  searchRows: string;
  filterColumn: string;
  selectAllRows: string;
  selectRow: string;
  resizeColumn: string;
  previousPage: string;
  nextPage: string;
  firstPage: string;
  lastPage: string;
  pagination: string;
  pageOf: string;
  previousSlide: string;
  nextSlide: string;
  carousel: string;
  calendarName: string;
  increment: string;
  decrement: string;
  options: string;
  toggleSidebar: string;
  moreOptions: string;
  notifications: string;
  messages: string;
  jumpToLatest: string;
  chooseFiles: string;
  previous: string;
  next: string;
  done: string;
  closeTour: string;
  confirm: string;
  cancel: string;
  copy: string;
  copied: string;
  time: string;
  hour: string;
  minute: string;
  second: string;
  period: string;
  removeItem: string;
  remove: string;
  retryItem: string;
  uploadProgress: string;
  attachment: string;
  other: string;
  loading: string;
  columns: string;
  retry: string;
  groupRows: string;
  subtotal: string;
  sum: string;
  average: string;
  minimum: string;
  maximum: string;
  count: string;
  noValue: string;
  cellLabel: string;
  statusRunning: string;
  statusDone: string;
  statusError: string;
  statusPending: string;
  statusStep: string;
}

const defaults: AngaMessages = {
  close: "Close",
  dismiss: "Dismiss",
  clear: "Clear",
  clearTime: "Clear time",
  clearSelection: "Clear selection",
  clearDate: "Clear date",
  clearDateRange: "Clear date range",
  clearMonth: "Clear month",
  clearYear: "Clear year",
  chooseDate: "Choose a date",
  chooseMonth: "Choose a month",
  chooseYear: "Choose a year",
  chooseDateRange: "Choose a date range",
  clearColour: "Clear colour",
  attachFiles: "Attach files",
  searchRows: "Search rows",
  filterColumn: "Filter {column}",
  selectAllRows: "Select all rows",
  selectRow: "Select row {index}",
  resizeColumn: "Resize {column}",
  previousPage: "Previous page",
  nextPage: "Next page",
  firstPage: "First page",
  lastPage: "Last page",
  pagination: "Pagination",
  pageOf: "Page {page} of {pages}",
  previousSlide: "Previous slide",
  nextSlide: "Next slide",
  carousel: "Carousel",
  calendarName: "Calendar",
  increment: "Increment",
  decrement: "Decrement",
  options: "Options",
  toggleSidebar: "Toggle sidebar",
  moreOptions: "More options",
  notifications: "Notifications",
  messages: "Messages",
  jumpToLatest: "Jump to latest",
  chooseFiles: "Choose files",
  previous: "Previous",
  next: "Next",
  done: "Done",
  closeTour: "Close tour",
  confirm: "Confirm",
  cancel: "Cancel",
  copy: "Copy",
  copied: "Copied",
  time: "Time",
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  period: "AM/PM",
  removeItem: "Remove {label}",
  remove: "Remove",
  retryItem: "Retry {label}",
  uploadProgress: "{label} upload progress",
  attachment: "Attachment",
  other: "Other",
  loading: "Loading…",
  columns: "Columns",
  retry: "Retry",
  groupRows: "{count} rows",
  subtotal: "Subtotal",
  sum: "Sum",
  average: "Average",
  minimum: "Minimum",
  maximum: "Maximum",
  count: "Count",
  noValue: "(none)",
  cellLabel: "{column}, row {index}",
  statusRunning: "Running",
  statusDone: "Done",
  statusError: "Error",
  statusPending: "Pending",
  statusStep: "Step",
};

let catalog: AngaMessages = { ...defaults };

/** Merge a translation over the current catalog. */
export function configureMessages(overrides: Partial<AngaMessages>): void {
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) catalog[key as keyof AngaMessages] = value;
  }
}

/** Restore the English defaults. Useful in tests and after a locale switch. */
export function resetMessages(): void {
  catalog = { ...defaults };
}

/**
 * Read one message and fill `{name}` placeholders.
 *
 * A missing placeholder is kept as-is, so a translation with a typo is visible
 * rather than silently blank.
 */
export function message(key: keyof AngaMessages, values?: Record<string, string | number>): string {
  const template = catalog[key] ?? defaults[key];
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    values[name] === undefined ? match : String(values[name]),
  );
}
