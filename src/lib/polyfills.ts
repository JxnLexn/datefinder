import { Temporal } from "@js-temporal/polyfill";

declare global {
  // eslint-disable-next-line no-var
  var Temporal: typeof Temporal | undefined;
  interface Intl {
    Temporal?: typeof Temporal;
  }
}

if (typeof globalThis !== "undefined" && !("Temporal" in globalThis)) {
  globalThis.Temporal = Temporal as typeof globalThis.Temporal;
}

if (typeof Intl !== "undefined" && !("Temporal" in Intl)) {
  Intl.Temporal = Temporal as typeof Intl.Temporal;
}
