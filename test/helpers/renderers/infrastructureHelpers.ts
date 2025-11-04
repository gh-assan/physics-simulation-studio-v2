/**
 * @file infrastructureHelpers.ts
 * @description Test helpers for InfrastructureService tests
 */

import { InfrastructureService } from "@rendering/InfrastructureService";
import type { IInfrastructureService, LightConfig } from "@rendering/InfrastructureServiceTypes";
import * as THREE from "three";

/**
 * Create a test infrastructure service with a mock scene
 */
export function createTestInfrastructure(mode?: string): { service: IInfrastructureService; scene: THREE.Scene } {
  const scene = new THREE.Scene();
  const service = new InfrastructureService(scene, mode as any);
  return { service, scene };
}

/**
 * Find objects in scene by type
 */
export function findByType(scene: THREE.Scene, type: string): THREE.Object3D[] {
  return scene.children.filter((obj) => obj.type === type);
}

/**
 * Find lights in scene
 */
export function findLights(scene: THREE.Scene): THREE.Light[] {
  return scene.children.filter((obj) => obj.type?.includes("Light")) as THREE.Light[];
}

/**
 * Find light by managed ID
 */
export function findLightById(scene: THREE.Scene, id: string): THREE.Light | undefined {
  return scene.children.find((obj) => obj.userData?.managedLightId === id) as THREE.Light;
}

/**
 * Expect scene to have specific object types
 */
export function expectSceneToHave(scene: THREE.Scene, type: string, count?: number): void {
  const objects = findByType(scene, type);
  if (count !== undefined) {
    expect(objects.length).toBe(count);
  } else {
    expect(objects.length).toBeGreaterThan(0);
  }
}

/**
 * Create a test light config
 */
export function createLightConfig(overrides: Partial<LightConfig> = {}): LightConfig {
  return {
    type: "directional",
    id: "test-light",
    color: 0xffffff,
    intensity: 1.0,
    ...overrides,
  };
}

/**
 * Expect light to match configuration
 */
export function expectLightConfig(light: THREE.Light, config: Partial<LightConfig>): void {
  if (config.color !== undefined) {
    expect(light.color.getHex()).toBe(config.color);
  }
  if (config.intensity !== undefined) {
    expect(light.intensity).toBe(config.intensity);
  }
  if (config.position && "position" in light) {
    const dirLight = light as THREE.DirectionalLight;
    expect(dirLight.position.x).toBe(config.position.x);
    expect(dirLight.position.y).toBe(config.position.y);
    expect(dirLight.position.z).toBe(config.position.z);
  }
}
