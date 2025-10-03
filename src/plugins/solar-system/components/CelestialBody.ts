export class CelestialBody {
  constructor(
    public name: string,
    public mass: number, // kg
    public radius: number, // meters
    public bodyType: "star" | "planet" | "moon" | "asteroid",
    public parent?: string, // Parent body for moons
    public temperature?: number, // Kelvin (for stars)
    public albedo?: number // Reflectivity 0-1
  ) {
    // Validation following rigid body pattern
    if (!name || name.trim().length === 0) {
      throw new Error("CelestialBody: name must be non-empty string");
    }
    if (mass <= 0) {
      throw new Error("CelestialBody: mass must be > 0");
    }
    if (radius <= 0) {
      throw new Error("CelestialBody: radius must be > 0");
    }
    if (albedo !== undefined && (albedo < 0 || albedo > 1)) {
      throw new Error("CelestialBody: albedo must be in [0,1]");
    }
    if (temperature !== undefined && temperature < 0) {
      throw new Error("CelestialBody: temperature must be >= 0");
    }
  }
}
