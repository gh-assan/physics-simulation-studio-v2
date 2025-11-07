import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { flagSimulationParameterSchema } from "./parameterSchema";
import { ColorAssignmentService } from "./services/ColorAssignmentService";
import { FlagInitializationSystem } from "./systems/FlagInitializationSystem";

export class FlagSimulationPlugin extends BaseSimulationPlugin {
  constructor(_physicsEngine?: any, _world?: any) {
    super();
    // Cloth simulation manages its own per-vertex physics; external physics engine not needed.
  }

  getName(): string {
    return "Flag Simulation Plugin";
  }

  protected createSystems(): System[] {
    return [new FlagInitializationSystem(this.world, this)];
  }

  protected createRenderers(): any[] {
    // TODO: implement FlagClothRenderer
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
}

export default FlagSimulationPlugin;
