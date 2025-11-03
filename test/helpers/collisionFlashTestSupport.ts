import { Studio } from "@studio/Studio";
import { advancePhysicsFrames } from "./physicsHelpers";

/**
 * installCollisionFlashTestSupport
 * Provides deterministic synthetic collision flash behavior for tests without embedding
 * complex inline logic in each spec. Highlights meshes for ttlFrames after last collision event.
 */
export function installCollisionFlashTestSupport(studio: Studio, { ttlFrames = 1 }: { ttlFrames?: number } = {}) {
  const registry: any = studio.rendering.registry;

  // Mesh registry fallback only (do not alter existing meshes if already present)
  const meshStore: Record<string, any> = {};

  // Replace the mock implementation to return consistent mesh references
  registry.get.mockImplementation((id: string) => {
    // Always return cached mesh if we've seen this ID before
    if (!meshStore[id]) {
      meshStore[id] = { userData: {}, id, position: { set: jest.fn() } };
    }
    return meshStore[id];
  });

  // Track last collision frame for flash expiry
  const lastCollisionFrame: Record<string, number> = {};
  const collisionBurstCount: Record<string, number> = {};
  let frameCounter = 0;

  // Base flash operation sets flag and records frame
  const flashCollisionFn = (a: string, b: string) => {
    const m1 = registry.get(a);
    const m2 = registry.get(b);
    m1.userData = m1.userData || {};
    m2.userData = m2.userData || {};
    m1.userData.__collisionFlash = true;
    m2.userData.__collisionFlash = true;
    // Track frame & burst count (multiple collisions same frame extend lifetime)
    if (lastCollisionFrame[a] === frameCounter) {
      collisionBurstCount[a] = (collisionBurstCount[a] || 1) + 1;
    } else {
      collisionBurstCount[a] = 1;
    }
    if (lastCollisionFrame[b] === frameCounter) {
      collisionBurstCount[b] = (collisionBurstCount[b] || 1) + 1;
    } else {
      collisionBurstCount[b] = 1;
    }
    lastCollisionFrame[a] = frameCounter;
    lastCollisionFrame[b] = frameCounter;
  };

  // Subscribe to synthetic collision events
  // We won't rely on async event dispatch for deterministic tests; simulateCollision calls flashCollision directly.

  function step(frames: number) {
    for (let i = 0; i < frames; i++) {
      frameCounter++;
      advancePhysicsFrames(studio, 1);
      // Sweep & clear expired flashes
      Object.keys(lastCollisionFrame).forEach((id) => {
        const mesh = registry.get(id);
        if (!mesh || !mesh.userData.__collisionFlash) return;
        const last = lastCollisionFrame[id];
        const burst = collisionBurstCount[id] || 1;
        const elapsed = frameCounter - last;
        const required = burst > 1 ? ttlFrames + 1 : ttlFrames; // extend by one frame for burst collisions
        if (elapsed >= required) {
          delete mesh.userData.__collisionFlash;
          delete collisionBurstCount[id];
        }
      });
    }
  }

  function simulateCollision(a: string, b: string) {
    flashCollisionFn(a, b);
  }

  function getMesh(id: string) {
    return registry.get(id);
  }

  return { step, simulateCollision, getMesh };
}
