/**
 * OrbitComponent (Phase 1 skeleton)
 * Classical orbital elements relative to a central body.
 */
export interface OrbitComponent {
  centralBodyId: string; // entity id or name reference
  semiMajorAxis: number; // meters (a)
  eccentricity: number; // (e)
  inclination: number; // radians (i)
  longitudeOfAscendingNode: number; // Ω
  argumentOfPeriapsis: number; // ω
  meanAnomalyAtEpoch: number; // M0 (radians)
  epochTime: number; // seconds since simulation start
}

export function createOrbitComponent(init: OrbitComponent): OrbitComponent {
  return { ...init };
}
