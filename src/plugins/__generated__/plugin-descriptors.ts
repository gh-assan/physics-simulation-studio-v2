/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY
   Run: npm run gen:plugins
   Deterministic output: alphabetical by id.
*/
import { IPluginDescriptor } from "@interfaces/IPluginDescriptor";
import { GameOfLifePlugin } from "@plugins/game-of-life";
import { RigidBodyPlugin } from "@plugins/rigid-body";
import { SolarSystemPlugin } from "@plugins/solar-system";
import { WavesPlugin } from "@plugins/waves";

export const GENERATED_PLUGINS: IPluginDescriptor[] = [
  {
    id: "game-of-life",
    displayName: "Game of Life",
    exportName: "GameOfLifePlugin",
    factory: ({ physicsEngine, world }) =>
      new GameOfLifePlugin(physicsEngine, world) as any,
  },
  {
    id: "rigid-body",
    displayName: "Rigid Body Physics",
    exportName: "RigidBodyPlugin",
    factory: ({ physicsEngine, world }) =>
      new RigidBodyPlugin(physicsEngine, world) as any,
  },
  {
    id: "solar-system",
    displayName: "Solar System Simulation",
    exportName: "SolarSystemPlugin",
    factory: ({ physicsEngine, world }) =>
      new SolarSystemPlugin(physicsEngine, world) as any,
  },
  {
    id: "waves",
    displayName: "Wave Equation (2D Surface)",
    exportName: "WavesPlugin",
    factory: ({ physicsEngine, world }) =>
      new WavesPlugin(physicsEngine, world) as any,
  },
];
