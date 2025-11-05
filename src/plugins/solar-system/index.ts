import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IEntityCreationService } from "@interfaces/IEntityCreationService";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { solarSystemParameterSchema } from "./parameterSchema";
import { SolarSystemPhysicsAdapter } from "./physics/SolarSystemPhysicsAdapter";
import { DynamicLightingRenderer } from "./rendering/DynamicLightingRenderer";
import { createSolarSystemControlPanelProvider } from "./SolarSystemControlPanelProvider";
import { SolarSystemRenderer } from "./SolarSystemRenderer";
import { __setSolarSystemSceneBuilderContext } from "./SolarSystemSceneBuilder";
import { SolarSystemCreationService } from "./services/SolarSystemCreationService";
import { CelestialDebugSystem, SolarSystemMetricsSystem, SolarSystemPhysicsSystem } from "./systems";

export class SolarSystemPlugin extends BaseSimulationPlugin {
  private timeScale = 86400;
  private dynamicLightingEnabled = true;

  private physicsAdapter: SolarSystemPhysicsAdapter;
  private entityCreationService: SolarSystemCreationService;

  private physicsSystem: SolarSystemPhysicsSystem | null = null;

  constructor(_physicsEngine?: any, _world?: any) {
    super();
    this.physicsAdapter = new SolarSystemPhysicsAdapter();
    this.entityCreationService = new SolarSystemCreationService();
  }

  getName(): string {
    return "Solar System Plugin";
  }

  protected createSystems(): System[] {
    this.physicsSystem = new SolarSystemPhysicsSystem(this.world, this.physicsAdapter, this.eventBus, () => this.timeScale);
    const debugSystem = new CelestialDebugSystem(this.world, this.eventBus);
    const metricsSystem = new SolarSystemMetricsSystem(this.world, this.eventBus, this.physicsAdapter);

    return [this.physicsSystem, debugSystem, metricsSystem];
  }

  protected createRenderers(): any[] {
    const solarSystemRenderer = new SolarSystemRenderer(this.renderingContext, this.world as any);
    const dynamicLightingRenderer = new DynamicLightingRenderer(this.world as any, this.renderingContext as any);

    const renderers: any[] = [solarSystemRenderer];
    if (this.dynamicLightingEnabled) {
      renderers.push(dynamicLightingRenderer);
    }
    return renderers;
  }

  protected onSetupComplete(bag: CoreServiceBag): void {
    if (bag.renderingContext) {
      try {
        (bag.renderingContext.infrastructure as any)?.ensureInfrastructure?.();
        this.logger.info?.("SolarSystemPlugin: Preserving basic lighting infrastructure for compatibility");
      } catch (error) {
        this.logger.warn?.("SolarSystemPlugin: Failed to configure infrastructure policies", error);
      }
    }

    try {
      __setSolarSystemSceneBuilderContext({
        world: this.world,
        entityCreationService: (this.entityCreationService as any).internalService,
      });
      this.logger.info?.("SolarSystemPlugin: Scene builder context configured");
    } catch {
      /* ignore context binding errors */
    }

    if (bag.controlPanelProviders) {
      const provider = this.getControlPanelProvider();
      if (provider) {
        bag.controlPanelProviders.push(provider);
      }
    }
  }

  protected onCleanup(): void {
    this.logger.info?.("SolarSystemPlugin: Custom cleanup complete");
  }

  getParameterSchema(): IParameterSchema | null {
    return solarSystemParameterSchema as IParameterSchema;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.entityCreationService as any;
  }

  getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    return createSolarSystemControlPanelProvider(
      () => this.getTimeScale(),
      (groupId, parameterId, value) => this.updateParameter(groupId, parameterId, value),
      () => this.createSolarSystem(),
      (preset) => this.applyScenario(preset)
    );
  }

  public getPhysicsMetrics() {
    return this.physicsSystem?.getPhysicsMetrics() ?? null;
  }

  public getDebugInfo() {
    const systems = this.getSystems();
    const debugSystem = systems.find((s) => s instanceof CelestialDebugSystem) as CelestialDebugSystem | undefined;
    return debugSystem?.getDebugInfo() ?? null;
  }

  public getOrbitalMetrics() {
    const systems = this.getSystems();
    const metricsSystem = systems.find((s) => s instanceof SolarSystemMetricsSystem) as SolarSystemMetricsSystem | undefined;
    return metricsSystem?.getOrbitalStabilityMetrics() ?? null;
  }

  public isInitialized(): boolean {
    return this.physicsSystem?.isInitialized() === true;
  }

  public reinitializeSystems(): void {
    this.physicsSystem?.reinitializeAdapter();
  }

  public getLastMeasuredPeriod(): number | undefined {
    return this.physicsSystem?.getPhysicsMetrics()?.lastMeasuredPeriod ?? undefined;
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

  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (groupId === "time" && parameterId === "timeScale") {
      const v = Number(value);
      if (!Number.isNaN(v) && v > 0) this.timeScale = v;
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      return;
    }

    if (groupId === "physicsSettings" && parameterId === "mutualGravity") {
      const enabled = Boolean(value);
      this.physicsSystem?.setMutualGravity?.(enabled);
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      this.safePublish("physics-settings-changed", { [parameterId]: value });
      return;
    }

    if (groupId === "rendering" && parameterId === "dynamicLighting") {
      const enable = Boolean(value);
      this.dynamicLightingEnabled = enable;
      this.logger.info?.(`SolarSystemPlugin: dynamicLighting ${enable ? "enabled" : "disabled"}`);
      this.safePublish("runtime-config-changed", { groupId, parameterId, value });
      return;
    }
  }

  private safePublish(event: string, payload: any): void {
    try {
      this.eventBus?.publish?.(event, payload);
    } catch {
      // ignore publish errors
    }
  }

  private createSolarSystem(): void {
    if (!this.entityCreationService || !this.world) {
      this.logger.warn?.("SolarSystemPlugin: Service or world not available");
      return;
    }

    try {
      this.entityCreationService.createFromUIState({ kind: "solar-system" }, this.world);
      this.logger.info?.("SolarSystemPlugin: Solar system created successfully");
    } catch (error) {
      this.logger.warn?.("SolarSystemPlugin: Failed to create solar system", error);
    }
  }

  private applyScenario(preset: string): void {
    if (!this.entityCreationService || !this.world) return;

    try {
      const entities =
        preset === "inner-planets" ? (this.entityCreationService as any).internalService.createBasicSolarSystem() : (this.entityCreationService as any).internalService.createExtendedSolarSystem();

      for (const e of entities) this.world.addEntity(e);
      this.physicsSystem?.reinitializeAdapter();
      this.logger.info?.(`SolarSystemPlugin: Scenario applied (${preset}) with ${entities.length} bodies`);
    } catch (e) {
      this.logger.warn?.("SolarSystemPlugin: applyScenario failed", e);
    }
  }
}

export default SolarSystemPlugin;
