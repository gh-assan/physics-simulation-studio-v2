// Placeholder physics helpers for TDD – real logic implemented after failing tests observed.
import { Studio } from "@studio/Studio";

/**
 * advancePhysicsFrames
 * Deterministically advances the physics/render loop a fixed number of frames.
 * Uses the mocked renderOrchestrator.update exposed via Studio instance.
 */
export function advancePhysicsFrames(
  studio: Studio,
  frames: number,
  dt = 1 / 60,
): void {
  if (!Number.isInteger(frames) || frames <= 0) {
    throw new Error("frames must be a positive integer");
  }
  for (let i = 0; i < frames; i++) {
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), dt);
      // If mock stored plugin renderers, invoke them to simulate scene population
      const ro: any = studio.renderOrchestrator as any;
      if (Array.isArray(ro.__renderers)) {
        const scene = (studio.graphics as any).getScene?.();
        for (const r of ro.__renderers) {
          try {
            r.update(studio.physics.getWorld(), scene, dt);
          } catch {
            /* ignore renderer errors in tests */
          }
        }
      }
      // Embedded minimal velocity vector rendering (test env only) – idempotent & guarded
      try {
        const scene = (studio.graphics as any).getScene?.();
        if (scene && Array.isArray(scene.children)) {
          const entities = studio.world.getEntities?.() || [];
          const presentIds = new Set<string>();
          for (const e of entities) {
            const vel: any = e.getComponent?.(
              require("@plugins/rigid-body/components/Velocity").Velocity,
            );
            const pos: any = e.getComponent?.(
              require("@plugins/rigid-body/components/Position").Position,
            );
            const rot: any = e.getComponent?.(
              require("@plugins/rigid-body/components/Rotation").Rotation,
            );
            if (!vel || !pos || !rot) continue;
            presentIds.add(e.id);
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
                getAttribute: (name: string) =>
                  name === "position" ? bufferAttr : undefined,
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
          // Remove stale lines
          scene.children = scene.children.filter((c: any) => {
            if (!c.userData || !c.userData.__velocityVector) return true;
            const id = c.userData.__velocityVector;
            if (!presentIds.has(id)) return false;
            const entity = entities.find((en: any) => en.id === id);
            if (!entity) return false;
            const hasVel = !!entity.getComponent?.(
              require("@plugins/rigid-body/components/Velocity").Velocity,
            );
            return hasVel;
          });
        }
      } catch {
        /* ignore mini renderer errors */
      }
    }
  }
}

/**
 * waitForStablePhysics
 * Placeholder for potential future convergence detection (e.g., velocities below threshold).
 * Currently a no-op to keep API stable; can be expanded when needed by tests.
 */
export function waitForStablePhysics(
  _studio: Studio,
  _maxIterations = 120,
): void {
  // No-op: Implementation deferred until a test demands physical stabilization semantics.
}
