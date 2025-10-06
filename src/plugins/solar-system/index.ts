import { System } from "@core/System";
import { World as ECSWorld } from "@core/World";
import { World as RapierWorld } from "@dimforge/rapier3d-compat";
import { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { IParameterSchema } from "@interfaces/IParameterSchema";
import { ISimulationPlugin } from "@interfaces/ISimulationPlugin";
import { IStudio } from "@interfaces/IStudio";
import { solarSystemParameterSchema } from "./parameterSchema";
// Import ECS systems and physics adapter
import { SolarSystemPhysicsAdapter } from "./physics/SolarSystemPhysicsAdapter";
import { DynamicLightingRenderer } from "./rendering/DynamicLightingRenderer";
import { createSolarSystemControlPanelProvider } from "./SolarSystemControlPanelProvider";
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
  private __orchestratorRef: { registerRenderer?: (r: any) => void; unregisterRenderer?: (r: any) => void } | undefined;

  // World reference for entity creation
  private worldRef: ECSWorld | null = null;

  private timeScale = 86400; // Default to 1 day per second for visible orbital motion

  // ECS-specific components
  private physicsAdapter: SolarSystemPhysicsAdapter;
  private entityCreationService: SolarSystemCreationService;
  private physicsSystem: SolarSystemPhysicsSystem | null = null;
  private debugSystem: CelestialDebugSystem | null = null;
  private metricsSystem: SolarSystemMetricsSystem | null = null;

  // Rendering feature flags/state
  private dynamicLightingEnabled = true;
  private dynamicLightingRenderer: DynamicLightingRenderer | null = null;

  // Phase 31.D: Mesh observer cleanup function
  private meshObserverUnregister: (() => void) | null = null;

  constructor(physicsEngine?: any, world?: any) {
    // Initialize physics adapter (parameters ignored - using ECS approach)
    this.physicsAdapter = new SolarSystemPhysicsAdapter();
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
      controlPanelProviders: [],
    });
  }

  /** Service-bag based registration (preferred path) */
  registerWithServices(bag: CoreServiceBag): void {
    this.__internalSetup({
      world: bag.world,
      eventBus: bag.eventBus,
      logger: bag.logger,
      studio: null,
      graphics: (bag.studio as any)?.graphics || (bag.renderingHost as any), // Try studio.graphics first for full API
      renderOrchestrator: (bag.studio as any)?.renderOrchestrator,
      controlPanelProviders: bag.controlPanelProviders,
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
    controlPanelProviders?: any[];
  }): void {
    this.logger = deps.logger || {};
    this.eventBusRef = deps.eventBus;
    this.worldRef = deps.world;
    this.__orchestratorRef = deps.renderOrchestrator;

    // Phase 31.D: Configure plugin-owned appearance and lighting
    if (deps.graphics) {
      try {
        // Set neutral appearance policy - plugin will control all material appearance
        deps.graphics.setAppearancePolicy("neutral");

        // Set infrastructure mode to none - plugin will manage all lighting
        deps.graphics.setInfrastructureMode("none");

        // Ensure infrastructure setup reflects the new mode
        deps.graphics.ensureInfrastructure();

        this.logger.info?.("SolarSystemPlugin: Configured neutral appearance and no-infrastructure mode");
      } catch (error) {
        this.logger.warn?.("SolarSystemPlugin: Failed to configure appearance/infrastructure policies", error);
      }

      // Register mesh observer for immediate material enhancement
      try {
        if (typeof deps.graphics?.registerMeshObserver === "function") {
          const unregisterObserver = deps.graphics.registerMeshObserver({
            onAdded: (id: string, mesh: any) => {
              this.logger.info?.(`SolarSystemPlugin: Mesh observer - enhancing mesh ${id} immediately`);

              // Find the entity with this ID and enhance its material immediately
              if (this.worldRef) {
                const entities = this.worldRef.getEntities();
                const entity = entities.find((e) => e.id === id);
                if (entity) {
                  const celestialBody = entity.getComponent("CelestialBody" as any) as any;
                  if (celestialBody) {
                    // Import MaterialManager locally for immediate enhancement
                    import("./rendering/MaterialManager")
                      .then(({ MaterialManager }) => {
                        const materialManager = new MaterialManager();
                        materialManager.enhanceMesh(id, celestialBody, deps.graphics);
                        this.logger.info?.(`SolarSystemPlugin: Immediately enhanced mesh ${id} with celestial body materials`);
                      })
                      .catch((error) => {
                        this.logger.warn?.(`SolarSystemPlugin: Failed to enhance mesh ${id}`, error);
                      });
                  }
                }
              }
            },
            onRemoved: (id: string) => {
              this.logger.info?.(`SolarSystemPlugin: Mesh observer - mesh ${id} removed`);
            },
          });

          this.logger.info?.("SolarSystemPlugin: Registered mesh observer for immediate material enhancement");

          // Store unregister function for cleanup
          this.meshObserverUnregister = unregisterObserver;
        } else {
          this.logger.warn?.("SolarSystemPlugin: registerMeshObserver not available on graphics manager");
        }
      } catch (error) {
        this.logger.warn?.("SolarSystemPlugin: Failed to register mesh observer", error);
      }
    }

    try {
      // Create ECS systems in proper order
      this.physicsSystem = new SolarSystemPhysicsSystem(deps.world, this.physicsAdapter, deps.eventBus, () => this.timeScale);

      this.debugSystem = new CelestialDebugSystem(deps.world, deps.eventBus);

      this.metricsSystem = new SolarSystemMetricsSystem(deps.world, deps.eventBus, this.physicsAdapter);

      // Add systems to collection and register with ECS world
      this.systems = [this.physicsSystem, this.debugSystem, this.metricsSystem];

      for (const system of this.systems) {
        deps.world.addSystem(system);
      }

      // Register renderers with render orchestrator (Progress Marker 3.1)
      try {
        const renderer = new SolarSystemRenderer(deps.graphics as any, deps.world as any);
        deps.renderOrchestrator?.registerRenderer(renderer);
        this.logger.info?.("SolarSystemPlugin: SolarSystemRenderer registered via plugin");
      } catch {
        /* swallow renderer registration issues (e.g., headless test env) */
      }

      // Register dynamic lighting renderer (Task 29A)
      try {
        this.dynamicLightingRenderer = new DynamicLightingRenderer(deps.world as any, deps.graphics as any);
        if (this.dynamicLightingEnabled) {
          deps.renderOrchestrator?.registerRenderer(this.dynamicLightingRenderer);
          this.logger.info?.("SolarSystemPlugin: DynamicLightingRenderer registered via plugin");
        }
      } catch {
        /* swallow dynamic lighting renderer issues */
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

      // Register control panel provider
      if (deps.controlPanelProviders) {
        const provider = this.getControlPanelProvider();
        if (provider) {
          deps.controlPanelProviders.push(provider);
        }
      }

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
    // Provide schema for basic parameters, while actions live in the control panel provider
    return solarSystemParameterSchema as IParameterSchema;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    return createSolarSystemControlPanelProvider(
      () => this.getTimeScale(),
      (groupId, parameterId, value) => this.updateParameter(groupId, parameterId, value),
      () => this.createSolarSystem(),
      (preset) => this.applyScenario(preset)
    );
  }

  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId === "time" && parameterId === "timeScale") {
      const v = Number(value);
      if (!Number.isNaN(v) && v > 0) this.timeScale = v;
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      return;
    }
    if (groupId === "physicsSettings" && parameterId === "mutualGravity") {
      const enabled = Boolean(value);
      // Reconfigure physics adapter via system to reflect new mutualGravity mode
      this.physicsSystem?.setMutualGravity?.(enabled);
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      this.safePublish("physics-settings-changed", { [parameterId]: value });
      return;
    }

    // Rendering parameters
    if (groupId === "rendering" && parameterId === "dynamicLighting") {
      const enable = Boolean(value);
      this.dynamicLightingEnabled = enable;
      // Toggle registration with the orchestrator if available
      try {
        const orchestrator: any = (this as any)["__orchestratorRef"];
        if (orchestrator && this.dynamicLightingRenderer) {
          if (!enable) {
            orchestrator.unregisterRenderer?.(this.dynamicLightingRenderer);
          } else {
            orchestrator.registerRenderer?.(this.dynamicLightingRenderer);
          }
        }
      } catch {
        /* ignore */
      }
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      return;
    }
  }

  /**
   * Safely publish UI/runtime events without throwing in headless/test environments
   */
  private safePublish(event: string, payload: any): void {
    try {
      this.eventBusRef?.publish?.(event, payload);
    } catch {
      // ignore publish errors in headless/test env
    }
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

  // Legacy compatibility methods for tests
  public setActive(active: boolean): void {
    this.logger.info?.(`SolarSystemPlugin: setActive(${active}) called`);
  }

  public getLastMeasuredPeriod(): number | undefined {
    const period = this.physicsSystem?.getPhysicsMetrics()?.lastMeasuredPeriod;
    return period ?? undefined;
  }

  public getTimeScale(): number {
    return this.timeScale;
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale;
  }

  public getTotalEnergy(): number {
    return this.physicsSystem?.getPhysicsMetrics()?.totalEnergy ?? 0;
  }

  private createSolarSystem(): void {
    if (!this.entityCreationService || !this.worldRef) {
      this.logger.warn?.("SolarSystemPlugin: Service or world not available");
      return;
    }

    try {
      this.entityCreationService.createFromUIState({ kind: "solar-system" }, this.worldRef);
      this.logger.info?.("SolarSystemPlugin: Solar system created successfully");
    } catch (error) {
      this.logger.warn?.("SolarSystemPlugin: Failed to create solar system", error);
    }
  }

  private applyScenario(preset: string): void {
    if (!this.entityCreationService || !this.worldRef) return;
    try {
      let entities: any[];

      if (preset === "inner-planets") {
        // Create basic system (Sun, Earth, Mars) for inner planets
        entities = (this.entityCreationService as any).internalService.createBasicSolarSystem();
      } else if (preset === "full-basic") {
        // Create extended system with all planets
        entities = (this.entityCreationService as any).internalService.createExtendedSolarSystem();
      } else {
        // Default to full system for unknown presets
        entities = (this.entityCreationService as any).internalService.createExtendedSolarSystem();
      }

      for (const e of entities) this.worldRef.addEntity(e);
      this.physicsSystem?.reinitializeAdapter();
      this.logger.info?.(`SolarSystemPlugin: Scenario applied (${preset}) with ${entities.length} bodies`);
    } catch (e) {
      this.logger.warn?.("SolarSystemPlugin: applyScenario failed", e);
    }
  }
}

export default SolarSystemPlugin;
