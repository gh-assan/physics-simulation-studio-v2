import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IStudio } from '@interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import { System } from '@core/System';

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
  getParameterSchema(): any {
    return {};
  }
}
