export type PropType = "string" | "number" | "boolean" | "array" | "object" | "function";

export interface PropSpec {
  /** Property name on the custom element. */
  name: string;
  type: PropType;
  /** Attribute name if it differs from the property name. */
  attribute?: string | false;
  /** Whether the property reflects back to an attribute. */
  reflect?: boolean;
  /** Initial value when nothing is provided. */
  default?: string | number | boolean;
  /** Whether this property is the Vue `v-model` target for the component. */
  model?: boolean;
  /** Event that carries the new value for `v-model`. */
  modelEvent?: string;
  description: string;
}

export interface EventSpec {
  /** Event name dispatched from the host element. */
  name: string;
  /** React prop name. */
  react: string;
  description: string;
  /** Shape of `event.detail`. */
  detail?: string;
  /**
   * The event is a native DOM event rather than a host CustomEvent. React needs
   * a listener for it; Vue binds native events itself, so the Vue adapter must
   * not add a second one.
   */
  native?: boolean;
}

export interface SlotSpec {
  name: string;
  description: string;
}

export interface PartSpec {
  name: string;
  description: string;
}

export interface TokenSpec {
  name: string;
  description: string;
}

export interface KeySpec {
  keys: string;
  action: string;
}

export interface A11ySpec {
  /** ARIA role(s) the component exposes. */
  role: string;
  /** ARIA attributes the component manages. */
  aria: string[];
  /** Keyboard interaction model. This is the contract the tests assert. */
  keyboard: KeySpec[];
  notes?: string[];
}

export interface ComponentManifest {
  tag: string;
  /** PascalCase export name. */
  name: string;
  summary: string;
  status: "experimental" | "stable";
  formAssociated?: boolean;
  /** Default value used by the conformance harness when it needs one. */
  props: PropSpec[];
  events: EventSpec[];
  slots: SlotSpec[];
  parts: PartSpec[];
  tokens: TokenSpec[];
  a11y: A11ySpec;
}

/**
 * Identity function that keeps the literal type of a manifest. The manifest is
 * the single source of truth for adapters, docs and the keyboard test suite.
 */
export function defineManifest<const T extends ComponentManifest>(manifest: T): T {
  return manifest;
}
