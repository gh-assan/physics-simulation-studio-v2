import { StartupHealthCheck } from "@studio/StartupHealthCheck";
import { Studio } from "@studio/Studio";

describe("StartupHealthCheck", () => {
  let studio: Studio;
  let healthCheck: StartupHealthCheck;

  beforeEach(async () => {
    // Create studio instance
    studio = new Studio();
    await studio.start();
    healthCheck = new StartupHealthCheck(studio);
  });

  describe("runAll", () => {
    it("runs all health checks", async () => {
      const results = await healthCheck.runAll();
      expect(results.length).toBeGreaterThan(0);
    });

    it("returns health check results", async () => {
      const results = await healthCheck.runAll();
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(5); // At least 5 checks
    });
  });

  describe("checkWorld", () => {
    it("detects world availability", async () => {
      await healthCheck.runAll();
      const worldCheck = healthCheck["results"].find((r) => r.name === "ECS World");
      expect(worldCheck?.success).toBe(true);
      expect(worldCheck?.critical).toBe(true);
    });

    it("detects missing world", async () => {
      (studio as any).world = null;

      await healthCheck.runAll();
      const worldCheck = healthCheck["results"].find((r) => r.name === "ECS World");
      expect(worldCheck?.success).toBe(false);
      expect(worldCheck?.error?.message).toContain("World not initialized");
    });
  });

  describe("checkEventBus", () => {
    it("detects event bus availability", async () => {
      await healthCheck.runAll();
      const ebCheck = healthCheck["results"].find((r) => r.name === "Event Bus");
      expect(ebCheck?.success).toBe(true);
      expect(ebCheck?.critical).toBe(true);
    });

    it("detects missing event bus", async () => {
      (studio as any).eventBus = null;

      await healthCheck.runAll();
      const ebCheck = healthCheck["results"].find((r) => r.name === "Event Bus");
      expect(ebCheck?.success).toBe(false);
    });
  });

  describe("checkRenderingContext", () => {
    it("detects rendering context availability", async () => {
      await healthCheck.runAll();
      const rcCheck = healthCheck["results"].find((r) => r.name === "Rendering Context");
      expect(rcCheck?.success).toBe(true);
      expect(rcCheck?.critical).toBe(true);
    });

    it("detects missing rendering context", async () => {
      (studio as any).rendering = null;

      await healthCheck.runAll();
      const rcCheck = healthCheck["results"].find((r) => r.name === "Rendering Context");
      expect(rcCheck?.success).toBe(false);
    });

    it("detects missing scene", async () => {
      (studio.rendering as any).scene = null;

      await healthCheck.runAll();
      const rcCheck = healthCheck["results"].find((r) => r.name === "Rendering Context");
      expect(rcCheck?.success).toBe(false);
      expect(rcCheck?.error?.message).toContain("Scene not available");
    });

    it("detects missing camera", async () => {
      (studio.rendering as any).camera = null;

      await healthCheck.runAll();
      const rcCheck = healthCheck["results"].find((r) => r.name === "Rendering Context");
      expect(rcCheck?.success).toBe(false);
      expect(rcCheck?.error?.message).toContain("Camera not available");
    });
  });

  describe("checkPhysicsEngine", () => {
    it("detects physics engine availability", async () => {
      await healthCheck.runAll();
      const peCheck = healthCheck["results"].find((r) => r.name === "Physics Engine");
      expect(peCheck?.success).toBe(true);
      expect(peCheck?.critical).toBe(true);
    });

    it("detects missing physics engine", async () => {
      (studio as any).physics = null;

      await healthCheck.runAll();
      const peCheck = healthCheck["results"].find((r) => r.name === "Physics Engine");
      expect(peCheck?.success).toBe(false);
    });

    it("validates physics engine initialization", async () => {
      await healthCheck.runAll();
      const peCheck = healthCheck["results"].find((r) => r.name === "Physics Engine");
      expect(peCheck?.details).toContain("Gravity");
    });
  });

  describe("checkPluginRegistry", () => {
    it("detects plugin registry availability", async () => {
      await healthCheck.runAll();
      const prCheck = healthCheck["results"].find((r) => r.name === "Plugin Registry");
      expect(prCheck?.success).toBe(true);
      expect(prCheck?.critical).toBe(true);
    });

    it("validates plugins are loaded", async () => {
      await healthCheck.runAll();
      const prCheck = healthCheck["results"].find((r) => r.name === "Plugin Registry");
      expect(prCheck?.details).toContain("plugins loaded");
    });

    it("detects missing plugin registry", async () => {
      (studio as any)._pluginRegistry = null;

      // This will throw when accessing pluginRegistry getter
      await healthCheck.runAll();
      const prCheck = healthCheck["results"].find((r) => r.name === "Plugin Registry");
      expect(prCheck?.success).toBe(false);
    });
  });

  describe("checkScheduler", () => {
    it("detects scheduler availability", async () => {
      await healthCheck.runAll();
      const schedCheck = healthCheck["results"].find((r) => r.name === "Runtime Scheduler");
      expect(schedCheck?.success).toBe(true);
      expect(schedCheck?.critical).toBe(false); // Non-critical
    });
  });

  describe("checkUI", () => {
    it("detects UI manager availability", async () => {
      await healthCheck.runAll();
      const uiCheck = healthCheck["results"].find((r) => r.name === "UI Manager");
      expect(uiCheck?.success).toBe(true);
      expect(uiCheck?.critical).toBe(false); // Non-critical
    });
  });

  describe("getFailures", () => {
    it("returns only failed checks", async () => {
      (studio as any).world = null;

      await healthCheck.runAll();
      const failures = healthCheck.getFailures();

      expect(failures.length).toBeGreaterThan(0);
      expect(failures.every((f) => !f.success)).toBe(true);
    });

    it("returns empty array when all pass", async () => {
      await healthCheck.runAll();
      const failures = healthCheck.getFailures();

      expect(failures.length).toBe(0);
    });
  });

  describe("hasCriticalFailures", () => {
    it("identifies critical failures", async () => {
      (studio as any).world = null;

      await healthCheck.runAll();
      expect(healthCheck.hasCriticalFailures()).toBe(true);
    });

    it("ignores non-critical failures", async () => {
      // Break a non-critical service
      (studio as any).ui = null;

      await healthCheck.runAll();
      expect(healthCheck.hasCriticalFailures()).toBe(false);
    });

    it("returns false when all checks pass", async () => {
      await healthCheck.runAll();
      expect(healthCheck.hasCriticalFailures()).toBe(false);
    });
  });

  describe("getSummary", () => {
    it("generates summary for all passing", async () => {
      await healthCheck.runAll();
      const summary = healthCheck.getSummary();

      expect(summary).toContain("Health Check:");
      expect(summary).toContain("passed");
      expect(summary).not.toContain("critical failures");
    });

    it("generates summary with critical failures", async () => {
      (studio as any).world = null;

      await healthCheck.runAll();
      const summary = healthCheck.getSummary();

      expect(summary).toContain("Health Check:");
      expect(summary).toContain("critical failures");
    });

    it("shows correct counts", async () => {
      await healthCheck.runAll();
      const results = healthCheck["results"];
      const passed = results.filter((r) => r.success).length;
      const total = results.length;
      const summary = healthCheck.getSummary();

      expect(summary).toContain(`${passed}/${total}`);
    });
  });
});
