import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { CelestialBody } from "@plugins/solar-system/components/CelestialBody";
import { Position } from "@plugins/solar-system/components/Position";
import { DynamicLightingRenderer } from "@plugins/solar-system/rendering/DynamicLightingRenderer";
import * as THREE from "three";

describe("DynamicLightingRenderer (Solar System)", () => {
  const AU_METERS = 1.495978707e11;
  const AU_SCENE_UNITS = 5;

  function makeWorldWithSun(pos: { x: number; y: number; z: number }) {
    const world = new World();
    const sun = new Entity();
    sun.addComponent(new CelestialBody("Sun", 1.989e30, 6.9634e8, "star"));
    sun.addComponent(new Position(pos.x, pos.y, pos.z));
    world.addEntity(sun);
    return world;
  }

  test("aligns directional light toward sun within 5 degrees", () => {
    const world = makeWorldWithSun({ x: AU_METERS, y: 0, z: 0 });
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight(0xffffff, 1);
    scene.add(light);

    const renderer = new DynamicLightingRenderer(world);
    renderer.update(scene, 1 / 60);

    const expectedPos = { x: AU_SCENE_UNITS, y: 0, z: 0 };
    const lp = light.position as any;
    const lightPos = { x: Number(lp.x) || 0, y: Number(lp.y) || 0, z: Number(lp.z) || 0 };

    expect(Math.abs(lightPos.x - expectedPos.x)).toBeLessThan(1e-6);
    expect(Math.abs(lightPos.y - expectedPos.y)).toBeLessThan(1e-6);
    expect(Math.abs(lightPos.z - expectedPos.z)).toBeLessThan(1e-6);

    const lightDir = { x: -lightPos.x, y: -lightPos.y, z: -lightPos.z };
    const sunDir = { x: -expectedPos.x, y: -expectedPos.y, z: -expectedPos.z };
    const dot = lightDir.x * sunDir.x + lightDir.y * sunDir.y + lightDir.z * sunDir.z;
    const magA = Math.hypot(lightDir.x, lightDir.y, lightDir.z) || 1;
    const magB = Math.hypot(sunDir.x, sunDir.y, sunDir.z) || 1;
    const cos = Math.max(-1, Math.min(1, dot / (magA * magB)));
    const angle = Math.acos(cos);
    expect(angle).toBeLessThanOrEqual((5 * Math.PI) / 180);
  });

  test("headless-safe: no lights present does not throw", () => {
    const world = makeWorldWithSun({ x: AU_METERS, y: 0, z: 0 });
    const scene = new THREE.Scene();
    const renderer = new DynamicLightingRenderer(world, { ensureInfrastructure: jest.fn() });
    expect(() => renderer.update(scene, 1 / 60)).not.toThrow();
  });

  test("uses first DirectionalLight when multiple are present", () => {
    const world = makeWorldWithSun({ x: 2 * AU_METERS, y: 0, z: 0 });
    const scene = new THREE.Scene();
    const first = new THREE.DirectionalLight(0xffffff, 1);
    const second = new THREE.DirectionalLight(0xffffff, 1);
    scene.add(first);
    scene.add(second);

    const initialFirst = { x: (first.position as any).x, y: (first.position as any).y, z: (first.position as any).z };
    const initialSecond = { x: (second.position as any).x, y: (second.position as any).y, z: (second.position as any).z };

    const renderer = new DynamicLightingRenderer(world);
    renderer.update(scene, 1 / 60);

    expect(isFinite((first.position as any).x)).toBe(true);
    expect(Math.abs((first.position as any).x - initialFirst.x)).toBeGreaterThan(1e-9);
    expect(Math.abs((second.position as any).x - initialSecond.x)).toBeLessThan(1e-12);
    expect(Math.abs((second.position as any).y - initialSecond.y)).toBeLessThan(1e-12);
    expect(Math.abs((second.position as any).z - initialSecond.z)).toBeLessThan(1e-12);
  });
});
