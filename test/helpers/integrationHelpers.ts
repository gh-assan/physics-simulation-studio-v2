/**
 * Integration test helpers
 * Common patterns for integration tests to reduce duplication
 */

import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Studio } from "@studio/Studio";

export interface IntegrationTestContext {
  studio: Studio;
  tick: (dt: number) => void;
}

export interface TowerConfig {
  rows?: number;
  blocksPerRow?: number;
  spacing?: number;
}

/**
 * withIntegrationStudio
 * Provides a started Studio instance with render callback for integration tests.
 * Automatically cleans up after the test completes.
 */
export async function withIntegrationStudio<T>(
  testFn: (context: IntegrationTestContext) => Promise<T> | T,
): Promise<T> {
  const studio = new Studio();
  try {
    await studio.start();
    const tick = (studio as any).graphics.renderCallbacks[0];

    if (!tick) {
      throw new Error(
        "No render callback found - Studio may not have started properly",
      );
    }

    studio.pause(); // Start in paused state for deterministic testing

    return await testFn({ studio, tick });
  } finally {
    try {
      studio.pause();
    } catch (_e) {
      // Ignore cleanup errors
    }
  }
}

/**
 * advanceFrames
 * Advances the simulation by the specified number of frames.
 * Uses consistent timing for deterministic results.
 */
export function advanceFrames(
  tick: (dt: number) => void,
  frames: number,
  dt: number = 1000 / 60,
): void {
  if (!Number.isInteger(frames) || frames <= 0) {
    throw new Error("frames must be a positive integer");
  }

  for (let i = 0; i < frames; i++) {
    tick(dt);
  }
}

/**
 * createTowerTestScene
 * Creates a tower scene for integration testing and returns the first dynamic entity
 */
export async function createTowerTestScene(
  studio: Studio,
  config: TowerConfig = { rows: 1, blocksPerRow: 1, spacing: 1 },
): Promise<any> {
  const defaultConfig = { rows: 1, blocksPerRow: 1, spacing: 1 };
  const finalConfig = { ...defaultConfig, ...config };

  await studio.buildScene("tower", finalConfig);

  const entities = studio.world.getEntities();
  const dynamicEntity = entities.find((entity) => {
    const position = entity.getComponent(Position);
    const physicsBody: any = entity.getComponent(PhysicsBody as any);
    return position && physicsBody && physicsBody.mass !== Infinity;
  });

  if (!dynamicEntity) {
    throw new Error("No dynamic entities found after building tower scene");
  }

  return dynamicEntity;
}
