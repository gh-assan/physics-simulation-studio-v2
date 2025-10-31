/**
 * Service Mode Tests for SolarSystemRenderer (Phase 4.5)
 * Tests RenderingContext-based rendering with ObjectRegistry
 */

import { Entity } from "@core/Entity";
import { Logger } from "@core/Logger";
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
    const entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new CelestialBody("Sun", 1.989e30, 696340000, "star"));
    world.addEntity(entity);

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

    const entity = new Entity();
    entity.addComponent(new Position(AU_METERS, 0, 0)); // 1 AU from origin
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new CelestialBody("Earth", 5.972e24, 6371000, "planet"));
    world.addEntity(entity);

    renderer.update(scene, 0.016);

    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    // Position should be scaled: 1 AU -> 5 scene units
    expect((obj as any).position.x).toBeCloseTo(5, 5);
    expect((obj as any).position.y).toBeCloseTo(0, 5);
    expect((obj as any).position.z).toBeCloseTo(0, 5);
  });

  it("should update position when entity moves", () => {
    const entity = new Entity();
    const pos = new Position(1e11, 0, 0);
    entity.addComponent(pos);
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new CelestialBody("Mars", 6.39e23, 3389500, "planet"));
    world.addEntity(entity);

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
    const entity = new Entity();
    entity.addComponent(new Position(0, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new CelestialBody("Sun", 1.989e30, 696340000, "star"));
    world.addEntity(entity);

    renderer.update(scene, 0.016);

    const obj = ctx.registry.get(entity.id);
    expect(obj).toBeDefined();
    // Material should be enhanced for stars
    expect((obj as any).userData?.bodyType).toBe("star");
  });

  it("should clear all meshes and dispose handles", () => {
    const e1 = new Entity();
    e1.addComponent(new Position(1e11, 0, 0));
    e1.addComponent(new Rotation(0, 0, 0, 1));
    e1.addComponent(new CelestialBody("Venus", 4.867e24, 6051800, "planet"));

    const e2 = new Entity();
    e2.addComponent(new Position(2e11, 0, 0));
    e2.addComponent(new Rotation(0, 0, 0, 1));
    e2.addComponent(new CelestialBody("Mercury", 3.285e23, 2439700, "planet"));

    world.addEntity(e1);
    world.addEntity(e2);

    renderer.update(scene, 0.016);
    expect(ctx.registry.has(e1.id)).toBe(true);
    expect(ctx.registry.has(e2.id)).toBe(true);

    renderer.clear();
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
  });

  it("should dispose cleanly", () => {
    const entity = new Entity();
    entity.addComponent(new Position(7.78e11, 0, 0));
    entity.addComponent(new Rotation(0, 0, 0, 1));
    entity.addComponent(new CelestialBody("Jupiter", 1.898e27, 69911000, "planet"));
    world.addEntity(entity);

    renderer.update(scene, 0.016);
    expect(ctx.registry.has(entity.id)).toBe(true);

    renderer.dispose();
    expect(ctx.registry.has(entity.id)).toBe(false);
  });

  it("should only render entities with all three components", () => {
    const e1 = new Entity();
    e1.addComponent(new Position(0, 0, 0));
    // Missing Rotation and CelestialBody

    const e2 = new Entity();
    e2.addComponent(new Position(0, 0, 0));
    e2.addComponent(new Rotation(0, 0, 0, 1));
    // Missing CelestialBody

    const e3 = new Entity();
    e3.addComponent(new Position(0, 0, 0));
    e3.addComponent(new Rotation(0, 0, 0, 1));
    e3.addComponent(new CelestialBody("Pluto", 1.303e22, 1188300, "planet"));

    world.addEntity(e1);
    world.addEntity(e2);
    world.addEntity(e3);

    renderer.update(scene, 0.016);

    // Only e3 should be rendered
    expect(ctx.registry.has(e1.id)).toBe(false);
    expect(ctx.registry.has(e2.id)).toBe(false);
    expect(ctx.registry.has(e3.id)).toBe(true);
  });
});
