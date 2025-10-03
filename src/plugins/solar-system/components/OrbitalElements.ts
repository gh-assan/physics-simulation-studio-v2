export class OrbitalElements {
  constructor(
    public semiMajorAxis: number, // meters (not AU for precision)
    public eccentricity: number, // 0 = circular, <1
    public inclination: number, // radians
    public longitudeOfAscendingNode: number, // radians
    public argumentOfPerihelion: number, // radians
    public meanAnomalyAtEpoch: number, // radians
    public epochTime: number = 0 // simulation time
  ) {
    // Validation following rigid body pattern
    if (semiMajorAxis <= 0) {
      throw new Error("OrbitalElements: semiMajorAxis must be > 0");
    }
    if (eccentricity < 0 || eccentricity >= 1) {
      throw new Error("OrbitalElements: eccentricity must be in [0,1)");
    }
    if (inclination < 0 || inclination > Math.PI) {
      throw new Error("OrbitalElements: inclination must be in [0,π]");
    }
    if (longitudeOfAscendingNode < 0 || longitudeOfAscendingNode >= 2 * Math.PI) {
      throw new Error("OrbitalElements: longitudeOfAscendingNode must be in [0,2π)");
    }
    if (argumentOfPerihelion < 0 || argumentOfPerihelion >= 2 * Math.PI) {
      throw new Error("OrbitalElements: argumentOfPerihelion must be in [0,2π)");
    }
    if (meanAnomalyAtEpoch < 0 || meanAnomalyAtEpoch >= 2 * Math.PI) {
      throw new Error("OrbitalElements: meanAnomalyAtEpoch must be in [0,2π)");
    }
  }
}
