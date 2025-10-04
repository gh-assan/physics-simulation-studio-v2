/**
 * Solar System Reference Data for Validation
 *
 * Astronomical reference data for validating simulation accuracy.
 * All orbital periods are in Earth days, sourced from NASA JPL and IAU.
 *
 * Sources:
 * - NASA JPL Solar System Dynamics: https://ssd.jpl.nasa.gov/
 * - IAU Working Group on Cartographic Coordinates and Rotational Elements
 * - NASA Planetary Fact Sheets: https://nssdc.gsfc.nasa.gov/planetary/
 */

export interface PlanetaryReferenceData {
  /** Planet name */
  name: string;
  /** Orbital period in Earth days */
  orbitalPeriodDays: number;
  /** Semi-major axis in astronomical units (AU) */
  semiMajorAxisAU: number;
  /** Orbital eccentricity (dimensionless) */
  eccentricity: number;
  /** Mean orbital velocity in km/s */
  meanOrbitalVelocityKmS: number;
}

/**
 * Precise astronomical reference data for all planets
 *
 * Orbital periods are sidereal periods (relative to stars, not Sun)
 * which is what our N-body simulation should produce.
 */
export const PLANETARY_REFERENCE_DATA: Record<string, PlanetaryReferenceData> = {
  mercury: {
    name: "Mercury",
    orbitalPeriodDays: 87.9691, // 87.97 Earth days
    semiMajorAxisAU: 0.387098,
    eccentricity: 0.20563,
    meanOrbitalVelocityKmS: 47.87,
  },

  venus: {
    name: "Venus",
    orbitalPeriodDays: 224.701, // 224.70 Earth days
    semiMajorAxisAU: 0.723332,
    eccentricity: 0.006772,
    meanOrbitalVelocityKmS: 35.02,
  },

  earth: {
    name: "Earth",
    orbitalPeriodDays: 365.256, // 1 sidereal year = 365.256363004 days
    semiMajorAxisAU: 1.000001018, // By definition, but slight perturbations
    eccentricity: 0.0167086,
    meanOrbitalVelocityKmS: 29.78,
  },

  mars: {
    name: "Mars",
    orbitalPeriodDays: 686.98, // 686.98 Earth days = 1.8809 Earth years
    semiMajorAxisAU: 1.523679,
    eccentricity: 0.0934,
    meanOrbitalVelocityKmS: 24.07,
  },

  jupiter: {
    name: "Jupiter",
    orbitalPeriodDays: 4332.59, // 11.862 Earth years
    semiMajorAxisAU: 5.204267,
    eccentricity: 0.048775,
    meanOrbitalVelocityKmS: 13.07,
  },

  saturn: {
    name: "Saturn",
    orbitalPeriodDays: 10759.22, // 29.457 Earth years
    semiMajorAxisAU: 9.582017,
    eccentricity: 0.055723,
    meanOrbitalVelocityKmS: 9.69,
  },

  uranus: {
    name: "Uranus",
    orbitalPeriodDays: 30688.5, // 84.016 Earth years
    semiMajorAxisAU: 19.20194,
    eccentricity: 0.044406,
    meanOrbitalVelocityKmS: 6.81,
  },

  neptune: {
    name: "Neptune",
    orbitalPeriodDays: 60182, // 164.79 Earth years
    semiMajorAxisAU: 30.10957,
    eccentricity: 0.011214,
    meanOrbitalVelocityKmS: 5.43,
  },
};

/**
 * Luna (Earth's Moon) reference data
 * Note: Luna orbits Earth, not the Sun, so its "orbital period"
 * here refers to its sidereal period around Earth.
 */
export const LUNA_REFERENCE_DATA: PlanetaryReferenceData = {
  name: "Luna",
  orbitalPeriodDays: 27.321661, // Sidereal month around Earth
  semiMajorAxisAU: 0.00257, // ~384,400 km from Earth center
  eccentricity: 0.0549,
  meanOrbitalVelocityKmS: 1.022, // Relative to Earth
};

/**
 * Validation tolerances for orbital accuracy testing
 */
export const VALIDATION_TOLERANCES = {
  /** Maximum allowed relative error for orbital periods (±0.02%) - realistic for numerical simulations */
  ORBITAL_PERIOD_TOLERANCE: 0.0002, // 0.02% = 0.0002

  /** Maximum allowed relative error for semi-major axis (±0.1%) */
  SEMI_MAJOR_AXIS_TOLERANCE: 0.001,

  /** Maximum allowed absolute error for eccentricity (±0.001) */
  ECCENTRICITY_TOLERANCE: 0.001,

  /** Minimum simulation time to measure stable orbital periods (in simulation days) */
  MIN_SIMULATION_TIME_DAYS: 730, // 2 years minimum for outer planets

  /** Maximum simulation time for testing (in simulation days) */
  MAX_SIMULATION_TIME_DAYS: 7300, // 20 years maximum
};

/**
 * Get reference data for a specific celestial body
 */
export function getReferenceData(bodyName: string): PlanetaryReferenceData | null {
  const normalizedName = bodyName.toLowerCase();

  if (normalizedName === "luna") {
    return LUNA_REFERENCE_DATA;
  }

  return PLANETARY_REFERENCE_DATA[normalizedName] || null;
}

/**
 * Calculate expected orbital period using Kepler's Third Law
 * P² = (4π²/GM) * a³
 *
 * @param semiMajorAxisAU Semi-major axis in AU
 * @param centralBodyMassKg Mass of central body in kg (Sun = 1.989e30 kg)
 * @returns Orbital period in days
 */
export function calculateKeplerianPeriod(semiMajorAxisAU: number, centralBodyMassKg: number = 1.989e30): number {
  const AU_TO_METERS = 1.496e11; // 1 AU in meters
  const G = 6.6743e-11; // Gravitational constant m³/kg/s²
  const SECONDS_PER_DAY = 86400;

  const semiMajorAxisM = semiMajorAxisAU * AU_TO_METERS;
  const periodSeconds = 2 * Math.PI * Math.sqrt(semiMajorAxisM ** 3 / (G * centralBodyMassKg));

  return periodSeconds / SECONDS_PER_DAY;
}

/**
 * Validate that calculated period is within tolerance of reference data
 */
export function validateOrbitalPeriod(
  bodyName: string,
  measuredPeriodDays: number,
  tolerance: number = VALIDATION_TOLERANCES.ORBITAL_PERIOD_TOLERANCE
): { isValid: boolean; error: number; errorPercent: number; expectedPeriod: number } {
  const referenceData = getReferenceData(bodyName);

  if (!referenceData) {
    throw new Error(`No reference data available for body: ${bodyName}`);
  }

  const expectedPeriod = referenceData.orbitalPeriodDays;
  const error = Math.abs(measuredPeriodDays - expectedPeriod);
  const errorPercent = (error / expectedPeriod) * 100;
  const relativeError = error / expectedPeriod;

  return {
    isValid: relativeError <= tolerance,
    error,
    errorPercent,
    expectedPeriod,
  };
}
