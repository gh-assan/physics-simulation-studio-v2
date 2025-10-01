import { Studio } from "./Studio";

/**
 * setupStudioEventBridges
 * Extracted wiring for collision flash, simulation-start semantics, and DOM bridge.
 * Keeps Studio.start() leaner; no return value (idempotent by design via bus semantics).
 */
export function setupStudioEventBridges(studio: Studio) {
  const bus = studio.eventBus;
  const graphics = studio.graphics;
  const logger = studio.logger;

  // Collision → flash
  bus.subscribe("collision", (payload) => {
    const ids: string[] = [];
    if (payload.a) ids.push(payload.a);
    if (payload.b) ids.push(payload.b);
    graphics.flashCollision(ids);
  });
  logger.info("Studio: Collision flash bridge active.");

  // Simulation start trigger
  bus.subscribe("simulation-start", () => {
    if (studio.isPaused()) {
      studio.resume();
    } else {
      bus.publish("application-resumed", {});
    }
  });

  // DOM custom event bridge (optional)
  if (typeof window !== "undefined") {
    window.addEventListener("studio-start-simulation", () => {
      logger.info("Studio: Received studio-start-simulation DOM event");
      if (studio.isPaused()) {
        studio.resume();
      } else {
        bus.publish("application-resumed", {});
      }
      bus.publish("simulation-start", {});
    });
  }
}
