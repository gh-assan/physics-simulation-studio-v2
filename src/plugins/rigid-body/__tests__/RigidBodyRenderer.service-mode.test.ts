/**
 * RigidBodyRenderer - Service Mode Tests (Phase 4.3)
 *
 * Tests for RenderingContext-based rendering (clean architecture)
 */

import { Entity } from "@core/Entity";
import { World as ECSWorld } from "@core/World";
import type { ILogger } from "@interfaces/ILogger";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Shape } from "@plugins/rigid-body/components/Shape";
import { RigidBodyRenderer } from "@plugins/rigid-body/RigidBodyRenderer";
import { RenderingContext } from "@rendering/RenderingContext";

jest.mock("@core/World");

describe("RigidBodyRenderer - Service Mode (Phase 4.3)", () => {
  let ctx: RenderingContext;
  let world: jest.Mocked<ECSWorld>;
  let renderer: RigidBodyRenderer;

  const mockLogger: ILogger = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    setLevel: jest.fn(),
    getLevel: jest.fn(() => "info"),
  };

  beforeEach(() => {
    ctx = new RenderingContext({ logger: mockLogger });
    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    world.getEntities.mockReturnValue([]);
    renderer = new RigidBodyRenderer(ctx, world);
  });

  afterEach(() => {
    ctx.dispose();
  });

  it("should create meshes using registry.create()", () => {
    const entity = new Entity();
    entity.addComponent(new Position(1, 2, 3));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    // Verify object was registered
    expect(ctx.registry.has(entity.id)).toBe(true);
    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    expect(obj?.position.x).toBe(1);
    expect(obj?.position.y).toBe(2);
    expect(obj?.position.z).toBe(3);
  });

  it("should add sphere geometry when Shape.kind==='sphere'", () => {
    const entity = new Entity();
    entity.addComponent(new Position(0, 1, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new Shape("sphere", { radius: 0.5 }));
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    const obj = ctx.registry.get(entity.id) as any;
    expect(obj).toBeDefined();
    // Verify it has geometry assigned
    expect(obj?.geometry).toBeDefined();
  });

  it("should add cube geometry by default", () => {
    const entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    const obj = ctx.registry.get(entity.id) as any;
    expect(obj).toBeDefined();
    expect(obj?.geometry).toBeDefined();
  });

  it("should update existing mesh positions", () => {
    const entity = new Entity();
    const pos = new Position(1, 2, 3);
    entity.addComponent(pos);
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    // First update creates mesh
    renderer.update(ctx.scene, 16);
    const obj = ctx.registry.get(entity.id);
    expect(obj?.position.x).toBe(1);

    // Second update should update position
    pos.x = 5;
    pos.y = 6;
    pos.z = 7;
    renderer.update(ctx.scene, 16);

    expect(obj?.position.x).toBe(5);
    expect(obj?.position.y).toBe(6);
    expect(obj?.position.z).toBe(7);
  });

  it("should clear all registered objects", () => {
    const e1 = new Entity();
    e1.addComponent(new Position(1, 0, 0));
    e1.addComponent(new Rotation(0, 0, 0, 1));
    const e2 = new Entity();
    e2.addComponent(new Position(2, 0, 0));
    e2.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([e1, e2]);

    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(e1.id)).toBe(true);
    expect(ctx.registry.has(e2.id)).toBe(true);

    renderer.clear();
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
  });

  it("should dispose cleanly", () => {
    const entity = new Entity();
    entity.addComponent(new Position(1, 2, 3));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(true);

    renderer.dispose();
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should handle mixed shapes (cubes and spheres)", () => {
    const cube = new Entity();
    cube.addComponent(new Position(0, 0, 0));
    cube.addComponent(new Rotation(0, 0, 0, 1));

    const sphere = new Entity();
    sphere.addComponent(new Position(1, 0, 0));
    sphere.addComponent(new Rotation(0, 0, 0, 1));
    sphere.addComponent(new Shape("sphere", { radius: 0.5 }));

    world.getEntities.mockReturnValue([cube, sphere]);
    renderer.update(ctx.scene, 16);

    const cubeObj = ctx.registry.get(cube.id) as any;
    const sphereObj = ctx.registry.get(sphere.id) as any;

    // Both should have geometry
    expect(cubeObj?.geometry).toBeDefined();
    expect(sphereObj?.geometry).toBeDefined();
  });

  it("should skip ground entities (__rbGround flag)", () => {
    const ground = new Entity();
    ground.addComponent(new Position(0, 0, 0));
    ground.addComponent(new Rotation(0, 0, 0, 1));
    (ground as any).__rbGround = true;

    const regular = new Entity();
    regular.addComponent(new Position(1, 0, 0));
    regular.addComponent(new Rotation(0, 0, 0, 1));

    world.getEntities.mockReturnValue([ground, regular]);
    renderer.update(ctx.scene, 16);

    expect(ctx.registry.has(ground.id)).toBe(false);
    expect(ctx.registry.has(regular.id)).toBe(true);
  });
});
