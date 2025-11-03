import { World as ECSWorld } from "../core/World";
import type { RenderingContext } from "../rendering/RenderingContext";
import { IApplicationEventBus, IStudioEventMap } from "./IApplicationEventBus";
import { ILogger } from "./ILogger";
import { IPhysicsEngine } from "./IPhysicsEngine";
import { IUIManager } from "./IUIManager";

export interface IStudio {
  readonly eventBus: IApplicationEventBus<IStudioEventMap>;
  readonly rendering: RenderingContext;
  readonly physics?: IPhysicsEngine;
  readonly ui: IUIManager;
  readonly logger: ILogger;
  readonly world: ECSWorld; // Add ECS world to the studio context
}
