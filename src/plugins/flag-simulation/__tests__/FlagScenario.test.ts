import { createFlagScenarioProvider, type IFlagScenario } from "../FlagScenarioProvider";

describe("Flag Simulation Scenarios", () => {
  describe("Scenario provider structure", () => {
    it("creates scenario provider with valid structure", () => {
      const provider = createFlagScenarioProvider();

      expect(provider).toBeDefined();
      expect(typeof provider.getAvailableScenarios).toBe("function");
      expect(typeof provider.getScenarioParameters).toBe("function");
    });

    it("returns list of at least 4 available scenarios", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      expect(scenarios.length).toBeGreaterThanOrEqual(4);
      expect(scenarios.map((s) => s.id)).toContain("calm-breeze");
      expect(scenarios.map((s) => s.id)).toContain("strong-wind");
      expect(scenarios.map((s) => s.id)).toContain("heavy-fabric");
      expect(scenarios.map((s) => s.id)).toContain("delicate-ripple");
    });

    it("each scenario has required properties: id, name, description", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      scenarios.forEach((scenario) => {
        expect(scenario.id).toBeDefined();
        expect(typeof scenario.id).toBe("string");
        expect(scenario.name).toBeDefined();
        expect(typeof scenario.name).toBe("string");
        expect(scenario.description).toBeDefined();
        expect(typeof scenario.description).toBe("string");
      });
    });
  });

  describe("Scenario parameters", () => {
    it("gets parameters for valid scenario", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("calm-breeze");

      expect(params).toBeDefined();
      expect(typeof params).toBe("object");
    });

    it("calm-breeze scenario has low wind and low damping", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("calm-breeze") as Record<string, number>;

      expect(params.windSpeed).toBeLessThan(5);
      expect(params.damping).toBeLessThan(0.05);
    });

    it("strong-wind scenario has high wind speed", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("strong-wind") as Record<string, number>;

      expect(params.windSpeed).toBeGreaterThan(15);
    });

    it("heavy-fabric scenario has high mass and damping", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("heavy-fabric") as Record<string, number>;

      expect(params.mass).toBeGreaterThan(0.3);
      expect(params.damping).toBeGreaterThan(0.3);
    });

    it("delicate-ripple scenario has low mass and damping", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("delicate-ripple") as Record<string, number>;

      expect(params.mass).toBeLessThan(0.15);
      expect(params.damping).toBeLessThan(0.05);
    });

    it("returns null for unknown scenario", () => {
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters("unknown-scenario");

      expect(params).toBeNull();
    });
  });

  describe("Scenario parameter validation", () => {
    it("scenario parameters respect physics constraints", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      scenarios.forEach((scenario) => {
        const params = provider.getScenarioParameters(scenario.id) as Record<string, number>;

        // Validate parameter ranges match schema
        if (params.mass !== undefined) {
          expect(params.mass).toBeGreaterThanOrEqual(0.01);
          expect(params.mass).toBeLessThanOrEqual(5);
        }

        if (params.damping !== undefined) {
          expect(params.damping).toBeGreaterThanOrEqual(0);
          expect(params.damping).toBeLessThanOrEqual(5);
        }

        if (params.windSpeed !== undefined) {
          expect(params.windSpeed).toBeGreaterThanOrEqual(0);
          expect(params.windSpeed).toBeLessThanOrEqual(50);
        }

        if (params.stiffnessStructural !== undefined) {
          expect(params.stiffnessStructural).toBeGreaterThanOrEqual(10);
          expect(params.stiffnessStructural).toBeLessThanOrEqual(5000);
        }

        if (params.iterations !== undefined) {
          expect(params.iterations).toBeGreaterThanOrEqual(1);
          expect(params.iterations).toBeLessThanOrEqual(50);
        }
      });
    });
  });

  describe("Scenario distinctiveness", () => {
    it("each scenario produces distinct parameter profiles", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      const profiles: Record<string, Record<string, number>> = {};
      scenarios.forEach((scenario) => {
        profiles[scenario.id] = provider.getScenarioParameters(scenario.id) as Record<string, number>;
      });

      // Calm breeze should differ from strong wind in wind speed
      const calmWind = profiles["calm-breeze"].windSpeed;
      const strongWind = profiles["strong-wind"].windSpeed;
      expect(calmWind).not.toBe(strongWind);

      // Heavy fabric should differ from delicate ripple in mass
      const heavyMass = profiles["heavy-fabric"].mass;
      const delicateMass = profiles["delicate-ripple"].mass;
      expect(heavyMass).not.toBe(delicateMass);
    });
  });

  describe("Scenario provider methods", () => {
    it("getDefaultScenario returns valid scenario id", () => {
      const provider = createFlagScenarioProvider();
      const defaultId = provider.getDefaultScenario?.();

      expect(defaultId).toBeDefined();
      expect(typeof defaultId).toBe("string");

      // Verify it's in available scenarios
      const scenarios = provider.getAvailableScenarios();
      expect(scenarios.map((s) => s.id)).toContain(defaultId);
    });

    it("can retrieve all scenario information without errors", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      expect(() => {
        scenarios.forEach((scenario) => {
          provider.getScenarioParameters(scenario.id);
        });
      }).not.toThrow();
    });
  });

  describe("Scenario integration with control panel", () => {
    it("scenario provider exports list suitable for select UI control", () => {
      const provider = createFlagScenarioProvider();
      const scenarios = provider.getAvailableScenarios();

      const selectOptions = scenarios.map((s) => ({
        label: s.name,
        value: s.id,
      }));

      expect(selectOptions.length).toBeGreaterThanOrEqual(4);
      selectOptions.forEach((option) => {
        expect(option.label).toBeDefined();
        expect(option.value).toBeDefined();
      });
    });
  });
});
