import { cloneVNode, defineComponent, h, ref, type VNode } from "vue";

type PropCtor =
  | StringConstructor
  | NumberConstructor
  | BooleanConstructor
  | ObjectConstructor
  | FunctionConstructor;

export type PropSchema = Record<string, PropCtor>;

export interface VueElementOptions {
  tag: string;
  name: string;
  props: PropSchema;
  events: string[];
  /** Which property is the v-model target, and which event carries the new value. */
  model?: { prop: string; event: string };
}

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const EVENT_MODIFIERS = new Set(["capture", "once", "passive"]);

/**
 * Thin Vue adapter over a custom element.
 *
 * The element is the implementation; this only adds Vue ergonomics: typed props,
 * attribute/property binding, named slots and `v-model`.
 */
export function defineVueElement(options: VueElementOptions) {
  const propEntries: Record<string, { type: PropCtor | null; default: undefined }> = {
    modelValue: { type: null, default: undefined },
  };
  for (const key of Object.keys(options.props)) {
    propEntries[key] = { type: options.props[key], default: undefined };
  }

  const emits = ["update:modelValue", ...options.events];

  return defineComponent({
    name: options.name,
    inheritAttrs: false,
    props: propEntries,
    emits,
    setup(_props, { attrs, slots, emit, expose }) {
      const el = ref<HTMLElement | null>(null);
      expose({ el });

      const listeners: Record<string, (event: Event) => void> = {};
      for (const event of options.events) {
        listeners[`on${capitalize(event)}`] = (native: Event) => {
          const detail = (native as CustomEvent).detail;
          if (options.model && event === options.model.event) {
            const value =
              detail && typeof detail === "object"
                ? (detail as Record<string, unknown>)[options.model.prop]
                : undefined;
            emit("update:modelValue", value);
          }
          emit(event, detail);
        };
      }

      return () => {
        const props = _props as Record<string, unknown>;
        const bind: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(attrs)) {
          if (key.startsWith("on") && EVENT_MODIFIERS.has(key.slice(2).toLowerCase())) continue;
          bind[key] = value;
        }
        Object.assign(bind, listeners);
        bind.ref = el;

        for (const key of Object.keys(options.props)) {
          const value = props[key];
          if (value !== undefined) bind[key] = value;
        }

        if (options.model) {
          const value =
            props.modelValue !== undefined ? props.modelValue : props[options.model.prop];
          if (value !== undefined) bind[options.model.prop] = value;
        }

        const children: VNode[] = [];
        for (const [name, slot] of Object.entries(slots)) {
          if (!slot) continue;
          for (const vnode of slot()) {
            children.push(name === "default" ? vnode : cloneVNode(vnode, { slot: name }));
          }
        }

        return h(options.tag, bind, children.length > 0 ? children : undefined);
      };
    },
  });
}
