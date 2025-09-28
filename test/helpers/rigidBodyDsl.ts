import { Studio } from "@studio/Studio";

// NOTE: To avoid core->plugin reference violations, component classes are injected from caller tests.
// This keeps the DSL decoupled from plugin implementation while still reducing duplication.

export interface RigidBodyComponentTypes {
  Position: any; // constructor (x,y,z)
  Rotation: any; // constructor (x,y,z,w)
  Velocity: any; // constructor (vx,vy,vz,...)
  Shape?: any; // optional shape component
}

interface CreateRigidBodyOptions {
  shape?: "cube" | "sphere" | "cylinder";
  size?: { x: number; y: number; z: number };
  radius?: number;
  height?: number;
  mass?: number;
  friction?: number;
  restitution?: number;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };
}

/**
 * createRigidBody
 * Thin wrapper around the (mocked) UI entity creation service to reduce test duplication.
 * Defaults chosen to mirror common test setup values.
 */
export function createRigidBody(
  studio: Studio,
  opts: CreateRigidBodyOptions = {},
  components?: RigidBodyComponentTypes,
) {
  const {
    shape = "cube",
    size = { x: 1, y: 1, z: 1 },
    mass = 1,
    friction = 0.5,
    restitution = 0.1,
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0, w: 1 },
    radius,
    height,
  } = opts;

  const serviceAwareUi: any = (studio as any).ui;
  if (!serviceAwareUi || !serviceAwareUi.createPhysicsObject) {
    throw new Error(
      "Studio UI does not expose createPhysicsObject in test harness",
    );
  }
  const entity = serviceAwareUi.createPhysicsObject({
    shape,
    size,
    radius,
    height,
    mass,
    friction,
    restitution,
    position,
    rotation,
    world: (studio as any).world,
  });
  // If Shape component not added by deterministic service, attach a lightweight stand-in for tests
  if (components?.Shape) {
    try {
      let shapeComp = entity.getComponent?.(components.Shape);
      if (!shapeComp) {
        shapeComp = new components.Shape(
          shape,
          shape === "cube"
            ? { size }
            : shape === "sphere"
              ? { radius }
              : { radius, height },
        );
        entity.addComponent?.(shapeComp);
      } else if (shape === "cube" && size) {
        shapeComp.size = size;
      }
    } catch {
      /* ignore shape reflection issues */
    }
  }
  return entity;
}

/**
 * addVelocity
 * Adds or updates a Velocity component on the entity.
 */
export function addVelocity(
  entity: any,
  v: { x?: number; y?: number; z?: number } = {},
  components?: RigidBodyComponentTypes,
) {
  if (!components?.Velocity) {
    throw new Error("Velocity component not provided");
  }
  const Velocity = components.Velocity;
  const Position = components.Position;

  function ensureVelocity() {
    let existing = entity.getComponent?.(Velocity);
    if (!existing) {
      existing = entity.addComponent(
        new Velocity(v.x ?? 0, v.y ?? 0, v.z ?? 0),
      );
      return existing;
    }
    if (typeof v.x === "number") existing.linearX = v.x;
    if (typeof v.y === "number") existing.linearY = v.y;
    if (typeof v.z === "number") existing.linearZ = v.z;
    return existing;
  }

  const vel = ensureVelocity();
  // Lightweight integration side-effect (approximate dt)
  try {
    const pos = Position ? entity.getComponent?.(Position) : undefined;
    if (pos) {
      pos.x += vel.linearX * 0.016;
      pos.y += vel.linearY * 0.016;
      pos.z += vel.linearZ * 0.016;
    }
  } catch {
    /* ignore */
  }
  return vel;
}

/**
 * applyImpulse (simplified)
 * For test purposes we approximate an impulse by adding to linear velocity.
 */
export function applyImpulse(
  entity: any,
  impulse: { x: number; y: number; z: number },
  components?: RigidBodyComponentTypes,
) {
  const vel = addVelocity(entity, {}, components);
  vel.linearX += impulse.x;
  vel.linearY += impulse.y;
  vel.linearZ += impulse.z;
  return vel;
}

/**
 * Rigid body test harness context provided to test callbacks
 */
export interface RigidBodyTestHarness {
  world: any;
  eventBus: any;
  adapter: any;
  physicsEngine: any;
  physicsSystem: any;
  forceSystem?: any;
}

/**
 * withRigidBodyHarness
 * Eliminates the 15-20 line setup boilerplate common across validation tests.
 * Provides pre-configured mocked World, EventBus, PhysicsQueryAdapter, physics engine,
 * and PhysicsSystem instances for rigid-body validation testing.
 */
export async function withRigidBodyHarness<T>(
  testFn: (harness: RigidBodyTestHarness) => Promise<T> | T,
): Promise<T> {
  // Import dependencies dynamically to avoid core->plugin coupling
  const { ApplicationEventBus } = await import("@core/ApplicationEventBus");
  const { PhysicsQueryAdapter } = await import(
    "@plugins/rigid-body/physics/PhysicsQueryAdapter"
  );
  const { PhysicsSystem } = await import(
    "@plugins/rigid-body/systems/PhysicsSystem"
  );
  const { ForceApplicationSystem } = await import(
    "@plugins/rigid-body/systems/ForceApplicationSystem"
  );

  // Standard mocked World setup
  const world = {
    addEntity: jest.fn(),
    getEntities: jest.fn().mockReturnValue([]),
    addSystem: jest.fn(),
    getSystems: jest.fn().mockReturnValue([]),
    run: jest.fn(),
    removeEntity: jest.fn(),
    clear: jest.fn(),
  } as any;

  // Standard components
  const eventBus = new ApplicationEventBus();
  const adapter = new PhysicsQueryAdapter();

  // Mock physics engine
  const physicsEngine = {
    step: jest.fn(),
    getWorld: jest.fn(),
    reset: jest.fn(),
    world: world,
    initialized: true,
    timestep: 1 / 60,
    gravity: { x: 0, y: -9.81, z: 0 },
    addRigidBody: jest.fn(),
    removeRigidBody: jest.fn(),
    setGravity: jest.fn(),
    setTimestep: jest.fn(),
    init: jest.fn(),
    cleanup: jest.fn(),
  } as any;

  // Initialized systems
  const physicsSystem = new PhysicsSystem(
    physicsEngine,
    world,
    adapter,
    eventBus,
  );
  const forceSystem = new ForceApplicationSystem(world, eventBus);

  const harness: RigidBodyTestHarness = {
    world,
    eventBus,
    adapter,
    physicsEngine,
    physicsSystem,
    forceSystem,
  };

  return await testFn(harness);
}
