import { CompositeEntityCreationService } from "@core/CompositeEntityCreationService";
import { PluginRegistry } from "@core/PluginRegistry";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { GENERATED_PLUGINS } from "@plugins/__generated__/plugin-descriptors";
import { Studio } from "./Studio";

/**
 * bootstrapCore
 * Handles physics initialization, plugin registry creation, static plugin registration,
 * entity creation service wiring, and control panel provider detection.
 * Idempotent: safe to call a second time (will short-circuit if already initialized).
 */
export async function bootstrapCore(studio: Studio) {
  if ((studio as any)._pluginRegistry) {
    // Already bootstrapped
    return;
  }

  const logger = studio.logger;

  // Lazy physics adapter load if placeholder was used
  if ((studio as any)._physicsLazy) {
    try {
      const mod = await import("@plugins/rigid-body/PhysicsEngineAdapter");
      if (mod?.PhysicsEngineAdapter) {
        logger.info("Studio: Lazy loading PhysicsEngineAdapter (bootstrap)");
        const adapter: IPhysicsEngine = new mod.PhysicsEngineAdapter(logger);
        (studio as any).physics = adapter;
        (studio as any)._physicsLazy = false;
      }
    } catch (e) {
      logger.warn?.("Studio: Lazy load PhysicsEngineAdapter failed (bootstrap)", e);
    }
  }

  try {
    await studio.physics.init();
    logger.info("Studio: Physics engine initialized (bootstrap).");
    (studio as any)._pluginRegistry = new PluginRegistry(studio, studio.physics.getWorldHandle());
    logger.info("Studio: Plugin registry initialized (bootstrap).");
  } catch (error) {
    logger.error("Studio: Failed to initialize physics/plugin registry (bootstrap)", error);
  }

  // Static plugin registration
  try {
    const reg: any = (studio as any)._pluginRegistry;
    if (reg?.registerGenerated) {
      reg.registerGenerated(GENERATED_PLUGINS);
      logger.info(`Studio: Registered ${GENERATED_PLUGINS.length} static plugins (bootstrap).`);
    }
  } catch (e) {
    logger.error("Studio: Static plugin registration failed (bootstrap)", e);
  }

  // Entity creation service wiring
  try {
    const services = (studio as any)._pluginRegistry?.getEntityCreationServices?.();
    if (services && services.length > 0) {
      const composite = new CompositeEntityCreationService(services);
      (studio as any).entityCreation = composite;
      studio.ui.setEntityCreationService(composite);
      logger.info(`Studio: Bound composite entity creation service (${services.length}) (bootstrap).`);
    }
  } catch {
    /* ignore */
  }

  // Control panel provider aggregation (Phase C)
  try {
    const plugins = (studio as any)._pluginRegistry?.getPlugins?.() || [];
    const providers: any[] = [];
    for (const p of plugins) {
      const getter: unknown = (p as any)["getControlPanelProvider"];
      if (typeof getter === "function") {
        try {
          const provider = (getter as () => unknown).call(p);
          if (provider && typeof (provider as any).getParameterGroups === "function") {
            providers.push(provider);
            logger.info(`Studio: Discovered control panel provider from plugin '${p.getName?.()}' (bootstrap)`);
          }
        } catch (e) {
          logger.warn?.("Studio: Control panel provider retrieval failed", e);
        }
      }
    }
    if (providers.length) {
      studio.ui.setupControlPanelsAggregated(providers as any);
      logger.info(`Studio: Aggregated ${providers.length} control panel provider(s) (bootstrap)`);
      // mark external physics settings if any provider included group
      if (providers.some((p) => (p as any).getParameterGroups?.()?.some((g: any) => g.id === "physicsSettings"))) {
        (studio as any).__externalPhysicsSettings = true;
      }
    }
  } catch (e) {
    logger.warn?.("Studio: Control panel provider aggregation failed (bootstrap)", e);
  }
}
