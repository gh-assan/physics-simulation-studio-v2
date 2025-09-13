import { IApplicationEventBus } from './IApplicationEventBus';
import { IGraphicsManager } from './IGraphicsManager';
import { IPhysicsEngine } from './IPhysicsEngine';
import { IUIManager } from './IUIManager';
import { ILogger } from './ILogger';

export interface IStudio {
  readonly eventBus: IApplicationEventBus;
  readonly graphics: IGraphicsManager;
  readonly physics: IPhysicsEngine;
  readonly ui: IUIManager;
  readonly logger: ILogger;
}
