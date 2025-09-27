/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY
   Run: npm run gen:plugins
   Deterministic output: alphabetical by id.
*/

import { IPluginDescriptor } from "@interfaces/IPluginDescriptor";
import { RigidBodyPlugin } from "@plugins/rigid-body";

export const GENERATED_PLUGINS: IPluginDescriptor[] = [
  {
    id: "rigid-body",
    displayName: "Rigid Body Physics",
    exportName: "RigidBodyPlugin",
    factory: ({ physicsEngine, world }) =>
      new RigidBodyPlugin(physicsEngine, world) as any,
  },
];
