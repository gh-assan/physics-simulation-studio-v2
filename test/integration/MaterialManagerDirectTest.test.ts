import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { MaterialManager } from "@plugins/solar-system/rendering/MaterialManager";

/**
 * Direct test of MaterialManager to verify color enhancement works correctly.
 * This bypasses plugin initialization complexity and directly tests the core issue.
 */
describe("MaterialManager Color Enhancement", () => {
  let materialManager: MaterialManager;
  let mockMesh: any;
  let mockGraphicsManager: any;

  beforeEach(() => {
    materialManager = new MaterialManager();

    // Create a mock mesh with material that starts as white
    mockMesh = {
      material: {
        color: {
          setHex: jest.fn(),
          getHex: jest.fn(() => 0xffffff), // Start as white
        },
        emissive: {
          setHex: jest.fn(),
          getHex: jest.fn(() => 0x000000),
        },
        needsUpdate: false,
        type: "MeshLambertMaterial",
      },
      userData: {},
    };

    // Mock GraphicsManager.getMesh to return our mock mesh
    mockGraphicsManager = {
      getMesh: jest.fn(() => mockMesh),
    };
  });

  it("should enhance sun with yellow color", () => {
    const sunCelestialBody = {
      name: "sun",
      bodyType: "star" as const,
      mass: 1.989e30,
      radius: 6.96e8,
    };

    // Apply material enhancement
    materialManager.enhanceMesh("sun-id", sunCelestialBody, mockGraphicsManager);

    // Verify the sun's color was set to solar yellow
    expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(0xfdb813);
    expect(mockMesh.material.emissive.setHex).toHaveBeenCalledWith(0xff6600);
    expect(mockMesh.userData.enhanced).toBe(true);
    expect(mockMesh.userData.bodyType).toBe("star");
  });

  it("should enhance earth with blue color", () => {
    const earthCelestialBody = {
      name: "earth",
      bodyType: "planet" as const,
      mass: 5.972e24,
      radius: 6.371e6,
    };

    // Apply material enhancement
    materialManager.enhanceMesh("earth-id", earthCelestialBody, mockGraphicsManager);

    // Verify the earth's color was set to blue
    expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(0x4f94cd);
    expect(mockMesh.userData.enhanced).toBe(true);
    expect(mockMesh.userData.bodyType).toBe("planet");
  });

  it("should enhance mars with red color", () => {
    const marsCelestialBody = {
      name: "mars",
      bodyType: "planet" as const,
      mass: 6.4171e23,
      radius: 3.3895e6,
    };

    // Apply material enhancement
    materialManager.enhanceMesh("mars-id", marsCelestialBody, mockGraphicsManager);

    // Verify mars's color was set to red
    expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(0xcd5c5c);
    expect(mockMesh.userData.enhanced).toBe(true);
    expect(mockMesh.userData.bodyType).toBe("planet");
  });

  it("should enhance jupiter with orange-brown color", () => {
    const jupiterCelestialBody = {
      name: "jupiter",
      bodyType: "planet" as const,
      mass: 1.898e27,
      radius: 6.9911e7,
    };

    // Apply material enhancement
    materialManager.enhanceMesh("jupiter-id", jupiterCelestialBody, mockGraphicsManager);

    // Verify jupiter's color was set to orange-brown
    expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(0xd2691e);
    expect(mockMesh.userData.enhanced).toBe(true);
    expect(mockMesh.userData.bodyType).toBe("planet");
  });

  it("should work for all planets consistently", () => {
    const planets = [
      { name: "sun", bodyType: "star" as const, expectedColor: 0xfdb813 },
      { name: "mercury", bodyType: "planet" as const, expectedColor: 0xaaaaaa },
      { name: "venus", bodyType: "planet" as const, expectedColor: 0xffff00 },
      { name: "earth", bodyType: "planet" as const, expectedColor: 0x4f94cd },
      { name: "mars", bodyType: "planet" as const, expectedColor: 0xcd5c5c },
      { name: "jupiter", bodyType: "planet" as const, expectedColor: 0xd2691e },
      { name: "saturn", bodyType: "planet" as const, expectedColor: 0xffcc00 },
      { name: "uranus", bodyType: "planet" as const, expectedColor: 0x00ccff },
      { name: "neptune", bodyType: "planet" as const, expectedColor: 0x0033ff },
    ];

    for (const planet of planets) {
      // Reset mock calls
      jest.clearAllMocks();

      const celestialBody = {
        name: planet.name,
        bodyType: planet.bodyType,
        mass: 1e24,
        radius: 1e6,
      };

      // Apply material enhancement
      materialManager.enhanceMesh(`${planet.name}-id`, celestialBody, mockGraphicsManager);

      // Verify the correct color was applied
      expect(mockMesh.material.color.setHex).toHaveBeenCalledWith(planet.expectedColor);
      expect(mockMesh.userData.enhanced).toBe(true);
    }
  });
});
