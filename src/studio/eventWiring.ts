import { EVT_RUNTIME_COLLISION, EVT_RUNTIME_RESUMED, EVT_RUNTIME_START } from "@core/runtimeEvents";
import { Studio } from "./Studio";

/**
 * setupStudioEventBridges
 * Extracted wiring for collision flash, simulation-start semantics, and DOM bridge.
 * Keeps Studio.start() leaner; no return value (idempotent by design via bus semantics).
 */
export function setupStudioEventBridges(studio: Studio) {
  const bus = studio.eventBus;
  const rendering = studio.rendering;
  const logger = studio.logger;
  const world = (studio as any).world;

  const flashCollision = (payload: any) => {
    const ids: string[] = [];
    if (payload?.a) ids.push(payload.a);
    if (payload?.b) ids.push(payload.b);
    rendering.effects.flashCollision(ids);
  };

  const publishResumed = () => {
    bus.publish(EVT_RUNTIME_RESUMED, {});
  };

  // Collision → flash (runtime event only)
  bus.subscribe(EVT_RUNTIME_COLLISION, flashCollision);
  logger.info("Studio: Collision flash bridge active.");

  // Simulation start trigger
  const startHandler = () => {
    if (studio.isPaused()) {
      studio.resume();
    } else {
      publishResumed();
    }
  };
  bus.subscribe(EVT_RUNTIME_START, startHandler);

  // DOM custom event bridge (optional)
  if (typeof window !== "undefined") {
    window.addEventListener("studio-start-simulation", () => {
      logger.info("Studio: Received studio-start-simulation DOM event");
      if (studio.isPaused()) {
        studio.resume();
      } else {
        publishResumed();
      }
      bus.publish(EVT_RUNTIME_START, {});
    });
  }

  // Plugin activation bridge: listen for UI plugin-changed events and call setActive on plugins that support it.
  // Enhanced to handle scene building, visualization activation, and control panel updates.
  // Decoupled from PluginRegistry internals; relies on accessible registry via private field.
  try {
    let currentActive: any | null = null;
    bus.subscribe("plugin-changed" as any, ({ pluginName }: any) => {
      try {
        const registry = (studio as any)._pluginRegistry;
        if (!registry || typeof registry.getPlugins !== "function") return;
        const plugins = registry.getPlugins();
        const target = plugins.find((p: any) => p.getName?.() === pluginName);
        if (!target) {
          logger.warn?.(`PluginActivationBridge: plugin '${pluginName}' not found`);
          return;
        }
        if (currentActive === target) {
          // Idempotent selection
          return;
        }

        // Deactivate previous plugin
        if (currentActive?.setActive) {
          try {
            currentActive.setActive(false);
            logger.info?.(`PluginActivationBridge: deactivated '${currentActive.getName?.() || "unknown"}'`);
          } catch (e) {
            logger.warn?.("PluginActivationBridge: failed to deactivate previous plugin", e);
          }
        }

        // Activate new plugin
        try {
          world?.setOwnershipContext?.(pluginName);
        } catch (e) {
          logger.warn?.("PluginActivationBridge: failed to set world ownership context", e);
        }

        if (target?.setActive) {
          try {
            target.setActive(true);
            logger.info?.(`PluginActivationBridge: activated '${pluginName}'`);
          } catch (e) {
            logger.warn?.("PluginActivationBridge: failed to activate target plugin", e);
          }
        }

        // Update UI panels for active plugin
        try {
          studio.ui.updateActivePluginPanels(target);
          logger.info?.(`PluginActivationBridge: updated control panels for '${pluginName}'`);
        } catch (e) {
          logger.warn?.("PluginActivationBridge: failed to update control panels", e);
        }

        // Update scene builder registry for new active plugin
        try {
          const sceneBuilder = target?.getSceneBuilder?.();
          if (sceneBuilder && registry.setActiveSceneBuilder) {
            registry.setActiveSceneBuilder(sceneBuilder);
            logger.info?.(`PluginActivationBridge: updated active scene builder for '${pluginName}'`);
          }
        } catch (e) {
          logger.warn?.("PluginActivationBridge: failed to update scene builder", e);
        }

        // Publish plugin activation event for other systems to respond
        try {
          bus.publish("plugin-activated", {
            previousPlugin: currentActive?.getName?.(),
            activePlugin: pluginName,
            sceneBuilderAvailable: !!target?.getSceneBuilder?.(),
          });
        } catch (e) {
          logger.warn?.("PluginActivationBridge: failed to publish activation event", e);
        }

        currentActive = target;
      } catch (e) {
        logger.warn?.("PluginActivationBridge: error handling plugin-changed", e);
      }
    });
  } catch {
    /* non-fatal */
  }
}
