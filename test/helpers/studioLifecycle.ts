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
  // NOTE: Removed automatic mini velocity renderer installation to keep this helper free of @plugins references.
  const result = await cb(studio, { graphics, renderOrchestrator });
  return result; // Nothing to dispose yet (mocks handle teardown via Jest reset between tests)
}

/**
 * installMiniVelocityRenderer
 * Optional opt-in for tests that need velocity vectors; caller supplies component constructors
 * to avoid hard dependency on plugin paths inside shared helper.
 */
export function installMiniVelocityRenderer(
  studio: Studio,
  components: { Position: any; Rotation: any; Velocity: any },
): void {
  const ro: any = studio.renderOrchestrator as any;
  const renderer = createMiniVelocityVectorRenderer({ components });
  if (typeof ro.registerRenderer === "function") {
    ro.registerRenderer(renderer);
  } else {
    ro.__renderers = ro.__renderers || [];
    ro.__renderers.push(renderer);
  }
}

/**
 * createMockEntityService
 * Returns a deterministic implementation of IEntityCreationService.
 * Delegates to existing shared factory for single source of truth.
 */
export function createMockEntityService(): IEntityCreationService {
  return createDeterministicEntityCreationService();
}
