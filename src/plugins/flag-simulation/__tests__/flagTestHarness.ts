import { PluginTestHarness } from "@core/plugin-helpers/testing";
import { FlagSimulationPlugin } from "../index";

export type FlagPluginTestContext = {
  harness: PluginTestHarness;
  plugin: any;
  meta: any;
  renderer: any;
};

export async function setupFlagPlugin(tickMs = 16): Promise<FlagPluginTestContext> {
  const harness = PluginTestHarness.for(FlagSimulationPlugin);
  await harness.tick(tickMs);

  const plugin: any = harness.plugin;
  const meta = plugin.__internalClothMeta;
  const renderer = plugin.__renderer;

  return { harness, plugin, meta, renderer };
}
