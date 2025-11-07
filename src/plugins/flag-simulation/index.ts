import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { CoreServiceBag } from "@interfaces/ICoreServiceBag";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { createFlagControlPanelProvider } from "./FlagControlPanelProvider";
import { flagSimulationParameterSchema } from "./parameterSchema";
import { ColorAssignmentService } from "./services/ColorAssignmentService";
import { FlagConstraintSolverSystem } from "./systems/FlagConstraintSolverSystem";
import { FlagForceApplicationSystem } from "./systems/FlagForceApplicationSystem";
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
      new FlagForceApplicationSystem(this.world, this),
      new FlagConstraintSolverSystem(this.world, this),
      new FlagIntegrationSystem(this.world, this),
      new FlagRendererUpdateSystem(this.world, this),
    ];
  }

  protected createRenderers(): any[] {
    // Initialize cloth metadata before creating renderer
    try {
      this.initializeClothMetadata();
      this.logger?.info?.("FlagSimulationPlugin: Cloth metadata initialized successfully");
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to initialize cloth metadata: ${err}`);
      return [];
    }

    // Now create the renderer with metadata available
    if (!this.__internalClothMeta) {
      this.logger?.warn?.("FlagSimulationPlugin: No cloth metadata after initialization, cannot create renderer");
      return [];
    }

    try {
      const { FlagClothRenderer } = require("./renderers/FlagClothRenderer");
      this.__renderer = new FlagClothRenderer(this.renderingContext, this.world, this);
      this.logger?.info?.("FlagSimulationPlugin: Renderer created in createRenderers()");
      return [this.__renderer];
    } catch (err) {
      this.logger?.error?.(`FlagSimulationPlugin: Failed to create renderer: ${err}`);
      return [];
    }
  }

  /**
   * Hook called after all services are wired.
   * Systems and renderers are already created at this point.
   */
  protected onSetupComplete(bag: CoreServiceBag): void {
    this.logger?.info?.("FlagSimulationPlugin: Setup complete, cloth already initialized");
  }

  /**
   * Initialize cloth metadata.
   * Called in createRenderers() to ensure metadata is available before rendering.
   */
  private initializeClothMetadata(): void {
    // Extract parameters from plugin.parameterValues or use schema defaults
    const paramValues = (this as any).parameterValues || {};

    // Geometry parameters (from schema with defaults)
    const segmentsX = paramValues.segmentsX ?? 10;
    const segmentsY = paramValues.segmentsY ?? 6;
    const clothWidth = paramValues.width ?? 5;
    const clothHeight = paramValues.height ?? 3;
    const vertexMass = paramValues.mass ?? 0.1;

    // Physics parameters (from schema with defaults)
    const damping = paramValues.damping ?? 0.02;
    const gravityScale = paramValues.gravityScale ?? 1;
    const integrator = paramValues.integrator ?? "semi-implicit";

    // Constraint parameters (from schema with defaults)
    const stiffnessStructural = paramValues.stiffnessStructural ?? 800;
    const stiffnessShear = paramValues.stiffnessShear ?? 600;
    const stiffnessBend = paramValues.stiffnessBend ?? 300;
    const constraintIterations = paramValues.iterations ?? 8;

    // Wind parameters (from schema with defaults)
    const windSpeed = paramValues.windSpeed ?? 5;
    const windVariation = paramValues.windVariation ?? 0.3;

    // Visualization parameters (from schema with defaults)
    const stripeMode = paramValues.stripeMode ?? "horizontal";

    // Compute vertex count
    const vertexCount = (segmentsX + 1) * (segmentsY + 1);

    // Initialize typed arrays
    const positions = new Float32Array(vertexCount * 3);
    const velocities = new Float32Array(vertexCount * 3);
    const masses = new Float32Array(vertexCount);
    const forces = new Float32Array(vertexCount * 3);

    // Generate grid positions
    const cellWidth = clothWidth / segmentsX;
    const cellHeight = clothHeight / segmentsY;
    for (let y = 0; y <= segmentsY; y++) {
      for (let x = 0; x <= segmentsX; x++) {
        const idx = y * (segmentsX + 1) + x;
        positions[idx * 3] = x * cellWidth - clothWidth / 2; // centered in x
        positions[idx * 3 + 1] = -y * cellHeight; // drops downward
        positions[idx * 3 + 2] = 0;
        masses[idx] = vertexMass;
      }
    }

    // Pinned indices: top row
    const pinnedIndices: number[] = [];
    for (let x = 0; x <= segmentsX; x++) {
      pinnedIndices.push(x);
    }

    // Generate constraints
    const { ClothConstraintGraph } = require("./services/ClothConstraintGraph");
    const { structuralConstraints, shearConstraints, bendConstraints } = ClothConstraintGraph.generate(segmentsX, segmentsY, clothWidth, clothHeight);

    // Generate colors based on stripe mode parameter
    const colors = ColorAssignmentService.generateByMode(segmentsX, segmentsY, stripeMode);

    // Populate plugin metadata
    this.__internalClothMeta = {
      segmentsX,
      segmentsY,
      vertexCount,
      positions,
      velocities,
      masses,
      forces,
      pinnedIndices,
      structuralConstraints,
      shearConstraints,
      bendConstraints,
      colors,
      // Parameterized values
      damping,
      gravityScale,
      integrator,
      stiffnessStructural,
      stiffnessShear,
      stiffnessBend,
      constraintIterations,
      stripeMode,
      windSpeed,
      windVariation,
    };

    this.logger?.info?.("FlagSimulationPlugin: Cloth metadata initialized");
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
   * Called by Start Simulation button in control panel.
   * Note: The flag is automatically created when plugin is initialized,
   * so this is primarily for logging/future expansion.
   */
  private createFlagSimulation(): void {
    if (!this.world) {
      this.logger?.warn?.("FlagSimulationPlugin: World not available");
      return;
    }

    try {
      // Flag simulation is already created during plugin initialization
      // Systems run automatically in the frame loop
      this.logger?.info?.("FlagSimulationPlugin: Flag simulation ready");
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

  public __internalClothMeta: any; // populated by initializeClothMetadata()
  public __renderer: any; // populated by createRenderers()
}

export default FlagSimulationPlugin;
