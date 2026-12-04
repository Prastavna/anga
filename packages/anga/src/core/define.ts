/**
 * Register a custom element only when a DOM exists.
 *
 * Element modules are imported during server rendering (Nuxt, Astro, Lit SSR),
 * where `customElements` is absent. Registration is a client concern; leaving
 * the module side-effect free on the server is what makes the package safe to
 * import from a server bundle.
 */
export function defineElement(tag: string, ctor: CustomElementConstructor): void {
  if (typeof customElements === "undefined") return;
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}
