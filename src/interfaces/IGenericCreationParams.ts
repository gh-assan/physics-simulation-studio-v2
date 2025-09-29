/**
 * Generic creation params used by core after decoupling from physics-specific schema.
 * Plugins interpret `kind` taxonomy and the arbitrary `data` payload.
 */
export interface IGenericCreationParams {
  kind: string; // e.g., "rigid:body", "automata:cell", etc.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: Record<string, any>; // plugin-defined param bag
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };
}
