import { World } from '@dimforge/rapier3d-compat';
import { System } from '../core/System';
import { IStudio } from './IStudio';

export interface ISimulationPlugin {
  getName(): string;
  register(world: World, context: IStudio): void;
  getSystems(): System[];
  getParameterSchema(): any; // Replace 'any' with a proper schema definition later
}
