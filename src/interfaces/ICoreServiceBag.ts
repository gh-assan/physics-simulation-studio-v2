/**
 * CoreServiceBag (Task 24 incremental introduction)
 * -----------------------------------------------
 * Provides a stable, engine-agnostic bundle of core platform services
 * that plugins may depend upon. This intentionally excludes any
 * physics / simulation engine specific types so that alternative
 * simulation plugins (cellular automata, fluid, etc.) can integrate
 * without changing core code.
 *
 * NOTE: Introduced in a backward-compatible way. Existing plugin
 * descriptor `factory(deps)` signature remains valid. A NEW optional
 * `factoryWithServices(bag)` (to be added to `IPluginDescriptor`)
 * will be preferred once implemented. During transition the registry
 * can supply both shapes.
 */

import { World } from "@core/World";
import { IControlPanelProvider } from "./IControlPanelProvider";
import { IPhysicsEngine } from "./IPhysicsEngine"; // opaque optional capability
import { IRenderingHost } from "./IRenderingHost";
import { IRuntimeLoop } from "./IRuntimeLoop";
import { IRuntimeScheduler } from "./IRuntimeScheduler";

export interface ICoreServiceBag {
  /** Structured logging */
  logger: { info?: (...args: any[]) => void; warn?: (...args: any[]) => void; error?: (...args: any[]) => void };
  /** Application event bus (currently implicit on studio; can be refined later) */
  eventBus?: any; // TODO: replace with typed event bus interface when available
  /** ECS world container */
  world: World;
  /** Rendering host (extracted subset of GraphicsManager – may be a pass-through initially) */
  renderingHost?: IRenderingHost;
  /** Optional physics engine capability (present only if a physics plugin is loaded) */
  physicsEngine?: IPhysicsEngine;
  /** Registered runtime loops (plugins may push new loops) */
  runtimeLoops?: IRuntimeLoop[];
  /** Runtime scheduler (Task25) allowing plugins to register loop contributions */
  scheduler?: IRuntimeScheduler;
  /** Control panel providers (aggregated from plugins) */
  controlPanelProviders?: IControlPanelProvider[];
  /** Reference back to Studio for legacy integration needs (to be minimized) */
  studio: any; // typed as any to avoid circular import; plugins should avoid deep coupling
}

export type CoreServiceBag = ICoreServiceBag;
