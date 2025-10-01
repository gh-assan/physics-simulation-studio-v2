import { World as ECSWorld } from "../core/World";
import { IApplicationEventBus, IStudioEventMap } from "./IApplicationEventBus";
import { IGraphicsManager } from "./IGraphicsManager";
import { ILogger } from "./ILogger";
import { IPhysicsEngine } from "./IPhysicsEngine";
import { IUIManager } from "./IUIManager";

export interface IStudio {
  readonly eventBus: IApplicationEventBus<IStudioEventMap>;
  readonly graphics: IGraphicsManager;
  readonly physics?: IPhysicsEngine;
  readonly ui: IUIManager;
  readonly logger: ILogger;
  readonly world: ECSWorld; // Add ECS world to the studio context
}
