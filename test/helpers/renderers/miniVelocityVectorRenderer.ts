/**
 * miniVelocityVectorRenderer
 * Test-only lightweight renderer that visualizes velocity vectors for entities
 * possessing Position + Rotation + Velocity components. Mirrors logic previously
 * inlined inside test helpers `withStartedStudio` and `advancePhysicsFrames`.
 *
 * Design goals:
 *  - Deterministic, allocation-light
 *  - No direct compile-time dependency on plugin components (dynamic require)
 *  - Safe to register multiple times (idempotent line objects per entity id)
 */
export interface MiniVelocityRendererComponents {
  Position: any;
  Rotation: any;
  Velocity: any;
}

export interface MiniVelocityRendererOptions {
  components: MiniVelocityRendererComponents;
}

export function createMiniVelocityVectorRenderer(
  opts: MiniVelocityRendererOptions,
) {
  if (!opts || !opts.components) {
    throw new Error(
      "miniVelocityVectorRenderer requires component constructors (Position, Rotation, Velocity) to be injected",
    );
  }
  const { Position, Rotation, Velocity } = opts.components;

  return {
    update(world: any, scene: any) {
      const entities: any[] = world.getEntities?.() || [];
      for (const e of entities) {
        const pos: any = e.getComponent?.(Position);
        const rot: any = e.getComponent?.(Rotation); // kept for future orientation logic
        const vel: any = e.getComponent?.(Velocity);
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
      // Sweep orphan lines
      scene.children = scene.children.filter((c: any) => {
        if (!c.userData || !c.userData.__velocityVector) return true;
        const owner = entities.find(
          (en: any) => en.id === c.userData.__velocityVector,
        );
        if (!owner) return false;
        const hasVel = !!owner.getComponent?.(Velocity);
        return hasVel;
      });
    },
  };
}
