/**
 * CelestialBodyComponent (Phase 1 skeleton)
 * Plain data container for fundamental physical properties.
 * Intentionally minimal & serializable-friendly.
 */
export interface CelestialBodyComponent {
  name: string;
  type: "star" | "planet" | "moon" | "asteroid";
  mass: number; // kg
  radius: number; // meters
  rotationPeriod?: number; // seconds (optional at skeleton stage)
  temperature?: number; // Kelvin (stars)
  albedo?: number; // reflectivity (0-1)
}

/** Factory helper to standardize creation (future validation hooks). */
export function createCelestialBodyComponent(init: CelestialBodyComponent): CelestialBodyComponent {
  return { ...init };
}
