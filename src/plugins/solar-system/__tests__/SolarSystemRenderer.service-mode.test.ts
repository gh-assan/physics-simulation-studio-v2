/**
 * Service Mode Tests for SolarSystemRenderer (Phase 4.5)
 * Tests RenderingContext-based rendering with ObjectRegistry
 */

import { Logger } from "@core/Logger";
import { EntityBuilder } from "@core/plugin-helpers/testing";
import { World } from "@core/World";
import { RenderingContext } from "@rendering/RenderingContext";
import { Scene } from "@rendering/three";
import { CelestialBody } from "../components/CelestialBody";
import { Position } from "../components/Position";
import { Rotation } from "../components/Rotation";
import { SolarSystemRenderer } from "../SolarSystemRenderer";

describe("SolarSystemRenderer - Service Mode (Phase 4.5)", () => {
  let world: World;
  let ctx: RenderingContext;
  let scene: Scene;
  let renderer: SolarSystemRenderer;
  const mockLogger: Logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  } as any;

  beforeEach(() => {
    world = new World();
    scene = new Scene();
    ctx = new RenderingContext({ logger: mockLogger });
    renderer = new SolarSystemRenderer(ctx, world);
  });

  afterEach(() => {
    renderer.dispose();
    ctx.dispose();
  });

  it("should create sphere mesh via registry for celestial body", () => {
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Sun", 1.989e30, 696340000, "star"]).build(world);

    renderer.update(scene, 0.016);

    // Verify mesh registered
    expect(ctx.registry.has(entity.id)).toBe(true);
    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    expect((obj as any).type).toBe("Mesh");
    expect((obj as any).geometry).toBeDefined();
  });

  it("should apply astronomical scaling to position", () => {
    // 1 AU = 1.495978707e11 meters -> 5 scene units
    const AU_METERS = 1.495978707e11;

    const entity = EntityBuilder.create()
      .with(Position, [AU_METERS, 0, 0]) // 1 AU from origin
      .with(Rotation, [0, 0, 0, 1])
      .with(CelestialBody, ["Earth", 5.972e24, 6371000, "planet"])
      .build(world);

    renderer.update(scene, 0.016);

    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    // Position should be scaled: 1 AU -> 5 scene units
    expect((obj as any).position.x).toBeCloseTo(5, 5);
    expect((obj as any).position.y).toBeCloseTo(0, 5);
    expect((obj as any).position.z).toBeCloseTo(0, 5);
  });

  it("should update position when entity moves", () => {
    const pos = new Position(1e11, 0, 0);
    const entity = EntityBuilder.create().with(Position, pos).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Mars", 6.39e23, 3389500, "planet"]).build(world);

    renderer.update(scene, 0.016);
    const obj1 = ctx.registry.get(entity.id);
    const initialX = (obj1 as any).position.x;

    // Move entity
    pos.x = 2e11;
    renderer.update(scene, 0.016);

    const obj2 = ctx.registry.get(entity.id);
    expect((obj2 as any).position.x).toBeGreaterThan(initialX);
  });

  it("should handle stellar body (star) with emissive material", () => {
    const entity = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Sun", 1.989e30, 696340000, "star"]).build(world);

    renderer.update(scene, 0.016);

    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    // Material should be enhanced for stars
    expect((obj as any).userData?.bodyType).toBe("star");
  });

  it("should clear all meshes and dispose handles", () => {
    const e1 = EntityBuilder.create().with(Position, [1e11, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Venus", 4.867e24, 6051800, "planet"]).build(world);

    const e2 = EntityBuilder.create().with(Position, [2e11, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Mercury", 3.285e23, 2439700, "planet"]).build(world);

    renderer.update(scene, 0.016);
    expect(ctx.registry.has(e1.id)).toBe(true);
    expect(ctx.registry.has(e2.id)).toBe(true);

    renderer.clear();
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
  });

  it("should dispose cleanly", () => {
    const entity = EntityBuilder.create().with(Position, [7.78e11, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Jupiter", 1.898e27, 69911000, "planet"]).build(world);

    renderer.update(scene, 0.016);
    expect(ctx.registry.has(entity.id)).toBe(true);

    renderer.dispose();
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should only render entities with all three components", () => {
    const e1 = EntityBuilder.create().with(Position, [0, 0, 0]).build(world);
    // Missing Rotation and CelestialBody

    const e2 = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).build(world);
    // Missing CelestialBody

    const e3 = EntityBuilder.create().with(Position, [0, 0, 0]).with(Rotation, [0, 0, 0, 1]).with(CelestialBody, ["Pluto", 1.303e22, 1188300, "planet"]).build(world);

    renderer.update(scene, 0.016);

    // Only e3 should be rendered
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
    expect(ctx.registry.has(e3.id)).toBe(true);
  });
});
