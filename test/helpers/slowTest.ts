// Conditional slow-test toggles
// Usage pattern inside tests:
//   import { runSlow } from "@test/helpers/slowTest";
//   (runSlow ? it : it.skip)("my slow test", () => { ... });
// Or for suites: (runSlow ? describe : describe.skip)("slow suite", ...)

export const runSlow = process.env.RUN_SLOW === "1";

export function maybeItSlow(name: string, fn: jest.ProvidesCallback, timeout?: number) {
  return (runSlow ? it : it.skip)(name, fn, timeout);
}

export function maybeDescribeSlow(name: string, fn: jest.EmptyFunction) {
  return (runSlow ? describe : describe.skip)(name, fn);
}
