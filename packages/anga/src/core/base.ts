import { LitElement } from "lit";
import type { ComponentManifest } from "./manifest.ts";

/**
 * Base class for every ANGA element.
 *
 * Deliberately small: it only standardises form participation, event dispatch
 * and the manifest hook. Behaviour lives in the elements, so it stays readable.
 */
export abstract class AngaElement extends LitElement {
  static manifest: ComponentManifest;
  static formAssociated = false;

  protected internals: ElementInternals | null = null;

  constructor() {
    super();
    const ctor = this.constructor as typeof AngaElement;
    // ElementInternals is absent in server DOM shims and in older browsers.
    if (ctor.formAssociated && typeof this.attachInternals === "function") {
      this.internals = this.attachInternals();
    }
  }

  /** Dispatch a composed, bubbling event from the host. */
  protected emit<T>(name: string, detail?: T): void {
    this.dispatchEvent(
      new CustomEvent<T>(name, { detail: detail as T, bubbles: true, composed: true }),
    );
  }

  protected setFormValue(value: File | string | FormData | null): void {
    this.internals?.setFormValue(value);
  }

  protected setValidity(flags: ValidityStateFlags, message?: string, anchor?: HTMLElement): void {
    if (!this.internals) return;
    this.internals.setValidity(flags, message, anchor);
  }

  protected get form(): HTMLFormElement | null {
    return this.internals?.form ?? null;
  }

  get validity(): ValidityState | undefined {
    return this.internals?.validity;
  }

  get validationMessage(): string {
    return this.internals?.validationMessage ?? "";
  }

  checkValidity(): boolean {
    return this.internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    return this.internals?.reportValidity() ?? true;
  }
}
