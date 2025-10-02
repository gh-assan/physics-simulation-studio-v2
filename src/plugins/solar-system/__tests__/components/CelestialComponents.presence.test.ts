import fs from "fs";
import path from "path";

/**
 * RED TEST: Ensures component interface files for Phase 1 exist.
 * We purposefully assert on export shape after requiring the modules.
 * Initially this should fail until the component files are implemented.
 */
describe("SolarSystem component interface presence", () => {
  const baseDir = path.resolve(__dirname, "../..");
  const componentsDir = path.join(baseDir, "components");

  it("has CelestialBodyComponent definition", () => {
    const file = path.join(componentsDir, "CelestialBodyComponent.ts");
    expect(fs.existsSync(file)).toBe(true); // structural presence
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require("@plugins/solar-system/components/CelestialBodyComponent");
    expect(mod).toBeTruthy();
    expect(typeof mod.createCelestialBodyComponent).toBe("function");
  });

  it("has OrbitComponent definition", () => {
    const file = path.join(componentsDir, "OrbitComponent.ts");
    expect(fs.existsSync(file)).toBe(true);
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require("@plugins/solar-system/components/OrbitComponent");
    expect(mod).toBeTruthy();
    expect(typeof mod.createOrbitComponent).toBe("function");
  });
});
