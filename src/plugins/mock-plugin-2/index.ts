import { System } from '@core/System';
import { World } from '@dimforge/rapier3d-compat';
import { IParameterSchema } from '@interfaces/IParameterSchema';
import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IStudio } from '@interfaces/IStudio';

export class MockPlugin2 implements ISimulationPlugin {
  getName(): string {
    return 'Mock Plugin 2';
  }
  register(world: World, context: IStudio): void {
    // Registration logic
  }
  getSystems(): System[] {
    return [];
  }
  getParameterSchema(): IParameterSchema | null {
    return {} as IParameterSchema;
  }
}
