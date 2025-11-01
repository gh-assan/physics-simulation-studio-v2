import { createGraphicsManagerWithServices } from "@core/createGraphicsManager";
import { Entity } from "@core/Entity";
import { World as ECSWorld } from "@core/World";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Shape } from "@plugins/rigid-body/components/Shape";
import { RigidBodyRenderer } from "@plugins/rigid-body/RigidBodyRenderer";
import { RenderingContext } from "@rendering/RenderingContext";
import * as THREE from "three";

jest.mock("@core/World");

describe("RigidBodyRenderer (RenderingContext)", () => {
  let renderingContext: RenderingContext;
  let world: jest.Mocked<ECSWorld>;
  let renderer: RigidBodyRenderer;
  let scene: jest.Mocked<THREE.Scene>;

  beforeEach(() => {
    // Phase 5: Use RenderingContext directly
    const mockLogger: any = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      setLevel: jest.fn(),
      getLevel: jest.fn(),
    };
    const gm = createGraphicsManagerWithServices(mockLogger);

    // Cast to access getRenderingContext (it exists on GraphicsManager but not interface)
    renderingContext = (gm as any).getRenderingContext();
    if (!renderingContext) throw new Error("RenderingContext required");

    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    world.getEntities.mockReturnValue([]);
    scene = { add: jest.fn(), remove: jest.fn(), getObjectByName: jest.fn() } as any;

    renderer = new RigidBodyRenderer(renderingContext, world);
  });

  it("creates objects in registry for entities with Position+Rotation", () => {
    const a = new Entity();
    a.addComponent(new Position(1, 2, 3));
    a.addComponent(new Rotation(0, 0, 0, 1));
    const b = new Entity();
    b.addComponent(new Position(4, 5, 6));
    b.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([a, b]);
    renderer.update(scene, 16);

    // Verify objects exist in registry
    expect(renderingContext.registry.get(a.id)).toBeDefined();
    expect(renderingContext.registry.get(b.id)).toBeDefined();
  });

  it("creates sphere geometry when Shape.kind==='sphere'", () => {
    const s = new Entity();
    s.addComponent(new Position(0, 1, 0));
    s.addComponent(new Rotation(0, 0, 0, 1));
    s.addComponent(new Shape("sphere", { radius: 0.5 }));
    world.getEntities.mockReturnValue([s]);
    renderer.update(scene, 16);

    // Verify sphere was created in registry
    const obj = renderingContext.registry.get(s.id);
    expect(obj).toBeDefined();
    expect(obj?.position.y).toBeCloseTo(1);
  });

  it("clear removes existing objects from registry", () => {
    const e = new Entity();
    e.addComponent(new Position(1, 2, 3));
    e.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([e]);
    renderer.update(scene, 16);

    // Verify object exists
    expect(renderingContext.registry.get(e.id)).toBeDefined();

    renderer.clear();

    // Verify object removed
    expect(renderingContext.registry.get(e.id)).toBeUndefined();
  });

  it("dispose calls clear", () => {
    const spy = jest.spyOn(renderer, "clear");
    renderer.dispose();
    expect(spy).toHaveBeenCalled();
  });

  it("mixed shapes produce objects in registry", () => {
    const cube = new Entity();
    cube.addComponent(new Position(0, 0, 0));
    cube.addComponent(new Rotation(0, 0, 0, 1));
    const sphere = new Entity();
    sphere.addComponent(new Position(1, 0, 0));
    sphere.addComponent(new Rotation(0, 0, 0, 1));
    sphere.addComponent(new Shape("sphere", { radius: 0.5 }));
    const cube2 = new Entity();
    cube2.addComponent(new Position(2, 0, 0));
    cube2.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([cube, sphere, cube2]);
    renderer.update(scene, 16);

    // Verify all objects in registry
    expect(renderingContext.registry.get(cube.id)).toBeDefined();
    expect(renderingContext.registry.get(sphere.id)).toBeDefined();
    expect(renderingContext.registry.get(cube2.id)).toBeDefined();
  });
});
