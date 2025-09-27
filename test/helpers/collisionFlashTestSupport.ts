import { Studio } from "@studio/Studio";
import { advancePhysicsFrames } from "./physicsHelpers";

/**
 * installCollisionFlashTestSupport
 * Provides deterministic synthetic collision flash behavior for tests without embedding
 * complex inline logic in each spec. Highlights meshes for ttlFrames after last collision event.
 */
export function installCollisionFlashTestSupport(
  studio: Studio,
  { ttlFrames = 1 }: { ttlFrames?: number } = {},
) {
  const gm: any = (studio as any).graphics;
  // Mesh registry fallback only (do not alter existing meshes if already present)
  const meshStore: Record<string, any> = {};
  const originalGetMesh =
    typeof gm.getMesh === "function" ? gm.getMesh.bind(gm) : undefined;
  gm.getMesh = (id: string) => {
    const existing = originalGetMesh ? originalGetMesh(id) : undefined;
    if (existing) return existing;
    if (meshStore[id]) return meshStore[id];
    const created = { userData: {}, id };
    meshStore[id] = created;
    return created;
  };

  // Track last collision frame for flash expiry
  const lastCollisionFrame: Record<string, number> = {};
  let frameCounter = 0;

  // Base flash operation sets flag and records frame
  gm.flashCollision = (a: string, b: string) => {
    const m1 = gm.getMesh(a);
    const m2 = gm.getMesh(b);
    m1.userData.__collisionFlash = true;
    m2.userData.__collisionFlash = true;
    lastCollisionFrame[a] = frameCounter;
    lastCollisionFrame[b] = frameCounter;
  };

  // Subscribe to synthetic collision events
  if ((studio.eventBus as any).subscribe) {
    (studio.eventBus as any).subscribe("collision", (payload: any) => {
      gm.flashCollision(payload.a, payload.b);
    });
  }

  function step(frames: number) {
    for (let i = 0; i < frames; i++) {
      frameCounter++;
      advancePhysicsFrames(studio, 1);
      // Sweep & clear expired flashes
      Object.keys(lastCollisionFrame).forEach((id) => {
        const mesh = gm.getMesh(id);
        if (!mesh || !mesh.userData.__collisionFlash) return;
        const last = lastCollisionFrame[id];
        if (last < frameCounter - ttlFrames) {
          delete mesh.userData.__collisionFlash;
        }
      });
    }
  }

  function simulateCollision(a: string, b: string) {
    studio.eventBus.publish("collision", { a, b });
  }

  function getMesh(id: string) {
    return gm.getMesh(id);
  }

  return { step, simulateCollision, getMesh };
}
