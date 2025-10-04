// Centralized solar system bodies dataset
// Masses (kg), radii (m), orbital elements (SI units), minimal and sufficient for Phase 2 tests
// Sources: Standard astronomical constants (approximated), values simplified for educational simulation

export type BodyType = "star" | "planet" | "moon" | "asteroid";

export interface OrbitalElementsData {
  semiMajorAxis: number; // meters
  eccentricity: number; // [0,1)
  inclination: number; // radians
  longitudeOfAscendingNode: number; // radians
  argumentOfPeriapsis: number; // radians
  meanAnomalyAtEpoch: number; // radians (approx)
}

export interface CelestialBodyData {
  name: string;
  bodyType: BodyType;
  mass: number; // kg
  radius: number; // m
  albedo?: number;
  temperature?: number; // K
  parent?: string; // name of parent (for moons)
  orbit?: OrbitalElementsData; // defined for non-central bodies
  // Optional initial phase override (if needed by tests)
  initialTrueAnomalyRad?: number;
}

// Helpful constants
export const AU = 1.495978707e11; // meters
export const MASS_SUN = 1.989e30;
export const MASS_MERCURY = 3.3011e23;
export const MASS_VENUS = 4.8675e24;
export const MASS_EARTH = 5.97219e24;
export const MASS_MOON = 7.342e22;
export const MASS_MARS = 6.4171e23;
export const MASS_JUPITER = 1.8982e27;
export const MASS_SATURN = 5.6834e26;
export const MASS_URANUS = 8.681e25;
export const MASS_NEPTUNE = 1.02413e26;

export const RADIUS_SUN = 6.957e8;
export const RADIUS_MERCURY = 2.4397e6;
export const RADIUS_VENUS = 6.0518e6;
export const RADIUS_EARTH = 6.371e6;
export const RADIUS_MOON = 1.7374e6;
export const RADIUS_MARS = 3.3895e6;
export const RADIUS_JUPITER = 6.9911e7;
export const RADIUS_SATURN = 5.8232e7;
export const RADIUS_URANUS = 2.5362e7;
export const RADIUS_NEPTUNE = 2.4622e7;

// Dataset: central star + 8 planets + (stub) Earth's moon for future hierarchy wiring
export const SOLAR_SYSTEM_BODIES: CelestialBodyData[] = [
  {
    name: "sun",
    bodyType: "star",
    mass: MASS_SUN,
    radius: RADIUS_SUN,
    temperature: 5778,
    albedo: 0.3,
  },
  {
    name: "mercury",
    bodyType: "planet",
    mass: MASS_MERCURY,
    radius: RADIUS_MERCURY,
    albedo: 0.12,
    orbit: {
      semiMajorAxis: 0.38709893 * AU,
      eccentricity: 0.20563,
      inclination: (7.00487 * Math.PI) / 180,
      longitudeOfAscendingNode: (48.33167 * Math.PI) / 180,
      argumentOfPeriapsis: (29.1241 * Math.PI) / 180,
      meanAnomalyAtEpoch: (174.795 * Math.PI) / 180,
    },
  },
  {
    name: "venus",
    bodyType: "planet",
    mass: MASS_VENUS,
    radius: RADIUS_VENUS,
    albedo: 0.75,
    orbit: {
      semiMajorAxis: 0.72333199 * AU,
      eccentricity: 0.006772,
      inclination: (3.39471 * Math.PI) / 180,
      longitudeOfAscendingNode: (76.68069 * Math.PI) / 180,
      argumentOfPeriapsis: (54.8523 * Math.PI) / 180,
      meanAnomalyAtEpoch: (50.115 * Math.PI) / 180,
    },
  },
  {
    name: "earth",
    bodyType: "planet",
    mass: MASS_EARTH,
    radius: RADIUS_EARTH,
    albedo: 0.306,
    orbit: {
      semiMajorAxis: 1 * AU,
      eccentricity: 0.0167086,
      inclination: (0.00005 * Math.PI) / 180,
      longitudeOfAscendingNode: (-11.26064 * Math.PI) / 180,
      argumentOfPeriapsis: (102.94719 * Math.PI) / 180,
      meanAnomalyAtEpoch: (100.46435 * Math.PI) / 180,
    },
  },
  {
    name: "luna",
    bodyType: "moon",
    parent: "earth",
    mass: MASS_MOON,
    radius: RADIUS_MOON,
    albedo: 0.12,
    // Placeholder lunar elements (barycentric simplifications often used; here heliocentric stub omitted)
  },
  {
    name: "mars",
    bodyType: "planet",
    mass: MASS_MARS,
    radius: RADIUS_MARS,
    albedo: 0.25,
    orbit: {
      semiMajorAxis: 1.523679 * AU,
      eccentricity: 0.0934,
      inclination: (1.85 * Math.PI) / 180,
      longitudeOfAscendingNode: (49.57854 * Math.PI) / 180,
      argumentOfPeriapsis: (286.537 * Math.PI) / 180,
      meanAnomalyAtEpoch: (19.3564 * Math.PI) / 180,
    },
  },
  {
    name: "jupiter",
    bodyType: "planet",
    mass: MASS_JUPITER,
    radius: RADIUS_JUPITER,
    albedo: 0.503,
    orbit: {
      semiMajorAxis: 5.2044 * AU,
      eccentricity: 0.0489,
      inclination: (1.304 * Math.PI) / 180,
      longitudeOfAscendingNode: (100.464 * Math.PI) / 180,
      argumentOfPeriapsis: (273.867 * Math.PI) / 180,
      meanAnomalyAtEpoch: (20.02 * Math.PI) / 180,
    },
  },
  {
    name: "saturn",
    bodyType: "planet",
    mass: MASS_SATURN,
    radius: RADIUS_SATURN,
    albedo: 0.342,
    orbit: {
      semiMajorAxis: 9.5826 * AU,
      eccentricity: 0.0565,
      inclination: (2.485 * Math.PI) / 180,
      longitudeOfAscendingNode: (113.665 * Math.PI) / 180,
      argumentOfPeriapsis: (339.392 * Math.PI) / 180,
      meanAnomalyAtEpoch: (317.02 * Math.PI) / 180,
    },
  },
  {
    name: "uranus",
    bodyType: "planet",
    mass: MASS_URANUS,
    radius: RADIUS_URANUS,
    albedo: 0.3,
    orbit: {
      semiMajorAxis: 19.2184 * AU,
      eccentricity: 0.046,
      inclination: (0.773 * Math.PI) / 180,
      longitudeOfAscendingNode: (74.006 * Math.PI) / 180,
      argumentOfPeriapsis: (96.998857 * Math.PI) / 180,
      meanAnomalyAtEpoch: (142.2386 * Math.PI) / 180,
    },
  },
  {
    name: "neptune",
    bodyType: "planet",
    mass: MASS_NEPTUNE,
    radius: RADIUS_NEPTUNE,
    albedo: 0.29,
    orbit: {
      semiMajorAxis: 30.1104 * AU,
      eccentricity: 0.009,
      inclination: (1.77 * Math.PI) / 180,
      longitudeOfAscendingNode: (131.784 * Math.PI) / 180,
      argumentOfPeriapsis: (273.187 * Math.PI) / 180,
      meanAnomalyAtEpoch: (256.228 * Math.PI) / 180,
    },
  },
];
