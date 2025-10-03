import { System } from "@core/System";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { IParameterSchema } from "@interfaces/IParameterSchema";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";

// Import ECS systems and physics adapter
import { SolarSystemPhysicsAdapter } from "./physics/SolarSystemPhysicsAdapter";
import { SolarSystemRenderer } from "./SolarSystemRenderer";
import { __setSolarSystemSceneBuilderContext } from "./SolarSystemSceneBuilder";
import { SolarSystemCreationService } from "./services/SolarSystemCreationService";
import { CelestialDebugSystem, SolarSystemMetricsSystem, SolarSystemPhysicsSystem } from "./systems";

/**
 * SolarSystemPlugin (ECS-based)
 *
 * This plugin implements n-body gravitational simulation using the ECS architecture.
 * It bridges the preserved SolarSystemEngine with new ECS components and systems.
 *
 * Architecture:
 * - SolarSystemPhysicsAdapter: Bridges SolarSystemEngine with ECS components
 * - SolarSystemPhysicsSystem: Main physics stepping and synchronization
 * - CelestialDebugSystem: Debug visualization and monitoring
 * - SolarSystemMetricsSystem: Performance and physics metrics collection
 */
export class SolarSystemPlugin implements ISimulationPlugin {
  private systems: System[] = [];
  private creationService: IEntityCreationService | null = null;
  private eventBusRef: { publish?: (e: string, p: any) => void } | undefined;
  private logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void } = {};

  // ECS-specific components
  private physicsAdapter: SolarSystemPhysicsAdapter;
  private entityCreationService: SolarSystemCreationService;
  private physicsSystem: SolarSystemPhysicsSystem | null = null;
  private debugSystem: CelestialDebugSystem | null = null;
  private metricsSystem: SolarSystemMetricsSystem | null = null;

  constructor() {
    // Initialize physics adapter with default options
    this.physicsAdapter = new SolarSystemPhysicsAdapter({
      gravitationalConstant: 6.6743e-11, // m^3 kg^-1 s^-2
      mutualGravity: true, // Enable full N-body simulation
    });

    // Initialize entity creation service
    this.entityCreationService = new SolarSystemCreationService();
  }

  getName(): string {
    return "Solar System Plugin";
  }

  /** Legacy register method (required by interface) */
  register(rapierWorld: RapierWorld, context: IStudio): void {
    // Delegate to unified setup
    this.__internalSetup({
      world: context.world as any,
      eventBus: (context as any).eventBus,
      logger: context.logger,
      studio: context,
      graphics: (context as any).graphics,
      renderOrchestrator: (context as any).renderOrchestrator,
    });
  }

  /** Service-bag based registration (preferred path) */
  registerWithServices(bag: CoreServiceBag): void {
    this.__internalSetup({
      world: bag.world,
      eventBus: bag.eventBus,
      logger: bag.logger,
      studio: null,
      graphics: (bag.renderingHost as any) || (bag.studio as any)?.graphics,
      renderOrchestrator: (bag.studio as any)?.renderOrchestrator,
    });
  }

  /** Unified internal setup used by both registration paths */
  private __internalSetup(deps: {
    world: ECSWorld;
    eventBus: any;
    logger: { info?: (...a: any[]) => void; warn?: (...a: any[]) => void };
    studio: IStudio | null;
    graphics?: any;
    renderOrchestrator?: any;
  }): void {
    this.logger = deps.logger || {};
    this.eventBusRef = deps.eventBus;

    try {
      // Create ECS systems in proper order
      this.physicsSystem = new SolarSystemPhysicsSystem(deps.world, this.physicsAdapter, deps.eventBus);

      this.debugSystem = new CelestialDebugSystem(deps.world, deps.eventBus);

      this.metricsSystem = new SolarSystemMetricsSystem(deps.world, deps.eventBus, this.physicsAdapter);

      // Add systems to collection and register with ECS world
      this.systems = [this.physicsSystem, this.debugSystem, this.metricsSystem];

      for (const system of this.systems) {
        deps.world.addSystem(system);
      }

      // Register renderer with render orchestrator (Progress Marker 3.1)
      try {
        const renderer = new SolarSystemRenderer(deps.graphics as any, deps.world as any);
        deps.renderOrchestrator?.registerRenderer(renderer);
        this.logger.info?.("SolarSystemPlugin: SolarSystemRenderer registered via plugin");
      } catch {
        /* swallow renderer registration issues (e.g., headless test env) */
      }

      // Set up scene builder context (Progress Marker 3.5)
      try {
        __setSolarSystemSceneBuilderContext({
          world: deps.world,
          entityCreationService: (this.entityCreationService as any).internalService,
        });
        this.logger.info?.("SolarSystemPlugin: Scene builder context configured");
      } catch {
        /* ignore context binding errors */
      }

      // Set the entity creation service as the plugin's creation service
      this.creationService = this.entityCreationService as any;

      this.logger.info?.("SolarSystemPlugin: ECS systems registered successfully");
    } catch (error) {
      this.logger.warn?.("SolarSystemPlugin: Failed to initialize systems", error);
      throw error;
    }
  }

  getSystems(): System[] {
    return this.systems;
  }

  getParameterSchema(): IParameterSchema | null {
    // TODO Phase 4: Implement parameter schema for solar system controls
    return null;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    // TODO Phase 4: Implement control panel provider
    return undefined;
  }

  /**
   * Get current physics metrics (useful for debugging and monitoring)
   */
  public getPhysicsMetrics() {
    return this.physicsSystem?.getPhysicsMetrics() ?? null;
  }

  /**
   * Get debug information for celestial bodies
   */
  public getDebugInfo() {
    return this.debugSystem?.getDebugInfo() ?? null;
  }

  /**
   * Get orbital stability metrics
   */
  public getOrbitalMetrics() {
    return this.metricsSystem?.getOrbitalStabilityMetrics() ?? null;
  }

  /**
   * Check if plugin is properly initialized
   */
  public isInitialized(): boolean {
    return this.physicsSystem?.isInitialized() === true && this.systems.length > 0;
  }

  /**
   * Manual system reinitialization (useful for tests)
   */
  public reinitializeSystems(): void {
    this.physicsSystem?.reinitializeAdapter();
  }
}

export default SolarSystemPlugin;
