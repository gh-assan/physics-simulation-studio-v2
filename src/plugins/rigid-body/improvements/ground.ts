import { Entity } from "@core/Entity";
import { World } from "@core/World";
import RAPIER from "@dimforge/rapier3d-compat";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { PhysicsBody, Position, Rotation, Shape } from "../components";

/**
 * ensureGroundPlane
 * Creates a single static-like ground entity if one does not already exist.
 * Criteria: Position.y ~ 0 AND (mass === Infinity OR isStatic flag) counts as existing.
 */
export function ensureGroundPlane(world: World, physicsEngine?: IPhysicsEngine): void {
  let existing = world.getEntities().find((e) => {
    const pos = e.getComponent(Position as any) as Position | undefined;
    const body = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
    return pos && Math.abs(pos.y) < 0.0001 && body && (body.mass === Infinity || (body as any).isStatic);
  });

  if (!existing) {
    const ground = new Entity();
    (ground as any).__rbGround = true; // Tag for renderer exclusion logic
    // Position at y=0; collider (half-height 0.1) will be centered slightly below so top surface ~ y=0
    ground.addComponent(new Position(0, 0, 0));
    ground.addComponent(new Rotation(0, 0, 0, 1));
    ground.addComponent(new Shape("cube", { size: { x: 200, y: 0.2, z: 200 } }));
    const pb = new PhysicsBody(Infinity, 0.8, 0.1);
    (pb as any).isStatic = true;
    ground.addComponent(pb);
    world.addEntity(ground);
    existing = ground;
  }

  // Attach Rapier fixed body + collider if physics is initialized and none present yet
  try {
    if (physicsEngine?.isInitialized()) {
      const bodyComp = existing!.getComponent(PhysicsBody as any) as any;
      if (!bodyComp.rapierBody) {
        const rapierWorld = physicsEngine.getWorldHandle() as any; // Cast needed for plugin-specific world access
        const shape = existing!.getComponent(Shape as any) as any;
        const size = shape?.size || { x: 200, y: 0.2, z: 200 };
        const halfX = (size.x || 200) / 2;
        const halfY = (size.y || 0.2) / 2;
        const halfZ = (size.z || 200) / 2;
        const rbDesc = RAPIER.RigidBodyDesc.fixed();
        // Align ground so its top surface is very close to y=0 (slightly below to avoid z-fighting),
        // previous gap (0.25) caused blocks to visually pass "through" perceived ground plane.
        const epsilon = 0.005; // small visual offset
        rbDesc.setTranslation(0, -halfY - epsilon, 0);
        const rb = rapierWorld.createRigidBody(rbDesc);
        const colDesc = RAPIER.ColliderDesc.cuboid(halfX, halfY, halfZ).setFriction(0.9).setRestitution(0.05);
        rapierWorld.createCollider(colDesc, rb);
        bodyComp.rapierBody = rb;
      }
    }
  } catch {
    /* non-fatal ground rapier creation */
  }
}

/**
 * maintainGround
 * Lightweight wrapper used each frame (PhysicsSystem) or during plugin registration
 * to ensure the ground plane still exists after potential destructive operations
 * (like world clears) without duplicating the try/catch & initialization guard logic
 * across multiple call sites (reduces jscpd duplication noise).
 */
export function maintainGround(world: World, physicsEngine?: IPhysicsEngine): void {
  try {
    // Always ensure the ECS ground entity exists (test expects creation regardless of initialization state)
    ensureGroundPlane(world, physicsEngine);
  } catch {
    /* non-fatal maintain ground failure */
  }
}
