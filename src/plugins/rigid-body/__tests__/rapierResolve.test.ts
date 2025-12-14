import { resolveRapierModule } from "../rapier";

describe("resolveRapierModule", () => {
  it.each([
    ["returns default export when present", { default: { init: () => "ok" } }],
    ["returns module itself when no default export", { init: () => "ok" }],
  ])("%s", (_name, mod) => {
    const resolved: any = resolveRapierModule(mod as any);
    expect(typeof resolved.init).toBe("function");
    expect(resolved.init()).toBe("ok");
  });
});
