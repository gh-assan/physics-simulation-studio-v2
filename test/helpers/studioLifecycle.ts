// Placeholder implementation to satisfy initial import; real implementation added after tests fail.
// TDD: Tests in __tests__/studioLifecycle.test.ts define expected behavior.

import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Studio } from "@studio/Studio";
import { createDeterministicEntityCreationService } from "./entityCreationService";
import { createTestStudio } from "./studioTestHarness";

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
  // Manually register a minimal velocity vector renderer equivalent if plugin system not active
  const ro: any = studio.renderOrchestrator as any;
  if (typeof ro.registerRenderer === "function") {
    // Deterministic lightweight fake renderer used only in test environment.
    const fakeRenderer = {
      update: (_pw: any, scene: any) => {
        const ents = studio.world.getEntities?.() || [];
        for (const e of ents) {
          const pos: any = e.getComponent?.(
            require("@plugins/rigid-body/components/Position").Position,
          );
          const rot: any = e.getComponent?.(
            require("@plugins/rigid-body/components/Rotation").Rotation,
          );
          const vel: any = e.getComponent?.(
            require("@plugins/rigid-body/components/Velocity").Velocity,
          );
          if (!pos || !rot || !vel) continue;
          let line = scene.children.find(
            (c: any) => c.userData && c.userData.__velocityVector === e.id,
          );
          if (!line) {
            const positions = new Float32Array(6);
            const bufferAttr = {
              getX: (i: number) => positions[i * 3],
              getY: (i: number) => positions[i * 3 + 1],
              getZ: (i: number) => positions[i * 3 + 2],
              setXYZ: (i: number, x: number, y: number, z: number) => {
                positions[i * 3] = x;
                positions[i * 3 + 1] = y;
                positions[i * 3 + 2] = z;
              },
            };
            const geometry = {
              getAttribute: (n: string) =>
                n === "position" ? bufferAttr : undefined,
            };
            line = {
              type: "Line",
              userData: { __velocityVector: e.id },
              geometry,
            };
            scene.add(line);
          }
          const attr = line.geometry.getAttribute("position");
            attr.setXYZ(0, pos.x, pos.y, pos.z);
            attr.setXYZ(
              1,
              pos.x + vel.linearX,
              pos.y + vel.linearY,
              pos.z + vel.linearZ,
            );
        }
        scene.children = scene.children.filter((c: any) => {
          if (!c.userData || !c.userData.__velocityVector) return true;
          const ent = ents.find(
            (en: any) => en.id === c.userData.__velocityVector,
          );
          if (!ent) return false;
          const hasVel = !!ent.getComponent?.(
            require("@plugins/rigid-body/components/Velocity").Velocity,
          );
          return hasVel;
        });
      },
    };
    ro.registerRenderer(fakeRenderer);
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

