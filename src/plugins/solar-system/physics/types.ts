// Shared physics types for solar system plugin to avoid duplicated structure declarations.
export interface BodyState {
  name?: string;
  mass: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}
