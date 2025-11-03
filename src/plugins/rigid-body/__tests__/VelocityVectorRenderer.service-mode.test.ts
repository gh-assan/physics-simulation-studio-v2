/**
 * VelocityVectorRenderer - Service Mode Tests (Phase 4.4)
 *
 * Tests for RenderingContext-based velocity vector rendering
 * Migrated to use EntityBuilder for cleaner entity creation (Task 38)
 */

import { EntityBuilder } from "@core/plugin-helpers/testing";
import { World as ECSWorld } from "@core/World";
import type { ILogger } from "@interfaces/ILogger";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Velocity } from "@plugins/rigid-body/components/Velocity";
import { VelocityVectorRenderer } from "@plugins/rigid-body/VelocityVectorRenderer";
import { RenderingContext } from "@rendering/RenderingContext";

jest.mock("@core/World");

describe("VelocityVectorRenderer - Service Mode (Phase 4.4)", () => {
  let ctx: RenderingContext;
  let world: jest.Mocked<ECSWorld>;
  let renderer: VelocityVectorRenderer;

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
    renderer = new VelocityVectorRenderer(ctx, world);
  });

  afterEach(() => {
    ctx.dispose();
  });

  it("should create velocity vector lines using registry", () => {
    const entity = EntityBuilder.create()
      .with(Position, [1, 2, 3])
      .with(Rotation, [0, 0, 0, 1])
      .with(Velocity, [5, 0, 0]) // velocity in +X
      .build(world);
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    // Verify line was registered
    expect(ctx.registry.has(entity.id)).toBe(true);
    const obj = ctx.registry.get(entity.id) as any;
    expect(obj).toBeDefined();
    expect(obj.userData.__velocityVector).toBe(entity.id);
  });

  it("should create line with correct start and end points", () => {
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, [1, 0, 0]).build(world);
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    const line = ctx.registry.get(entity.id) as any;
    expect(line).toBeDefined();

    const positions = line.geometry?.getAttribute?.("position");
    expect(positions).toBeDefined();

    // Start point should be at entity position
    expect(positions.getX(0)).toBe(0);
    expect(positions.getY(0)).toBe(0);
    expect(positions.getZ(0)).toBe(0);

    // End point should be at position + velocity
    expect(positions.getX(1)).toBe(1);
    expect(positions.getY(1)).toBe(0);
    expect(positions.getZ(1)).toBe(0);
  });

  it("should update line when velocity changes", () => {
    const pos = new Position(0, 0, 0);
    const vel = new Velocity(1, 0, 0);
    const entity = EntityBuilder.create().with(Position, pos).with(Rotation, [0, 0, 0, 1]).with(Velocity, vel).build(world);
    world.getEntities.mockReturnValue([entity]);

    // First update creates line
    renderer.update(ctx.scene, 16);
    const line = ctx.registry.get(entity.id) as any;
    const positions = line.geometry.getAttribute("position");

    expect(positions.getX(1)).toBe(1);

    // Change velocity
    vel.linearX = 3;
    vel.linearY = 4;

    // Second update should update the line
    renderer.update(ctx.scene, 16);

    expect(positions.getX(1)).toBe(3);
    expect(positions.getY(1)).toBe(4);
  });

  it("should remove line when entity loses velocity component", () => {
    const vel = new Velocity(1, 0, 0);
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, vel).build(world);
    world.getEntities.mockReturnValue([entity]);

    // Create line
    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(true);

    // Remove velocity component
    entity.removeComponent(Velocity);

    // Update should remove the line
    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should remove line when entity is removed", () => {
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, [1, 0, 0]).build(world);
    world.getEntities.mockReturnValue([entity]);

    // Create line
    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(true);

    // Entity removed
    world.getEntities.mockReturnValue([]);

    // Update should remove the line
    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should clear all lines", () => {
    const e1 = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, [1, 0, 0]).build(world);

    const e2 = EntityBuilder.create().with(Position, [1, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, [0, 1, 0]).build(world);

    world.getEntities.mockReturnValue([e1, e2]);

    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(e1.id)).toBe(true);
    expect(ctx.registry.has(e2.id)).toBe(true);

    renderer.clear();
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
  });

  it("should dispose cleanly", () => {
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(Velocity, [1, 0, 0]).build(world);
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(true);

    renderer.dispose();
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should only render entities with all three components", () => {
    const e1 = EntityBuilder.create() // Missing velocity
      .with(Position, [0, 0, 0])
      .with(Rotation, [0, 0, 0, 1])
      .build(world);

    const e2 = EntityBuilder.create() // Has all components
      .with(Position, [1, 0, 0])
      .with(Rotation, [0, 0, 0, 1])
      .with(Velocity, [1, 0, 0])
      .build(world);

    world.getEntities.mockReturnValue([e1, e2]);

    renderer.update(ctx.scene, 16);

    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(true);
  });
});
