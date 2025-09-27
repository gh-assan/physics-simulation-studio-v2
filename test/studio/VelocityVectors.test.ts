import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Velocity } from "@plugins/rigid-body/components/Velocity";
import { Studio } from "@studio/Studio";

/**
 * Spec: Velocity Vector Visualization
 * - For each entity having Position, Rotation, Velocity components, a THREE.Line (or equivalent object) is created.
 * - Line direction matches velocity vector direction.
 * - Line length scales with velocity magnitude (simple proportional mapping: length = magnitude, clamped min 0, maybe cap not needed for test).
 * - Updating velocity updates line direction/length on subsequent render updates.
 * - Removing velocity component (or entity) removes the line.
 */

describe("Velocity Vector Visualization", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    const svc: IEntityCreationService = {
      getName: () => "TestCreationService",
      supports: () => true,
      createPhysicsObject: (params: any) => {
        const entity = new Entity();
        entity.addComponent(
          new Position(params.position.x, params.position.y, params.position.z),
        );
        entity.addComponent(
          new Rotation(
            params.rotation.x,
            params.rotation.y,
            params.rotation.z,
            params.rotation.w,
          ),
        );
        entity.addComponent(
          new PhysicsBody(params.mass, params.friction, params.restitution),
        );
        params.world.addEntity(entity);
        return entity;
      },
    };
    (studio.ui as any).setEntityCreationService(svc);
  });

  it("creates and updates velocity vector lines for moving entities", () => {
    // Create an entity manually with required components
    const entity =
      studio.world.getEntities()[0] ||
      (() => {
        // fallback: spawn via object creation API
        return studio.ui.createPhysicsObject({
          shape: "cube",
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          friction: 0.5,
          restitution: 0.1,
          position: { x: 0, y: 0.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world: studio.world,
        });
      })();

    // Ensure entity has required components (Position, Rotation pre-exist if created via UI)
    const pos = entity.getComponent(Position)!;
    const rot = entity.getComponent(Rotation)!;
    expect(pos).toBeDefined();
    expect(rot).toBeDefined();

    // Add a Velocity component if missing
    let vel = entity.getComponent(Velocity);
    if (!vel) {
      vel = entity.addComponent(new Velocity(1, 0, 0));
    } else {
      vel.linearX = 1;
      vel.linearY = 0;
      vel.linearZ = 0;
    }

    // Trigger renderer update to create line
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    // Access internal graphics scene objects for velocity vectors
    const graphics: any = (studio as any).graphics;
    const scene = graphics.getScene();
    // Look for an object tagged with userData.__velocityVector for entity.id
    const vectorObj = scene.children.find(
      (c: any) => c.userData && c.userData.__velocityVector === entity.id,
    );
    expect(vectorObj).toBeDefined();
    expect(vectorObj.type).toBe("Line");

    // Expect line geometry length ~ 1 (since velocity magnitude = 1)
    const geom: any = vectorObj.geometry;
    // Assuming first vertex origin (0,0,0) and second at (1,0,0)
    const positions = geom.getAttribute?.("position");
    expect(positions).toBeDefined();
    const x1 = positions.getX(0);
    const y1 = positions.getY(0);
    const z1 = positions.getZ(0);
    const x2 = positions.getX(1);
    const y2 = positions.getY(1);
    const z2 = positions.getZ(1);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    expect(length).toBeCloseTo(1, 5);

    // Update velocity vector to new direction
    vel.linearX = 0;
    vel.linearY = 2;
    vel.linearZ = 0;
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }

    const vectorObjUpdated = scene.children.find(
      (c: any) => c.userData && c.userData.__velocityVector === entity.id,
    );
    const positions2 = vectorObjUpdated.geometry.getAttribute("position");
    const x1b = positions2.getX(0);
    const y1b = positions2.getY(0);
    const z1b = positions2.getZ(0);
    const x2b = positions2.getX(1);
    const y2b = positions2.getY(1);
    const z2b = positions2.getZ(1);
    const dx2 = x2b - x1b;
    const dy2 = y2b - y1b;
    const dz2 = z2b - z1b;
    const length2 = Math.sqrt(dx2 * dx2 + dy2 * dy2 + dz2 * dz2);
    expect(length2).toBeCloseTo(2, 5);
    // Direction should be mostly y-positive
    expect(y2b).toBeGreaterThan(0.9);
    expect(Math.abs(x2b)).toBeLessThan(0.01);

    // Remove Velocity component and ensure line removed
    entity.removeComponent(Velocity as any);
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 1 / 60);
    }
    const removed = scene.children.find(
      (c: any) => c.userData && c.userData.__velocityVector === entity.id,
    );
    expect(removed).toBeUndefined();
  });
});
