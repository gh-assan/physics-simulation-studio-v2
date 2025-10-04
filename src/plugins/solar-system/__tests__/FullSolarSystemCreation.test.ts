import { World } from "@core/World";
import { SolarSystemPlugin } from "@plugins/solar-system";
import { SolarSystemCreationService } from "@plugins/solar-system/services/SolarSystemCreationService";
import { clearWorld, getCelestialBodyNames, setupSolarSystemPlugin } from "./testUtils";

describe("Full Solar System Creation", () => {
  let plugin: SolarSystemPlugin;
  let world: World;
  let creationService: SolarSystemCreationService;

  beforeEach(() => {
    ({ plugin, world, creationService } = setupSolarSystemPlugin());
  });

  describe("Complete Solar System Creation", () => {
    it("createFromUIState should create all 8 planets plus Sun", () => {
      // Create solar system via UI state (simulates "Create Solar System" button)
      creationService.createFromUIState({ kind: "solar-system" }, world);

      const celestialBodies = getCelestialBodyNames(world);

      // Should have all 8 planets + Sun + Luna = 10 bodies
      // Expected: sun, mercury, venus, earth, luna, mars, jupiter, saturn, uranus, neptune
      expect(celestialBodies).toEqual(["earth", "jupiter", "luna", "mars", "mercury", "neptune", "saturn", "sun", "uranus", "venus"]);
    });

    it("applyScenario should create all planets for 'full-basic' preset", () => {
      // Clear any existing entities
      clearWorld(world);

      // This simulates the scenario dropdown action
      (plugin as any).applyScenario("full-basic");

      const celestialBodies = getCelestialBodyNames(world);

      // Should also have all planets, not just 3
      expect(celestialBodies.length).toBeGreaterThan(3);
      expect(celestialBodies).toContain("mercury");
      expect(celestialBodies).toContain("venus");
      expect(celestialBodies).toContain("jupiter");
      expect(celestialBodies).toContain("saturn");
      expect(celestialBodies).toContain("uranus");
      expect(celestialBodies).toContain("neptune");
    });

    it("should differentiate inner-planets vs full-basic scenarios", () => {
      // Test inner planets scenario
      (plugin as any).applyScenario("inner-planets");
      const innerNames = getCelestialBodyNames(world);

      // Clear and test full system
      clearWorld(world);
      (plugin as any).applyScenario("full-basic");
      const fullNames = getCelestialBodyNames(world);

      // Full system should have more bodies than inner planets
      expect(fullNames.length).toBeGreaterThanOrEqual(innerNames.length);
    });
  });
});
