import { Color } from "@rendering/three";
import { Studio } from "./Studio";

/**
 * setupStudioUI
 * Extracted from Studio.setupUI to reduce Studio file size.
 * Idempotent: calling multiple times re-wires handlers without duplication side-effects.
 */
export function setupStudioUI(studio: Studio) {
  const { ui, eventBus, logger } = studio;

  // Plugin selection
  const registry = (studio as any)._pluginRegistry as any;
  if (registry) {
    const plugins = registry.getPlugins();
    ui.setupPluginSelection(plugins, (pluginName: string) => {
      logger.info(`Studio: Plugin changed to ${pluginName}`);
      eventBus.publish("plugin-changed", { pluginName });
    });
  }

  // Application settings
  const defaultSettings = {
    theme: "dark",
    backgroundColor: "#2c2c2c",
  };
  ui.setupApplicationSettings(defaultSettings, (settings: any) => {
    logger.info("Studio: Application settings changed", settings);
    if (settings.backgroundColor) {
      studio.rendering.scene.background = new Color(settings.backgroundColor);
    }
    eventBus.publish("settings-changed", settings);
  });

  // Simulation controls
  ui.setupSimulationControls({
    getTimeScale: () => studio.getTimeScale(),
    setTimeScale: (s: number) => studio.setTimeScale(s),
    isPaused: () => studio.isPaused(),
    pause: () => studio.pause(),
    resume: () => studio.resume(),
    stepOnce: () => studio.stepOnce(),
    resetScene: () => studio.resetScene(),
  });
}
