import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Studio } from "@studio/Studio";

/**
 * Selection Highlight spec:
 * - After selecting an entity via studio.selectEntity(id), corresponding mesh material color changes to highlight color.
 * - Previous selection (if any) reverts to its original color.
 */

describe("Selection Highlight", () => {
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
    await (studio as any).buildScene("tower", {
      rows: 1,
      blocksPerRow: 2,
      spacing: 1.2,
    });
    // Force a render update so RigidBodyRenderer can create meshes
    if (studio.physics.isInitialized()) {
      studio.renderOrchestrator.update(studio.physics.getWorld(), 0);
    }
  });

  it("highlights selected entity mesh and unhighlights previous", () => {
    const entities = studio.world.getEntities();
    const dynamic = entities.filter((e) => {
      const pb: any = e.getComponent(PhysicsBody as any);
      return pb && pb.mass !== Infinity; // skip ground plane
    });
    expect(dynamic.length).toBeGreaterThan(1);
    const first = dynamic[0];
    const second = dynamic[1];

    // Access graphics manager
    const gm: any = (studio as any).graphics; // property name is graphics
    const firstMeshBefore = gm.getMesh(first.id);
    const secondMeshBefore = gm.getMesh(second.id);
    expect(firstMeshBefore).toBeDefined();
    expect(secondMeshBefore).toBeDefined();

    // Ensure initial highlight flags false/undefined
    expect((firstMeshBefore as any).userData?.__highlighted).not.toBe(true);
    expect((secondMeshBefore as any).userData?.__highlighted).not.toBe(true);

    studio.selectEntity(first.id);
    const firstMeshSelected = gm.getMesh(first.id);
    expect(firstMeshSelected!.userData.__highlighted).toBe(true);

    studio.selectEntity(second.id);
    const firstMeshAfter = gm.getMesh(first.id);
    const secondMeshAfter = gm.getMesh(second.id);

    // First reverts, second becomes highlighted
    expect(firstMeshAfter!.userData.__highlighted).not.toBe(true);
    expect(secondMeshAfter!.userData.__highlighted).toBe(true);
  });
});
