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

  // World reference for entity creation
  private worldRef: ECSWorld | null = null;

  private timeScale = 86400; // Default to 1 day per second for visible orbital motion

  // ECS-specific components
  private physicsAdapter: SolarSystemPhysicsAdapter;
  private entityCreationService: SolarSystemCreationService;
  private physicsSystem: SolarSystemPhysicsSystem | null = null;
  private debugSystem: CelestialDebugSystem | null = null;
  private metricsSystem: SolarSystemMetricsSystem | null = null;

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
      graphics: (bag.renderingHost as any) || (bag.studio as any)?.graphics,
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
    // TODO Phase 4: Implement parameter schema for solar system controls
    return null;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }

  getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    const provider: any = {
      providerId: "solar-system-provider",
      getParameterGroups: () => [this.buildTimeGroup(), this.buildPhysicsSettingsGroup(), this.buildActivationGroup(), this.buildScenariosGroup()],
      getCurrentParameters: () => ({
        time: { timeScale: this.timeScale },
        physicsSettings: { mutualGravity: true }, // default true; will be expanded later
      }),
      updateParameter: (groupId: string, parameterId: string, value: unknown) => this.updateParameter(groupId, parameterId, value),
    };
    return provider;
  }

  private buildTimeGroup(): any {
    return {
      id: "time",
      title: "Time Controls",
      schema: [{ id: "timeScale", label: "Time Scale", type: "number", defaultValue: this.timeScale, min: 0.001, max: 1_000_000, step: 1 }],
      actions: [],
    };
  }

  private buildPhysicsSettingsGroup(): any {
    return {
      id: "physicsSettings",
      title: "Physics Settings",
      schema: [{ id: "mutualGravity", label: "Mutual Gravity (N-body)", type: "boolean", defaultValue: true }],
      actions: [],
    };
  }

  private buildActivationGroup(): any {
    return {
      id: "activation",
      title: "Solar System Simulation",
      schema: [],
      actions: [{ id: "createSolarSystem", label: "Create Solar System", handler: () => this.createSolarSystem() }],
    };
  }

  private buildScenariosGroup(): any {
    return {
      id: "scenarios",
      title: "Scenarios",
      schema: [
        {
          id: "preset",
          label: "Preset",
          type: "select",
          defaultValue: "inner-planets",
          options: [
            { label: "Inner Planets", value: "inner-planets" },
            { label: "Full (Basic)", value: "full-basic" },
          ],
        },
      ],
      actions: [
        {
          id: "applyScenario",
          label: "Apply Scenario",
          handler: (state: Record<string, unknown>) => this.applyScenario(String((state as any)?.preset || "inner-planets")),
        },
      ],
    };
  }

  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId === "time" && parameterId === "timeScale") {
      const v = Number(value);
      if (!Number.isNaN(v) && v > 0) this.timeScale = v;
      try {
        const payload: any = { groupId, parameterId, value };
        this.eventBusRef?.publish?.("runtime-config-changed", payload);
      } catch {}
      return;
    }
    if (groupId === "physicsSettings" && parameterId === "mutualGravity") {
      const enabled = Boolean(value);
      // Reconfigure physics adapter via system to reflect new mutualGravity mode
      this.physicsSystem?.setMutualGravity?.(enabled);
      try {
        const payload: any = { groupId, parameterId, value };
        this.eventBusRef?.publish?.("runtime-config-changed", payload);
        this.eventBusRef?.publish?.("physics-settings-changed", { [parameterId]: value });
      } catch {}
      return;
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
      // For now reuse basic solar system; later extend with richer datasets per preset
      const entities = (this.entityCreationService as any).internalService.createBasicSolarSystem();
      for (const e of entities) this.worldRef.addEntity(e);
      this.physicsSystem?.reinitializeAdapter();
      this.logger.info?.(`SolarSystemPlugin: Scenario applied (${preset})`);
    } catch (e) {
      this.logger.warn?.("SolarSystemPlugin: applyScenario failed", e);
    }
  }
}

export default SolarSystemPlugin;
