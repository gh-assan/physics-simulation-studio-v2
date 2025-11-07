import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { flagSimulationParameterSchema } from "./parameterSchema";
import { ColorAssignmentService } from "./services/ColorAssignmentService";
import { FlagConstraintSolverSystem } from "./systems/FlagConstraintSolverSystem";
import { FlagForceApplicationSystem } from "./systems/FlagForceApplicationSystem";
import { FlagInitializationSystem } from "./systems/FlagInitializationSystem";
import { FlagIntegrationSystem } from "./systems/FlagIntegrationSystem";
import { FlagRendererUpdateSystem } from "./systems/FlagRendererUpdateSystem";

export class FlagSimulationPlugin extends BaseSimulationPlugin {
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

  // Debug helpers expected by tests
  public __getVertexColor(x: number, y: number): [number, number, number] {
    return ColorAssignmentService.getColor(x, y);
  }

  public __internalClothMeta: any; // populated by FlagInitializationSystem
  public __renderer: any; // populated by initialization
}

export default FlagSimulationPlugin;
