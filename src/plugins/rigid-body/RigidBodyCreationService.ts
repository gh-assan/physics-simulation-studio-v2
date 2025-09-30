import { Entity } from "@core/Entity";
import { getLogger } from "@core/SharedLogger";
import RAPIER from "@dimforge/rapier3d-compat";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { IPhysicsEngine } from "@interfaces/IPhysicsEngine";
import { PhysicsCreationParamsBase } from "@interfaces/PhysicsCreationParams";
import { PhysicsBody } from "./components/PhysicsBody";
import { Position } from "./components/Position";
import { Rotation } from "./components/Rotation";
import { Shape } from "./components/Shape";
import { MASS_RANDOMIZE_FLAG, RIGID_BODY_DEFAULT_SEED, RIGID_BODY_MASS_MAX, RIGID_BODY_MASS_MIN } from "./improvements/config";
import { generateSingleMass } from "./improvements/massRandomizer";
import { buildColliderDesc } from "./shapeSupport";

/**
 * RigidBodyCreationService
 * -----------------------
 * Creates ECS entities for primitive physics shapes. When a PhysicsEngine
 * instance is provided (and initialized) we also create real Rapier bodies &
 * colliders and store the body reference on the PhysicsBody component. If the
 * engine is not yet initialized we gracefully fall back to component-only
 * creation (the Studio fallback integrator will still move objects until the
 * real pipeline is fully wired).
 */
export class RigidBodyCreationService implements IEntityCreationService {
  constructor(private physicsEngine?: IPhysicsEngine) {
    // no-op
  }
  getName(): string {
    return "RigidBodyEntityCreation";
  }
  supports(kind: string): boolean {
    return ["cube", "sphere", "cylinder"].includes(kind);
  }
  createPhysicsObject(params: PhysicsCreationParamsBase): Entity {
    const count = params.spawnCount === null || params.spawnCount === undefined ? 1 : params.spawnCount;
    if (count <= 0) throw new Error("RigidBodyCreation: spawnCount must be > 0");

    let first: Entity | null = null;
    for (let i = 0; i < count; i++) {
      const entity = new Entity();

      // Component instantiation (pure, may throw). We delay world insertion until Rapier body succeeds.
      const positionComp = new Position(params.position.x, params.position.y, params.position.z);
      const rotationComp = new Rotation(params.rotation.x, params.rotation.y, params.rotation.z, params.rotation.w);

      let shapeComp: Shape;
      switch (params.shape) {
        case "cube": {
          const size = params.size || { x: 1, y: 1, z: 1 };
          shapeComp = new Shape("cube", { size });
          break;
        }
        case "sphere": {
          if (params.radius === null || params.radius === undefined) throw new Error("RigidBodyCreation: sphere requires radius");
          shapeComp = new Shape("sphere", { radius: params.radius });
          break;
        }
        case "cylinder": {
          if (params.radius === null || params.radius === undefined || params.height === null || params.height === undefined) throw new Error("RigidBodyCreation: cylinder requires radius & height");
          shapeComp = new Shape("cylinder", {
            radius: params.radius,
            height: params.height,
          });
          break;
        }
        default:
          throw new Error(`RigidBodyCreation: unsupported shape kind ${(params as any).shape}`);
      }

      // Conditional random mass assignment (Task 17)
      let resolvedMass = params.mass;
      try {
        if (typeof process !== "undefined" && process?.env?.[MASS_RANDOMIZE_FLAG] === "1") {
          const globalIndex = ((RigidBodyCreationService as any)._rbMassCounter = ((RigidBodyCreationService as any)._rbMassCounter || 0) + 1);
          const seedBase = (typeof process !== "undefined" && process?.env?.RIGID_BODY_RNG_SEED) || RIGID_BODY_DEFAULT_SEED;
          // derive per-entity seed to keep order sensitivity explicit
          const derivedSeed = `${seedBase}:${globalIndex}`;
          resolvedMass = generateSingleMass(derivedSeed, RIGID_BODY_MASS_MIN, RIGID_BODY_MASS_MAX, 3);
        }
      } catch {
        /* fallback silently keeps provided mass */
      }

      const physicsBodyComp = new PhysicsBody(resolvedMass, params.friction, params.restitution, undefined, params.linearDamping ?? 0, params.angularDamping ?? 0);

      // Attempt real Rapier body + collider creation only if PhysicsEngine is supplied & initialized.
      if (this.physicsEngine?.isInitialized()) {
        try {
          const rapierWorld = this.physicsEngine.getWorldHandle() as any; // Cast needed for plugin-specific world access
          const rbDesc = RAPIER.RigidBodyDesc.dynamic();
          rbDesc.setTranslation(positionComp.x, positionComp.y, positionComp.z);
          const body = rapierWorld.createRigidBody(rbDesc);
          try {
            // Adjust starting translation minimally if at exact integral y that could remain static due to sleep
            const t = body.translation?.();
            if (t && Math.abs(t.y % 1) < 0.00001) {
              // Nudge upward a tiny epsilon so gravity integration produces a visible delta
              body.setTranslation({ x: t.x, y: t.y + 0.0005, z: t.z }, true);
            }
          } catch {
            /* ignore translation adjustment issues */
          }

          // Collider selection derived from shape (centralized helper)
          const colliderDesc = buildColliderDesc(shapeComp);
          if (colliderDesc) {
            colliderDesc.setFriction(params.friction);
            colliderDesc.setRestitution(params.restitution);
            rapierWorld.createCollider(colliderDesc, body);
          }
          try {
            // Ensure body is awake and will begin integrating under gravity immediately (prevents initial sleep state)
            (body as any).wakeUp?.();
            // Nudge body with an infinitesimal velocity so engines that require a change to exit sleep will move
            if ((body as any).setLinvel) {
              // Provide a small initial downward velocity so early frames show motion prior to accumulation
              (body as any).setLinvel({ x: 0, y: -0.05, z: 0 }, true);
            }
            // Explicit gravity scale reinforcement (some environments may default to 1 already)
            if ((body as any).setGravityScale) {
              (body as any).setGravityScale(1, true);
            }
          } catch {
            /* non-fatal body wake adjustments */
          }
          physicsBodyComp.rapierBody = body;
        } catch (e) {
          getLogger().warn?.("RigidBodyCreation: real Rapier body creation failed; continuing with fallback-only entity", e);
        }
      }

      // Attach components and add to world now that creation succeeded
      entity.addComponent(positionComp);
      entity.addComponent(rotationComp);
      entity.addComponent(shapeComp!);
      entity.addComponent(physicsBodyComp);

      params.world.addEntity(entity);
      if (!first) first = entity;
    }
    return first!;
  }

