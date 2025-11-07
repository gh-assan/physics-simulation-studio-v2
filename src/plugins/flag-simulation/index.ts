import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { createFlagControlPanelProvider } from "./FlagControlPanelProvider";
import { flagSimulationParameterSchema } from "./parameterSchema";
import { ColorAssignmentService } from "./services/ColorAssignmentService";
import { FlagConstraintSolverSystem } from "./systems/FlagConstraintSolverSystem";
import { FlagForceApplicationSystem } from "./systems/FlagForceApplicationSystem";
import { FlagInitializationSystem } from "./systems/FlagInitializationSystem";
import { FlagIntegrationSystem } from "./systems/FlagIntegrationSystem";
import { FlagRendererUpdateSystem } from "./systems/FlagRendererUpdateSystem";

export class FlagSimulationPlugin extends BaseSimulationPlugin {
  private controlPanelProvider: any;

  constructor(_physicsEngine?: any, _world?: any) {
    super();
    // Cloth simulation manages its own per-vertex physics; external physics engine not needed.
  }

  getName(): string {
    return "Flag Simulation Plugin";
  }

  protected createSystems(): System[] {
    return [
      new FlagInitializationSystem(this.world, this),
      new FlagForceApplicationSystem(this.world, this),
      new FlagConstraintSolverSystem(this.world, this),
      new FlagIntegrationSystem(this.world, this),
      new FlagRendererUpdateSystem(this.world, this),
    ];
  }

  protected createRenderers(): any[] {
    // Renderer will be created after cloth metadata is initialized
    // FlagInitializationSystem will populate __renderer when it runs
    return [];
  }

  /**
   * Hook called after all services are wired.
   * Initialize cloth metadata and renderer immediately after setup.
   */
  protected onSetupComplete(bag: CoreServiceBag): void {
    this.logger?.info?.("FlagSimulationPlugin: Initializing cloth on plugin setup");

    // Initialize cloth metadata first
    this.createFlagSimulation();

    // Now create and register the renderer with the cloth metadata available
    if (this.renderingContext && this.__internalClothMeta) {
      try {
        const { FlagClothRenderer } = require("./renderers/FlagClothRenderer");
        this.__renderer = new FlagClothRenderer(this.renderingContext, this.world, this);

        // Register with render orchestrator if available
        const renderOrchestrator = (this as any).renderOrchestrator || (bag.studio as any)?.renderOrchestrator;
        if (renderOrchestrator) {
          renderOrchestrator.registerRenderer(this.__renderer);
          this.logger?.info?.("FlagSimulationPlugin: Renderer created and registered");
        } else {
          this.logger?.warn?.("FlagSimulationPlugin: Renderer created but no orchestrator available");
        }
      } catch (err) {
        this.logger?.error?.(`FlagSimulationPlugin: Failed to create renderer: ${err}`);
      }
    }
  }

  /**
   * Provide rendering context to FlagRendererUpdateSystem.
   * Called when system needs to access the renderer.
   */
  public getRenderingContext(): any {
    return this.renderingContext;
  }

  getParameterSchema(): IParameterSchema | null {
    return flagSimulationParameterSchema;
  }

  /**
   * Expose control panel provider with parameter groups and Start Simulation button.
   */
  public getControlPanelProvider(): import("@interfaces/IControlPanelProvider").IControlPanelProvider | undefined {
    if (this.controlPanelProvider) return this.controlPanelProvider;

    this.controlPanelProvider = createFlagControlPanelProvider(
      (groupId: string, parameterId: string, value: unknown) => this.updateParameter(groupId, parameterId, value),
      () => this.createFlagSimulation(),
      (scenarioId: string) => this.applyScenario(scenarioId)
    );

    return this.controlPanelProvider;
  }

  /**
   * Create flag simulation instance.
   * Called on plugin setup and by Start Simulation button in control panel.
   * Can be called multiple times to reinitialize.
   */
  private createFlagSimulation(): void {
    try {
      // Reset initialization flag to allow reinit
      const sys = (this as any).getSystems?.().find((s: any) => s.getName?.() === "FlagInitializationSystem") as any;
      if (sys) {
        (sys as any).initialized = false;
        if (sys.execute) {
          sys.execute([], 0);
        }
      }
      this.logger?.info?.("FlagSimulationPlugin: Flag simulation created");
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to create flag simulation: ${err}`);
    }
  }

  /**
   * Update parameter value from control panel.
   * Updates both parameterValues AND cloth metadata for dynamic changes.
   * Emits runtime-config-changed event for parameter updates.
   */
  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (!(this as any).parameterValues) (this as any).parameterValues = {};

    // Store parameter value for future initializations
    (this as any).parameterValues[parameterId] = value;

    // Update cloth metadata if it exists (dynamic updates without reinitialization)
    const meta = this.__internalClothMeta;
    if (meta) {
      // Map parameter ID to metadata field (they usually match)
      const fieldName = parameterId;
      if (fieldName in meta) {
        (meta as any)[fieldName] = value;
      }
    }

    // Emit runtime-config-changed event for parameter updates
    this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });

    this.logger?.info?.(`FlagSimulationPlugin: Updated ${groupId}.${parameterId} = ${value}`);
  }

  /**
   * Apply a preset scenario by updating all related parameters.
   * Called by "Apply Scenario" button in control panel.
   */
  private applyScenario(scenarioId: string): void {
    try {
      const { createFlagScenarioProvider } = require("./FlagScenarioProvider");
      const provider = createFlagScenarioProvider();
      const params = provider.getScenarioParameters(scenarioId);

      if (!params) {
        this.logger?.warn?.(`FlagSimulationPlugin: Unknown scenario: ${scenarioId}`);
        return;
      }

      // Apply all scenario parameters
      Object.entries(params).forEach(([parameterId, value]) => {
        // Determine group based on parameter name
        let groupId = "physics"; // default
        if (["damping", "mass"].includes(parameterId)) groupId = "material";
        else if (["stiffnessStructural", "stiffnessShear", "stiffnessBend", "iterations"].includes(parameterId)) groupId = "constraints";
        else if (["windSpeed", "windVariation"].includes(parameterId)) groupId = "wind";
        else if (["stripeMode", "normalRecompute"].includes(parameterId)) groupId = "visualization";

        this.updateParameter(groupId, parameterId, value);
      });

      this.logger?.info?.(`FlagSimulationPlugin: Applied scenario: ${scenarioId}`);
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to apply scenario: ${err}`);
    }
  }

  // Debug helpers expected by tests
  public __getVertexColor(x: number, y: number): [number, number, number] {
    return ColorAssignmentService.getColor(x, y);
  }

  public __internalClothMeta: any; // populated by FlagInitializationSystem
  public __renderer: any; // populated by initialization
}

export default FlagSimulationPlugin;
