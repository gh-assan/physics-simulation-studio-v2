import { EVT_RUNTIME_COLLISION, EVT_RUNTIME_RESUMED, EVT_RUNTIME_START } from "@core/runtimeEvents";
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

  const flashCollision = (payload: any) => {
    const ids: string[] = [];
    if (payload?.a) ids.push(payload.a);
    if (payload?.b) ids.push(payload.b);
    graphics.flashCollision(ids);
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
}
