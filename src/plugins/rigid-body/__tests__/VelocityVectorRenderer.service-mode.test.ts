/**
 * VelocityVectorRenderer - Service Mode Tests (Phase 4.4)
 *
 * Tests for RenderingContext-based velocity vector rendering
 */

import { Entity } from "@core/Entity";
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
    const entity = new Entity();
    entity.addComponent(new Position(1, 2, 3));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new Velocity(5, 0, 0)); // velocity in +X
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);

    // Verify line was registered
    expect(ctx.registry.has(entity.id)).toBe(true);
    const obj = ctx.registry.get(entity.id) as any;
    expect(obj).toBeDefined();
    expect(obj.userData.__velocityVector).toBe(entity.id);
  });

  it("should create line with correct start and end points", () => {
    const entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new Velocity(1, 0, 0));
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
    const entity = new Entity();
    const pos = new Position(0, 0, 0);
    const vel = new Velocity(1, 0, 0);
    entity.addComponent(pos);
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(vel);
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
    const entity = new Entity();
    const vel = new Velocity(1, 0, 0);
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(vel);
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
    const entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new Velocity(1, 0, 0));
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
    const e1 = new Entity();
    e1.addComponent(new Position(0, 0, 0));
    e1.addComponent(new Rotation(0, 0, 0, 1));
    e1.addComponent(new Velocity(1, 0, 0));

    const e2 = new Entity();
    e2.addComponent(new Position(1, 0, 0));
    e2.addComponent(new Rotation(0, 0, 0, 1));
    e2.addComponent(new Velocity(0, 1, 0));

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
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new Velocity(1, 0, 0));
    world.getEntities.mockReturnValue([entity]);

    renderer.update(ctx.scene, 16);
    expect(ctx.registry.has(entity.id)).toBe(true);

    renderer.dispose();
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should only render entities with all three components", () => {
    const e1 = new Entity(); // Missing velocity
    e1.addComponent(new Position(0, 0, 0));
    e1.addComponent(new Rotation(0, 0, 0, 1));

    const e2 = new Entity(); // Has all components
    e2.addComponent(new Position(1, 0, 0));
    e2.addComponent(new Rotation(0, 0, 0, 1));
    e2.addComponent(new Velocity(1, 0, 0));

    world.getEntities.mockReturnValue([e1, e2]);

    renderer.update(ctx.scene, 16);

    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(true);
  });
});
