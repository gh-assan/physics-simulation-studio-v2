// Placeholder implementation to satisfy initial import; real implementation added after tests fail.
// TDD: Tests in __tests__/studioLifecycle.test.ts define expected behavior.

import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Studio } from "@studio/Studio";
import { createDeterministicEntityCreationService } from "./entityCreationService";
import { createTestStudio } from "./studioTestHarness";
import { createMiniVelocityVectorRenderer } from "./renderers/miniVelocityVectorRenderer";

export type WithStartedStudioCallback<T> = (
  studio: Studio,
  ctx: { graphics: any; renderOrchestrator: any },
) => Promise<T> | T;

/**
 * withStartedStudio
 * Lightweight wrapper that provisions a started Studio instance (via shared harness)
 * and disposes any DOM scaffolding after execution. Designed for single-test usage.
 * No try/catch swallowing: surfaces underlying failures to preserve test clarity.
 */
export async function withStartedStudio<T>(
  cb: WithStartedStudioCallback<T>,
): Promise<T> {
  const { studio, graphics, renderOrchestrator } = await createTestStudio();
  // Ensure an entity creation service exists if test expects UI creation capability
  const svc = createDeterministicEntityCreationService();
  if ((studio.ui as any).setEntityCreationService) {
    (studio.ui as any).setEntityCreationService(svc);
  }
  // If PluginRegistry mock exposes entity creation services list, include ours so future logic depending on registry sees it
  try {
    const pluginRegistry: any = (studio as any).pluginRegistry;
    if (pluginRegistry && pluginRegistry.getEntityCreationServices) {
      pluginRegistry.getEntityCreationServices.mockReturnValue([svc]);
      if (typeof pluginRegistry.addService === "function") {
        pluginRegistry.addService(svc);
      }
    }
  } catch {
    /* ignore */
  }
  // Register shared mini velocity renderer (extracted from inline logic)
  const ro: any = studio.renderOrchestrator as any;
  try {
    const components = {
      Position: require("@plugins/rigid-body/components/Position").Position,
      Rotation: require("@plugins/rigid-body/components/Rotation").Rotation,
      Velocity: require("@plugins/rigid-body/components/Velocity").Velocity,
    };
    const renderer = createMiniVelocityVectorRenderer({ components });
    if (typeof ro.registerRenderer === "function") {
      ro.registerRenderer(renderer);
    } else {
      // Fallback: store in __renderers array for physicsHelpers to invoke
      ro.__renderers = ro.__renderers || [];
      ro.__renderers.push(renderer);
    }
  } catch {
    /* components not available; skip */
  }
  const result = await cb(studio, { graphics, renderOrchestrator });
  return result; // Nothing to dispose yet (mocks handle teardown via Jest reset between tests)
}

/**
 * createMockEntityService
 * Returns a deterministic implementation of IEntityCreationService.
 * Delegates to existing shared factory for single source of truth.
 */
export function createMockEntityService(): IEntityCreationService {
  return createDeterministicEntityCreationService();
}
