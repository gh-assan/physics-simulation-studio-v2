/**
 * Task 17 - Duplicate Mesh Prevention Test (TDD First)
 * Ensures RigidBodyRenderer only calls registry.create once per entity even across multiple update cycles.
 */
import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { Position } from "../../components/Position";
import { Rotation } from "../../components/Rotation";
import { RigidBodyRenderer } from "../../RigidBodyRenderer";

function createMockRenderingContext() {
  const mockHandles = new Map();
  return {
    registry: {
      create: jest.fn((opts: any) => {
        mockHandles.set(opts.id, opts.object);
        return opts.object;
      }),
      get: jest.fn((id: string) => mockHandles.get(id)),
    },
    geometry: {
      acquire: jest.fn(() => ({ _mock: true })),
    },
    materials: {
      create: jest.fn(() => ({ _mock: true })),
    },
  };
}

describe("Task17: Duplicate Mesh Prevention", () => {
  it("only adds mesh once per entity across multiple updates", () => {
    const world = new World();
    const renderingContext = createMockRenderingContext();
    const renderer = new RigidBodyRenderer(renderingContext as any, world);

    const e = new Entity();
    e.addComponent(new Position(0, 1, 0));
    e.addComponent(new Rotation(0, 0, 0, 1));
    world.addEntity(e);

    const mockScene = { add: jest.fn() };

    // Simulate two frames
    renderer.update(mockScene as any, 16);
    renderer.update(mockScene as any, 16);

    // Verify mesh was only created once
    expect(renderingContext.registry.create).toHaveBeenCalledTimes(1);
    expect(renderingContext.registry.create).toHaveBeenCalledWith(expect.objectContaining({ id: e.id }));
  });
});
