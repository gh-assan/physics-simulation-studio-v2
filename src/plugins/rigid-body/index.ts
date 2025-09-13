import { ISimulationPlugin } from '../../../src/interfaces/ISimulationPlugin';
import { IStudio } from '../../../src/interfaces/IStudio';
import { World as ECSWorld } from '../../../src/core/World';
import { PhysicsEngine } from '../../../src/core/PhysicsEngine';
import { System } from '../../../src/core/System';

import { PhysicsSystem } from './systems/PhysicsSystem';
import { InputSystem } from './systems/InputSystem';
import { rigidBodyParameterSchema } from './parameterSchema';

import { World as RapierWorld } from '@dimforge/rapier3d-compat';

export class RigidBodyPlugin implements ISimulationPlugin {
  private systems: System[] = [];

  constructor(private physicsEngine: PhysicsEngine, private ecsWorld: ECSWorld) {
    this.systems.push(new PhysicsSystem(physicsEngine, ecsWorld));
    this.systems.push(new InputSystem(ecsWorld));
  }

  getName(): string {
    return 'Rigid Body Plugin';
  }

  register(rapierWorld: RapierWorld, context: IStudio): void {
    this.systems.forEach(system => context.world.addSystem(system));
  }

  getSystems(): System[] {
    return this.systems;
  }

  getParameterSchema(): any {
    return rigidBodyParameterSchema;
  }
}
