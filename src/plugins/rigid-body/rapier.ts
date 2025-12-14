import * as RapierImport from "@dimforge/rapier3d-compat";

export type RapierModuleShape = Record<string, unknown> & { default?: unknown };

export function resolveRapierModule(mod: RapierModuleShape): unknown {
  return (mod as any)?.default ?? mod;
}

// Vite/ESM vs Jest/CJS interop-safe runtime export
export const RAPIER: any = resolveRapierModule(RapierImport as any);
