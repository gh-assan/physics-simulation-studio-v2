import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { PhysicsEngineAdapter } from "@plugins/rigid-body/PhysicsEngineAdapter";
import { RigidBodyCreationService } from "@plugins/rigid-body/RigidBodyCreationService";

/**
 * spawnTestSphere
 * Creates a physics-enabled sphere entity at y=3 and returns components plus engine/world for manual stepping.
 */
export async function spawnTestSphere() {
  const engine = new PhysicsEngineAdapter();
  await engine.init();
  const ecsWorld = new World();
  const creation = new RigidBodyCreationService(engine);
  const entity = creation.createPhysicsObject({
    shape: "sphere",
    radius: 0.5,
    mass: 1,
    friction: 0.5,
    restitution: 0.1,
    position: { x: 0, y: 3, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    world: ecsWorld,
  });
  const pos = entity.getComponent(Position)!;
  const body = entity.getComponent(PhysicsBody)! as any;
  return { engine, ecsWorld, entity, pos, body };
}

/**
 * stepEngineAndSync updates the Position component from the Rapier body translation for N steps.
 */
export function stepEngineAndSync(engine: PhysicsEngineAdapter, body: any, pos: Position, steps: number) {
  for (let i = 0; i < steps; i++) {
    engine.step();
    const rb = body.rapierBody;
    if (rb) {
      const t = rb.translation();
      pos.x = t.x;
      pos.y = t.y;
      pos.z = t.z;
    }
  }
}
