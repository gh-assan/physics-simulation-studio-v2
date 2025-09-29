import { World } from "@core/World";
import { CoreServiceBag } from "./ICoreServiceBag";
import { IPhysicsEngine } from "./IPhysicsEngine";
import { ISimulationPlugin } from "./ISimulationPlugin";
import { IStudio } from "./IStudio";

/**
 * Descriptor used by the static plugin index generation system.
 * Factories receive the required runtime dependencies so plugin constructors
 * can remain deterministic and side-effect free until registration.
 */
export interface IPluginDescriptor {
  /** Stable, unique identifier (folder name by default) */
  id: string;
  /** Human readable display name */
  displayName: string;
  /** Named export expected from the plugin entry module */
  exportName: string;
  /**
   * Factory creates an instance of the plugin.
   * Must perform only construction logic; no world / studio mutation beyond new instance creation.
   */
  factory: (deps: { physicsEngine: IPhysicsEngine; world: World; studio: IStudio }) => ISimulationPlugin;
  /**
   * New optional service-bag based factory (Task 24 incremental migration).
   * If provided, the registry will prefer this over the legacy factory()
   * and supply an engine-agnostic CoreServiceBag.
   */
  factoryWithServices?: (bag: CoreServiceBag) => ISimulationPlugin;
}
