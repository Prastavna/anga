/**
 * Minimal ElementInternals shim for happy-dom, which does not implement
 * attachInternals. It keeps component code from throwing and records validity
 * so unit tests can assert it. Real form participation is covered by the
 * browser suite — this is not a substitute.
 */
type Flags = ValidityStateFlags;

const internals = new WeakMap<HTMLElement, FakeInternals>();

class FakeInternals {
  form: HTMLFormElement | null;
  private flags: Flags = {};
  private message = "";
  private readonly host: HTMLElement;

  constructor(host: HTMLElement) {
    this.host = host;
    this.form = host.closest("form");
  }

  setFormValue(_value: File | string | FormData | null): void {}

  setValidity(flags: Flags, message?: string): void {
    this.flags = flags;
    this.message = message ?? "";
  }

  get validity(): ValidityState {
    const flags = this.flags;
    return {
      badInput: false,
      customError: Boolean(flags.customError),
      patternMismatch: Boolean(flags.patternMismatch),
      rangeOverflow: Boolean(flags.rangeOverflow),
      rangeUnderflow: Boolean(flags.rangeUnderflow),
      stepMismatch: Boolean(flags.stepMismatch),
      tooLong: Boolean(flags.tooLong),
      tooShort: Boolean(flags.tooShort),
      typeMismatch: Boolean(flags.typeMismatch),
      valid: this.message === "",
      valueMissing: Boolean(flags.valueMissing),
    } as ValidityState;
  }

  get validationMessage(): string {
    return this.message;
  }

  get willValidate(): boolean {
    return true;
  }

  checkValidity(): boolean {
    return this.message === "";
  }

  reportValidity(): boolean {
    return this.checkValidity();
  }
}

export function installElementInternals(): void {
  if (typeof HTMLElement === "undefined") return;
  if ("attachInternals" in HTMLElement.prototype) return;

  Object.defineProperty(HTMLElement.prototype, "attachInternals", {
    configurable: true,
    writable: true,
    value(this: HTMLElement) {
      const existing = internals.get(this);
      if (existing) return existing;
      const created = new FakeInternals(this);
      internals.set(this, created);
      return created;
    },
  });
}

installElementInternals();

export function internalsOf(element: HTMLElement): FakeInternals | undefined {
  return internals.get(element);
}
