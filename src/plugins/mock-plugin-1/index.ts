import { ISimulationPlugin } from '../../../src/interfaces/ISimulationPlugin';
import { IStudio } from '../../../src/interfaces/IStudio';
import { World } from '@dimforge/rapier3d-compat';
import { System } from '../../../src/core/System';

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
  getParameterSchema(): any {
    return {};
  }
}
