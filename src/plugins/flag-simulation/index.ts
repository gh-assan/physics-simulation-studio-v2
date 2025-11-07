import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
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
      new FlagRendererUpdateSystem(this.world, this, this.__renderer),
    ];
  }

  protected createRenderers(): any[] {
    // TODO: implement FlagClothRenderer registration
    return [];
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
   * Called by Start Simulation button in control panel.
   */
  private createFlagSimulation(): void {
    try {
      // Initialize cloth metadata via FlagInitializationSystem
      const sys = (this as any).getSystems?.().find((s: any) => s.getName?.() === "FlagInitializationSystem") as any;
      if (sys && sys.execute) {
        sys.execute([], 0);
      }
      this.logger?.info?.("FlagSimulationPlugin: Flag simulation created");
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to create flag simulation: ${err}`);
    }
  }

  /**
   * Update parameter value from control panel.
   * Emits runtime-config-changed event for parameter updates.
   */
  private updateParameter(groupId: string, parameterId: string, value: unknown): void {
    if (!(this as any).parameterValues) (this as any).parameterValues = {};

    // Store parameter value
    (this as any).parameterValues[parameterId] = value;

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
