import { IApplicationEventBus, IStudioEventMap } from './IApplicationEventBus';
import { IGraphicsManager } from './IGraphicsManager';
import { IPhysicsEngine } from './IPhysicsEngine';
import { IUIManager } from './IUIManager';
import { ILogger } from './ILogger';
import { World as ECSWorld } from '../core/World';

export interface IStudio {
  readonly eventBus: IApplicationEventBus<IStudioEventMap>;
  readonly graphics: IGraphicsManager;
  readonly physics: IPhysicsEngine;
  readonly ui: IUIManager;
  readonly logger: ILogger;
  readonly world: ECSWorld; // Add ECS world to the studio context
}