  /**
   * Task24: UI decoupling – interpret raw parameter panel state and perform shape-specific creation.
   * Mirrors prior logic from UIManager.spawnFromCurrentState (shape branching, count loop, parameter parsing).
   */
  createFromUIState(state: Record<string, any>, world: import("@core/World").World): void {
    try {
      const shape = state.shape || "cube";
      // Parse size JSON if available
      let size: any = undefined;
      if (typeof state.size === "string") {
        try {
          size = JSON.parse(state.size);
        } catch {
          /* ignore size parse */
        }
      }
      // (Potential future) parse initialVelocity; currently ignored here to avoid unused branches
      const count = Math.min(Math.max(1, state.spawnCount || 1), 500);
      for (let i = 0; i < count; i++) {
        const common = {
          mass: state.mass ?? 1,
          friction: state.friction ?? 0.5,
          restitution: state.restitution ?? 0.1,
          position: { x: 0, y: 3 + i * 1.2, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          world,
          linearDamping: state.linearDamping,
          angularDamping: state.angularDamping,
          spawnCount: 1,
          size,
        } as any;
        if (shape === "sphere") {
          this.createPhysicsObject({ shape, radius: state.radius ?? 0.5, ...common });
        } else if (shape === "cylinder") {
          this.createPhysicsObject({ shape, radius: state.radius ?? 0.5, height: state.height ?? 1, ...common });
        } else {
          this.createPhysicsObject({ shape, ...common });
        }
      }
    } catch {
      /* swallow UI-derived spawn errors */
    }
  }
}
