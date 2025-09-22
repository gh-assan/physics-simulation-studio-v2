import { World } from '@dimforge/rapier3d-compat';
import { System } from '../core/System';
import { IStudio } from './IStudio';
import { IParameterSchema } from './IParameterSchema';

export interface ISimulationPlugin {
  getName(): string;
  register(world: World, context: IStudio): void;
  getSystems(): System[];
  /**
   * Returns a parameter schema used for dynamic UI generation or null if
   * the plugin exposes no tweakable parameters.
   */
  getParameterSchema(): IParameterSchema | null;
}
