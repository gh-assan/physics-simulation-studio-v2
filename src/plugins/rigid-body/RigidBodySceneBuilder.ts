// Task 18: RigidBodySceneBuilder (initial RED support test will expect canBuildScene + buildScene success)
import {
  ISceneBuilder,
  SceneBuildParams,
  SceneBuildResult,
  SceneType,
} from "@interfaces/ISceneBuilder";
import { ensureGroundPlane } from "./improvements/ground";

// Narrow interface of studio we need; avoid importing full Studio to keep layering
interface SceneBuilderContext {
  ui?: { createPhysicsObject?: (spec: any) => { id: string } };
  world?: any;
  graphics?: {
    createPhysicsObject?: (
      id: string,
      shape: string,
      position: any,
      size: any,
    ) => void;
  };
  physicsEngine?: any;
}

// Accept context injection (will be bound by plugin lazily when first used)
let _context: SceneBuilderContext | null = null;
export function __setRigidBodySceneBuilderContext(ctx: SceneBuilderContext) {
  _context = ctx;
}

export class RigidBodySceneBuilder implements ISceneBuilder {
  canBuildScene(scene: SceneType | string): boolean {
    return scene === SceneType.TOWER || scene === "tower";
  }

  async buildScene(
    scene: SceneType | string,
    params: SceneBuildParams,
  ): Promise<SceneBuildResult> {
    if (!this.canBuildScene(scene)) {
      return { success: false, entityCount: 0, message: "Unsupported scene" };
    }
    const {
      rows = 0,
      blocksPerRow = 0,
      spacing = 1,
      jitter = 0,
    } = params as any;
    if (!_context) {
      return {
        success: false,
        entityCount: 0,
        error: "Scene builder context not set",
      };
    }
    // Recreate ground plane only if absent (avoid duplicate on first build while still restoring after a reset)
    let _groundEnsured = false;
    try {
      if (_context.world) {
        const world = _context.world;
        const hasGround =
          typeof world.getEntities === "function" &&
          world.getEntities().some((e: any) => {
            const pos = e.getComponent?.(
              require("./components/Position").Position as any,
            ); // lazy require to avoid cycle
            const body = e.getComponent?.(
              require("./components/PhysicsBody").PhysicsBody as any,
            );
            return (
              pos &&
              Math.abs(pos.y) < 0.0001 &&
              body &&
              (body.mass === Infinity || (body as any).isStatic)
            );
          });
        if (!hasGround && _context.physicsEngine) {
          ensureGroundPlane(world, _context.physicsEngine);
          _groundEnsured = true;
        }
      }
    } catch {
      // Fallback: attempt ensureGroundPlane unconditionally if detection failed
      try {
        if (_context.world && _context.physicsEngine) {
          ensureGroundPlane(_context.world, _context.physicsEngine);
          _groundEnsured = true;
        }
      } catch {
        /* swallow secondary failure */
      }
    }
    if (rows <= 0 || blocksPerRow <= 0) {
      return { success: true, entityCount: 0, message: "No blocks requested" };
    }
    let count = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < blocksPerRow; c++) {
        const x =
          (c - (blocksPerRow - 1) / 2) * spacing +
          (Math.random() * 2 - 1) * jitter;
        const y = r * spacing * 1.1 + 0.5;
        const z = (Math.random() * 2 - 1) * jitter;
        const creation = _context.ui?.createPhysicsObject?.({
          shape: "cube",
          size: { x: 1, y: 1, z: 1 },
          mass: 1,
          friction: 0.5,
          restitution: 0.1,
          position: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world: _context.world,
        });
        try {
          if (creation) {
            _context.graphics?.createPhysicsObject?.(
              creation.id,
              "cube",
              { x, y, z },
              { width: 1, height: 1, depth: 1 },
            );
          }
        } catch {
          /* ignore graphics failures */
        }
        count++;
      }
    }
    return { success: true, entityCount: count };
  }
}
