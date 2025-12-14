/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY
   Run: npm run gen:plugins
   Deterministic output: alphabetical by id.
*/
import { IPluginDescriptor } from "@interfaces/IPluginDescriptor";
import { FlagSimulationPlugin } from "@plugins/flag-simulation";
import { RigidBodyPlugin } from "@plugins/rigid-body";
import { SolarSystemPlugin } from "@plugins/solar-system";

export const GENERATED_PLUGINS: IPluginDescriptor[] = [
  {
    id: "flag-simulation",
    displayName: "Flag Simulation (Cloth + Pole)",
    exportName: "FlagSimulationPlugin",
    factory: ({ physicsEngine, world }) =>
      new FlagSimulationPlugin(physicsEngine, world) as any,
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
];
