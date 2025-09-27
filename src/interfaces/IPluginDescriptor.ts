import { PhysicsEngine } from "@core/PhysicsEngine";
import { World } from "@core/World";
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
  factory: (deps: {
    physicsEngine: PhysicsEngine;
    world: World;
    studio: IStudio;
  }) => ISimulationPlugin;
}
