import { System } from '@core/System';
import { World } from '@dimforge/rapier3d-compat';
import { IParameterSchema } from '@interfaces/IParameterSchema';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IStudio } from '@interfaces/IStudio';

export class MockPlugin1 implements ISimulationPlugin {
  getName(): string {
    return 'Mock Plugin 1';
  }
  register(world: World, context: IStudio): void {
    // Registration logic
  }
  getSystems(): System[] {
    return [];
  }
  getParameterSchema(): IParameterSchema | null {
    return {} as IParameterSchema; // empty schema; demonstrates typed contract
  }
}
