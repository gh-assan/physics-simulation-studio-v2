import { ISimulationPlugin } from '@interfaces/ISimulationPlugin';
import { IStudio } from '@interfaces/IStudio';
import { World as ECSWorld } from '@core/World';
import { PhysicsEngine } from '@core/PhysicsEngine';
import { System } from '@core/System';

import { PhysicsSystem } from './systems/PhysicsSystem';
import { InputSystem } from './systems/InputSystem';
import { rigidBodyParameterSchema } from './parameterSchema';

import { World as RapierWorld } from '@dimforge/rapier3d-compat';
import { RigidBodyCreationService } from './RigidBodyCreationService';
import { IEntityCreationService } from '@interfaces/IEntityCreationService';
import { IParameterSchema } from '@interfaces/IParameterSchema';

export class RigidBodyPlugin implements ISimulationPlugin {
  private systems: System[] = [];
  private creationService: IEntityCreationService;

  constructor(private physicsEngine: PhysicsEngine, private ecsWorld: ECSWorld) {
    this.systems.push(new PhysicsSystem(physicsEngine, ecsWorld));
    this.systems.push(new InputSystem(ecsWorld));
    this.creationService = new RigidBodyCreationService();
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

  getParameterSchema(): IParameterSchema | null {
    return rigidBodyParameterSchema as IParameterSchema;
  }

  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }
}
