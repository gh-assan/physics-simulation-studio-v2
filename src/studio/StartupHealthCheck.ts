import type { Studio } from "./Studio";

/**
 * Health check result for a single service
 */
export interface HealthCheckResult {
  name: string;
  success: boolean;
  error?: Error;
  details?: string;
  critical: boolean; // If true, failure blocks startup
}

/**
 * StartupHealthCheck - Validates critical services during startup
 *
 * Checks:
 * - Physics engine initialized
 * - Rendering context available
 * - Critical plugins loaded
 * - Event bus working
 * - World created
 */
export class StartupHealthCheck {
  private results: HealthCheckResult[] = [];

  constructor(private studio: Studio) {}

  /**
   * Run all health checks
   * Returns array of results
   */
  async runAll(): Promise<HealthCheckResult[]> {
    this.results = [];

    // Critical checks
    await this.checkWorld();
    await this.checkEventBus();
    await this.checkRenderingContext();
    await this.checkPhysicsEngine();
    await this.checkPluginRegistry();

    // Optional checks
    await this.checkScheduler();
    await this.checkUI();

    return this.results;
  }

  /**
   * Get only failed checks
   */
  getFailures(): HealthCheckResult[] {
    return this.results.filter((r) => !r.success);
  }

  /**
   * Check if any critical checks failed
   */
  hasCriticalFailures(): boolean {
    return this.results.some((r) => r.critical && !r.success);
  }

  /**
  /**
   * Get summary string for logging/display
   */
  getSummary(): string {
    const total = this.results.length;
    const passed = this.results.filter((r) => r.success).length;
    const critical = this.results.filter((r) => r.critical && !r.success).length;

    return `Health Check: ${passed}/${total} passed${critical > 0 ? ` (${critical} critical failures)` : ""}`;
  }

  // Individual health checks

  private async checkWorld(): Promise<void> {
    try {
      if (!this.studio.world) {
        throw new Error("World not initialized");
      }

      // Verify world has basic functionality
      const entities = this.studio.world.getEntities();
      if (!Array.isArray(entities)) {
        throw new Error("World.getEntities() not working");
      }

      this.results.push({
        name: "ECS World",
        success: true,
        critical: true,
        details: `${entities.length} entities`,
      });
    } catch (error) {
      this.results.push({
        name: "ECS World",
        success: false,
        critical: true,
        error: error as Error,
      });
    }
  }

  private async checkEventBus(): Promise<void> {
    try {
      if (!this.studio.eventBus) {
        throw new Error("EventBus not initialized");
      }

      // Test publish/subscribe
      let testReceived = false;
      const callback = () => {
        testReceived = true;
      };

      this.studio.eventBus.subscribe("__health_check__", callback);
      this.studio.eventBus.publish("__health_check__", {});
      this.studio.eventBus.unsubscribe("__health_check__", callback);

      if (!testReceived) {
        throw new Error("EventBus publish/subscribe not working");
      }

      this.results.push({
        name: "Event Bus",
        success: true,
        critical: true,
        details: "Pub/sub working",
      });
    } catch (error) {
      this.results.push({
        name: "Event Bus",
        success: false,
        critical: true,
        error: error as Error,
      });
    }
  }

  private async checkRenderingContext(): Promise<void> {
    try {
      if (!this.studio.rendering) {
        throw new Error("RenderingContext not initialized");
      }

      // Check critical properties
      if (!this.studio.rendering.scene) {
        throw new Error("Scene not available");
      }

      if (!this.studio.rendering.camera) {
        throw new Error("Camera not available");
      }

      this.results.push({
        name: "Rendering Context",
        success: true,
        critical: true,
        details: "Scene and camera available",
      });
    } catch (error) {
      this.results.push({
        name: "Rendering Context",
        success: false,
        critical: true,
        error: error as Error,
      });
    }
  }

  private async checkPhysicsEngine(): Promise<void> {
    try {
      if (!this.studio.physics) {
        throw new Error("Physics engine not initialized");
      }

      // Verify physics is initialized
      const gravity = this.studio.physics.getGravity();
      if (!gravity || typeof gravity.y !== "number") {
        throw new Error("Physics engine not properly initialized");
      }

      this.results.push({
        name: "Physics Engine",
        success: true,
        critical: true,
        details: `Gravity: ${gravity.y}`,
      });
    } catch (error) {
      this.results.push({
        name: "Physics Engine",
        success: false,
        critical: true,
        error: error as Error,
      });
    }
  }

  private async checkPluginRegistry(): Promise<void> {
    try {
      const registry = this.studio.pluginRegistry;

      if (!registry) {
        throw new Error("PluginRegistry not initialized");
      }

      const plugins = registry.getPlugins();

      if (!Array.isArray(plugins)) {
        throw new Error("PluginRegistry.getPlugins() not working");
      }

      if (plugins.length === 0) {
        throw new Error("No plugins registered");
      }

      this.results.push({
        name: "Plugin Registry",
        success: true,
        critical: true,
        details: `${plugins.length} plugins loaded`,
      });
    } catch (error) {
      this.results.push({
        name: "Plugin Registry",
        success: false,
        critical: true,
        error: error as Error,
      });
    }
  }

  private async checkScheduler(): Promise<void> {
    try {
      const scheduler = this.studio.getRuntimeScheduler();

      if (!scheduler) {
        throw new Error("RuntimeScheduler not available");
      }

      this.results.push({
        name: "Runtime Scheduler",
        success: true,
        critical: false,
        details: "Available",
      });
    } catch (error) {
      this.results.push({
        name: "Runtime Scheduler",
        success: false,
        critical: false,
        error: error as Error,
      });
    }
  }

  private async checkUI(): Promise<void> {
    try {
      if (!this.studio.ui) {
        throw new Error("UIManager not initialized");
      }

      this.results.push({
        name: "UI Manager",
        success: true,
        critical: false,
        details: "Available",
      });
    } catch (error) {
      this.results.push({
        name: "UI Manager",
        success: false,
        critical: false,
        error: error as Error,
      });
    }
  }
}
