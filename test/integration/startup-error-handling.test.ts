import { StartupErrorHandler } from "@studio/StartupErrorHandler";
import { StartupHealthCheck } from "@studio/StartupHealthCheck";
import { Studio } from "@studio/Studio";

describe("Startup Error Handling Integration", () => {
  describe("Normal Startup", () => {
    it("initializes successfully with all services", async () => {
      const studio = new Studio();
      await studio.start();

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      expect(healthCheck.hasCriticalFailures()).toBe(false);
      expect(studio.world).toBeDefined();
      expect(studio.physics).toBeDefined();
      expect(studio.rendering).toBeDefined();
    });

    it("loads all plugins successfully", async () => {
      const studio = new Studio();
      await studio.start();

      const plugins = studio.pluginRegistry.getPlugins();
      expect(plugins.length).toBeGreaterThan(0);

      // Verify each plugin has systems
      for (const plugin of plugins) {
        const systems = plugin.getSystems();
        expect(systems).toBeDefined();
        expect(Array.isArray(systems)).toBe(true);
      }
    });

    it("completes startup within reasonable time", async () => {
      const startTime = Date.now();
      const studio = new Studio();
      await studio.start();
      const endTime = Date.now();

      const duration = endTime - startTime;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });

  describe("Error Scenarios", () => {
    it("handles missing physics engine gracefully", async () => {
      // Physics engine should be auto-loaded
      const studio = new Studio(undefined);
      await studio.start();

      expect(studio.physics).toBeDefined(); // Auto-loaded
    });

    it("detects broken rendering context", async () => {
      const studio = new Studio();
      await studio.start();
      (studio as any).rendering = null;

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      expect(healthCheck.hasCriticalFailures()).toBe(true);
      const failures = healthCheck.getFailures();
      expect(failures.some((f) => f.name === "Rendering Context")).toBe(true);
    });

    it("detects broken world", async () => {
      const studio = new Studio();
      await studio.start();
      (studio as any).world = null;

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      expect(healthCheck.hasCriticalFailures()).toBe(true);
    });

    it("detects plugin registration failures", async () => {
      const studio = new Studio();
      await studio.start();

      // Mock plugin registry to simulate failure
      const mockRegistry = {
        getPlugins: jest.fn().mockReturnValue([]),
        isReady: jest.fn().mockReturnValue(false),
      };
      (studio as any)._pluginRegistry = mockRegistry;

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      expect(healthCheck.hasCriticalFailures()).toBe(true);
    });
  });

  describe("Error UI", () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <div id="app">
          <div class="loading">Loading...</div>
        </div>
      `;
    });

    afterEach(() => {
      document.body.innerHTML = "";
    });

    it("displays error when startup fails", () => {
      const handler = new StartupErrorHandler();
      const error = new Error("Test startup failure");

      handler.showError(error, {
        phase: "Plugin Loading",
        details: ["Plugin X failed to load"],
      });

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("Failed to Start Application");
      expect(appElement?.innerHTML).toContain("Test startup failure");
      expect(appElement?.innerHTML).toContain("Plugin Loading");
    });

    it("removes loading screen on success", () => {
      const handler = new StartupErrorHandler();
      handler.showSuccess();

      const loading = document.querySelector(".loading");
      expect(loading).toBeNull();
    });

    it("shows retry button on error", () => {
      const handler = new StartupErrorHandler();
      const error = new Error("Test error");

      handler.showError(error);

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("Retry");
    });

    it("updates loading message", () => {
      const handler = new StartupErrorHandler();
      handler.updateLoadingMessage("Initializing physics...");

      const loading = document.querySelector(".loading");
      expect(loading?.textContent).toBe("Initializing physics...");
    });
  });

  describe("Timeout Protection", () => {
    it("detects hung initialization", async () => {
      const TIMEOUT_MS = 1000;

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Timeout after ${TIMEOUT_MS}ms`));
        }, TIMEOUT_MS);
      });

      const hungPromise = new Promise(() => {
        // Never resolves
      });

      await expect(Promise.race([hungPromise, timeoutPromise])).rejects.toThrow("Timeout");
    }, 2000);

    it("clears timeout on successful completion", async () => {
      let timeoutId: number | undefined;

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => {
          reject(new Error("Timeout"));
        }, 1000);
      });

      const successPromise = new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 100);
      });

      await Promise.race([successPromise, timeoutPromise]);

      // Clear timeout
      clearTimeout(timeoutId);

      // Should not throw
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
  });

  describe("Health Check Integration", () => {
    it("runs health checks after startup", async () => {
      const studio = new Studio();
      await studio.start();

      const healthCheck = new StartupHealthCheck(studio);
      const results = await healthCheck.runAll();

      expect(results.length).toBeGreaterThan(0);
      expect(healthCheck.hasCriticalFailures()).toBe(false);
    });

    it("identifies all critical services", async () => {
      const studio = new Studio();
      await studio.start();

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      const criticalChecks = healthCheck["results"].filter((r) => r.critical);

      // Should have at least: World, EventBus, RenderingContext, Physics, PluginRegistry
      expect(criticalChecks.length).toBeGreaterThanOrEqual(5);
    });

    it("distinguishes critical from non-critical failures", async () => {
      const studio = new Studio();
      await studio.start();

      // Break a non-critical service
      (studio as any).ui = null;

      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      // Should not have critical failures
      expect(healthCheck.hasCriticalFailures()).toBe(false);

      // But should have some failures
      expect(healthCheck.getFailures().length).toBeGreaterThan(0);
    });
  });

  describe("Error Details Extraction", () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <div id="app">
          <div class="loading">Loading...</div>
        </div>
      `;
    });

    afterEach(() => {
      document.body.innerHTML = "";
    });

    it("provides helpful details for RenderingContext errors", () => {
      const handler = new StartupErrorHandler();
      const error = new Error("RenderingContext is required but not available");

      // Simulate what main.ts does
      const details: string[] = [];
      if (error.message.includes("RenderingContext")) {
        details.push("Graphics initialization failed");
        details.push("Check if WebGL is supported in your browser");
      }

      handler.showError(error, { details });

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("Graphics initialization failed");
      expect(appElement?.innerHTML).toContain("WebGL");
    });

    it("provides helpful details for physics errors", () => {
      const handler = new StartupErrorHandler();
      const error = new Error("Physics engine initialization failed");

      const details: string[] = [];
      if (error.message.toLowerCase().includes("physics")) {
        details.push("Physics engine initialization failed");
        details.push("This might be a WASM loading issue");
      }

      handler.showError(error, { details });

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("WASM loading issue");
    });

    it("provides helpful details for plugin errors", () => {
      const handler = new StartupErrorHandler();
      const error = new Error("Plugin registration failed");

      const details: string[] = [];
      if (error.message.toLowerCase().includes("plugin")) {
        details.push("Plugin registration failed");
        details.push("One or more simulation plugins failed to load");
      }

      handler.showError(error, { details });

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("plugins failed to load");
    });
  });

  describe("Complete Startup Flow", () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <div id="app">
          <div class="loading">Loading Physics Simulation Studio...</div>
        </div>
      `;
    });

    afterEach(() => {
      document.body.innerHTML = "";
    });

    it("simulates successful startup with error handler", async () => {
      const errorHandler = new StartupErrorHandler();

      // Update loading message
      errorHandler.updateLoadingMessage("Initializing physics engine...");
      expect(document.querySelector(".loading")?.textContent).toContain("Initializing physics");

      // Start studio
      const studio = new Studio();
      await studio.start();

      // Run health checks
      errorHandler.updateLoadingMessage("Running health checks...");
      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();

      expect(healthCheck.hasCriticalFailures()).toBe(false);

      // Show success
      errorHandler.showSuccess();
      expect(document.querySelector(".loading")).toBeNull();
    });

    it("simulates failed startup with error display", async () => {
      const errorHandler = new StartupErrorHandler();

      errorHandler.updateLoadingMessage("Initializing physics engine...");

      // Simulate error
      const error = new Error("Test initialization failure");
      errorHandler.showError(error, {
        phase: "Application Startup",
        details: ["Test detail 1", "Test detail 2"],
        canRetry: true,
      });

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("Failed to Start Application");
      expect(appElement?.innerHTML).toContain("Test initialization failure");
      expect(appElement?.innerHTML).toContain("Retry");
    });

    it("simulates timeout scenario", () => {
      const errorHandler = new StartupErrorHandler();

      errorHandler.updateLoadingMessage("Initializing physics engine...");

      // Simulate timeout
      errorHandler.showTimeout(30000);

      const appElement = document.getElementById("app");
      expect(appElement?.innerHTML).toContain("Initialization Timeout");
      expect(appElement?.innerHTML).toContain("30 seconds");
    });
  });
});
