import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Studio } from "@studio/Studio";

jest.mock("@core/GraphicsManager", () => ({
  GraphicsManager: jest.fn().mockImplementation(() => ({
    addRenderCallback: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    getScene: jest.fn(() => ({
      children: [],
      remove: jest.fn(),
      add: jest.fn(),
    })),
    attachVisualEffects: jest.fn(),
  })),
}));

jest.mock("@core/PhysicsEngine", () => ({
  PhysicsEngine: jest.fn().mockImplementation(() => {
    let gravity = { x: 0, y: -9.81, z: 0 };
    let timestep = 1 / 60;
    return {
      init: jest.fn().mockResolvedValue(undefined),
      isInitialized: jest.fn(() => true),
      getWorld: jest.fn(() => ({
        /* world */
      })),
      getGravity: jest.fn(() => gravity),
      setGravity: jest.fn((g: any) => {
        gravity = { ...g };
      }),
      getTimestep: jest.fn(() => timestep),
      setTimestep: jest.fn((dt: number) => {
        timestep = dt;
      }),
      step: jest.fn(),
    };
  }),
}));

// Use real UIManager so that createPhysicsObject functions during tower build

jest.mock("@core/World", () => ({
  World: jest.fn().mockImplementation(() => ({
    addEntity: jest.fn(function (e: any) {
      (this as any)._ents = (this as any)._ents || [];
      (this as any)._ents.push(e);
    }),
    getEntities: jest.fn(function () {
      return (this as any)._ents || [];
    }),
    addSystem: jest.fn(),
    getSystems: jest.fn(() => []),
    run: jest.fn(),
  })),
}));

jest.mock("@core/RenderOrchestrator", () => ({
  RenderOrchestrator: jest
    .fn()
    .mockImplementation(() => ({ update: jest.fn() })),
}));
jest.mock("@core/VisibilityOrchestrator");
// Use real PluginRegistry so that rigid body plugin registers and provides scene builder

/**
 * Demo Scene spec: After starting, a tower builder API should exist (exposed through UI or direct method) that
 * builds rows * blocksPerRow entities and emits 'demo-scene-built' with count.
 */
describe("Demo Scene Tower Builder (buildScene API)", () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    // Inject test creation service to ensure deterministic entity creation independent of plugin-provided services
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

  it("builds tower and emits event with correct entity count", async () => {
    const spy = jest.fn();
    studio.eventBus.subscribe("demo-scene-built", spy);
    // Use public buildScene API
    await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 3,
      spacing: 1,
      jitter: 0,
    });
    // Expect at least 6 entities (plus ground plane if created internally)
    const entities = studio.world.getEntities();
    expect(entities.length).toBeGreaterThanOrEqual(6);
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ total: expect.any(Number) }),
    );
    const payload = spy.mock.calls[0][0];
    expect(payload.total).toBeGreaterThanOrEqual(6);
  });
});
