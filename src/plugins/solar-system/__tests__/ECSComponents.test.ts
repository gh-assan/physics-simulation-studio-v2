import { CelestialBody, GravitationalBody, OrbitalElements, Position, Rotation, Velocity } from "../components";

describe("Solar System ECS Components", () => {
  describe("CelestialBody", () => {
    it("creates valid celestial body with required properties", () => {
      const body = new CelestialBody("Earth", 5.972e24, 6.371e6, "planet");
      expect(body.name).toBe("Earth");
      expect(body.mass).toBe(5.972e24);
      expect(body.radius).toBe(6.371e6);
      expect(body.bodyType).toBe("planet");
    });

    it("validates mass must be positive", () => {
      expect(() => new CelestialBody("Invalid", -1, 1000, "planet")).toThrow("CelestialBody: mass must be > 0");
    });

    it("validates radius must be positive", () => {
      expect(() => new CelestialBody("Invalid", 1000, -1, "planet")).toThrow("CelestialBody: radius must be > 0");
    });

    it("validates name must be non-empty", () => {
      expect(() => new CelestialBody("", 1000, 1000, "planet")).toThrow("CelestialBody: name must be non-empty string");
    });

    it("validates albedo range when provided", () => {
      expect(() => new CelestialBody("Invalid", 1000, 1000, "planet", undefined, undefined, 1.5)).toThrow("CelestialBody: albedo must be in [0,1]");
    });
  });

  describe("OrbitalElements", () => {
    it("creates valid orbital elements", () => {
      const orbit = new OrbitalElements(1.496e11, 0.0167, 0, 0, 0, 0);
      expect(orbit.semiMajorAxis).toBe(1.496e11); // 1 AU
      expect(orbit.eccentricity).toBe(0.0167); // Earth's eccentricity
    });

    it("validates semiMajorAxis must be positive", () => {
      expect(() => new OrbitalElements(-1, 0, 0, 0, 0, 0)).toThrow("OrbitalElements: semiMajorAxis must be > 0");
    });

    it("validates eccentricity range", () => {
      expect(() => new OrbitalElements(1e11, 1.5, 0, 0, 0, 0)).toThrow("OrbitalElements: eccentricity must be in [0,1)");
    });
  });

  describe("GravitationalBody", () => {
    it("creates with default flags", () => {
      const gravBody = new GravitationalBody();
      expect(gravBody.affectedByGravity).toBe(true);
      expect(gravBody.exertsGravity).toBe(true);
      expect(gravBody.physicsHandle).toBeUndefined();
    });

    it("accepts custom flags", () => {
      const gravBody = new GravitationalBody(false, true, { id: "test" });
      expect(gravBody.affectedByGravity).toBe(false);
      expect(gravBody.exertsGravity).toBe(true);
      expect(gravBody.physicsHandle).toEqual({ id: "test" });
    });
  });

  describe("Physics Components", () => {
    it("creates Position component", () => {
      const pos = new Position(1, 2, 3);
      expect(pos.x).toBe(1);
      expect(pos.y).toBe(2);
      expect(pos.z).toBe(3);
    });

    it("creates Velocity component", () => {
      const vel = new Velocity(10, 20, 30);
      expect(vel.linearX).toBe(10);
      expect(vel.linearY).toBe(20);
      expect(vel.linearZ).toBe(30);
    });

    it("creates Rotation component with identity quaternion", () => {
      const rot = new Rotation();
      expect(rot.x).toBe(0);
      expect(rot.y).toBe(0);
      expect(rot.z).toBe(0);
      expect(rot.w).toBe(1); // identity quaternion
    });
  });
});
