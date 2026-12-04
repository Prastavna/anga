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

  /**
   * Set by the browser when an ancestor `<fieldset>` is disabled. This is kept
   * separate from the public `disabled` property: mutating the author's
   * property here would make the control stay disabled after the fieldset is
   * re-enabled.
   */
  protected formDisabled = false;
  private customValidityMessage = "";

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

  /** Whether a fieldset (not the author) is currently disabling this control. */
  protected get disabledByForm(): boolean {
    return this.formDisabled;
  }

  /** Custom validation message that survives component updates. */
  protected get customValidity(): string {
    return this.customValidityMessage;
  }

  setCustomValidity(message: string): void {
    this.customValidityMessage = message;
    this.requestUpdate();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.toggleAttribute("data-anga-form-disabled", disabled);
    this.requestUpdate();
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
