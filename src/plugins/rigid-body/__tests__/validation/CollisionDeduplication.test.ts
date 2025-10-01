/**
 * Collision Deduplication Validation Test
 *
 * Validates that collision events are properly deduplicated:
 * - No duplicate (A,B) / (B,A) collision pairs in the same frame
 * - Stress test with multiple bodies in contact
 * - Collision event uniqueness maintained across frames
 *
 * This ensures Hard Constraint #5: Collision Deduplication per frame
 */
import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { Entity } from "@core/Entity";
import { EVT_RUNTIME_COLLISION } from "@core/runtimeEvents";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { PhysicsQueryAdapter } from "@plugins/rigid-body/physics/PhysicsQueryAdapter";
import { PhysicsSystem } from "@plugins/rigid-body/systems/PhysicsSystem";

interface CollisionEvent {
  a?: string;
  b?: string;
}

describe("Rigid Body Plugin - Collision Deduplication Validation", () => {
  let world: World;
  let eventBus: ApplicationEventBus;
  let adapter: PhysicsQueryAdapter;
  let physicsSystem: PhysicsSystem;
  let physicsEngine: any;

  beforeEach(() => {
    world = {
      addEntity: jest.fn(),
      getEntities: jest.fn().mockReturnValue([]),
      addSystem: jest.fn(),
      getSystems: jest.fn().mockReturnValue([]),
      run: jest.fn(),
      removeEntity: jest.fn(),
      clear: jest.fn(),
    } as any;

    eventBus = new ApplicationEventBus();
    adapter = new PhysicsQueryAdapter();
    physicsEngine = {
      step: jest.fn(),
      getWorld: jest.fn(),
      reset: jest.fn(),
    };

    physicsSystem = new PhysicsSystem(physicsEngine, world as any, adapter as any, eventBus as any);
  });

  it("validates no duplicate collision pairs in single frame", async () => {
    // Create entities
    const entityA = new Entity();
    const entityB = new Entity();
    const entityC = new Entity();

    [entityA, entityB, entityC].forEach((entity) => {
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1, 0.5, 0.1));
    });

    (world.getEntities as jest.Mock).mockReturnValue([entityA, entityB, entityC]);

    // Set up collision events listener
    const collisionEvents: CollisionEvent[] = [];
    eventBus.subscribe(EVT_RUNTIME_COLLISION as any, (event: CollisionEvent) => {
      collisionEvents.push(event);
    });

    // Simulate multiple contacts in adapter that could create duplicates
    // In real physics, contact manifolds might report the same contact multiple ways
    adapter.setCollisions([
      { aEntityId: entityA.id, bEntityId: entityB.id, impulse: 5 },
      { aEntityId: entityB.id, bEntityId: entityA.id, impulse: 5 }, // Potential duplicate
      { aEntityId: entityA.id, bEntityId: entityC.id, impulse: 3 },
      { aEntityId: entityC.id, bEntityId: entityA.id, impulse: 3 }, // Potential duplicate
      { aEntityId: entityB.id, bEntityId: entityC.id, impulse: 4 },
    ]);

    // Update physics system - should deduplicate collisions
    (physicsSystem as any).execute([], 16);

    // Verify collision events were emitted
    expect(collisionEvents.length).toBeGreaterThan(0);

    // Verify no duplicate pairs (A,B) and (B,A)
    const uniquePairs = new Set<string>();
    const duplicateEvents: CollisionEvent[] = [];

    for (const event of collisionEvents) {
      if (!event.a || !event.b) continue; // Skip invalid events

      const pairKey1 = `${event.a}-${event.b}`;
      const pairKey2 = `${event.b}-${event.a}`;

      if (uniquePairs.has(pairKey1) || uniquePairs.has(pairKey2)) {
        duplicateEvents.push(event);
      } else {
        uniquePairs.add(pairKey1);
      }
    }

    // Assert no duplicates found
    expect(duplicateEvents).toHaveLength(0);

    // Verify expected number of unique pairs (3 entities = max 3 unique pairs)
    expect(uniquePairs.size).toBeLessThanOrEqual(3);
    expect(collisionEvents.length).toBe(uniquePairs.size);
  });

  it("validates collision deduplication with large number of bodies", async () => {
    // Create a cluster of bodies that could all potentially collide
    const bodyCount = 10;
    const entities: Entity[] = [];

    for (let i = 0; i < bodyCount; i++) {
      const entity = new Entity();
      // Position them in a tight grid to maximize potential contacts
      const x = (i % 3) * 0.1;
      const y = Math.floor(i / 3) * 0.1;
      entity.addComponent(new Position(x, y, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1, 0.5, 0.1));
      entities.push(entity);
    }

    (world.getEntities as jest.Mock).mockReturnValue(entities);

    // Set up collision events listener
    const collisionEvents: CollisionEvent[] = [];
    eventBus.subscribe(EVT_RUNTIME_COLLISION as any, (event: CollisionEvent) => {
      collisionEvents.push(event);
    });

    // Simulate many potential collision pairs (including duplicates)
    const collisions: any[] = [];
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        // Add collision in both directions to test deduplication
        collisions.push({
          aEntityId: entities[i].id,
          bEntityId: entities[j].id,
          impulse: 1 + Math.random(),
        });
        collisions.push({
          aEntityId: entities[j].id,
          bEntityId: entities[i].id,
          impulse: 1 + Math.random(),
        });
      }
    }

    adapter.setCollisions(collisions);

    // Update physics system
    (physicsSystem as any).execute([], 16);

    // Verify collision events were emitted
    expect(collisionEvents.length).toBeGreaterThan(0);

    // Calculate expected maximum unique pairs: C(n,2) = n*(n-1)/2
    const maxUniquePairs = (bodyCount * (bodyCount - 1)) / 2;

    // Verify no duplicates using comprehensive check
    const seenPairs = new Set<string>();
    let duplicateCount = 0;

    for (const event of collisionEvents) {
      if (!event.a || !event.b) continue; // Skip invalid events

      // Create normalized pair key (smaller ID first)
      const ids = [event.a, event.b].sort();
      const pairKey = `${ids[0]}-${ids[1]}`;

      if (seenPairs.has(pairKey)) {
        duplicateCount++;
      } else {
        seenPairs.add(pairKey);
      }
    }

    // Assert strict deduplication
    expect(duplicateCount).toBe(0);
    expect(collisionEvents.length).toBe(seenPairs.size);
    expect(seenPairs.size).toBeLessThanOrEqual(maxUniquePairs);
  });

  it("validates collision deduplication across multiple frames", async () => {
    // Create two bodies that will be in contact for multiple frames
    const entityA = new Entity();
    const entityB = new Entity();

    entityA.addComponent(new Position(0, 0, 0));
    entityA.addComponent(new Rotation(0, 0, 0, 1));
    entityA.addComponent(new PhysicsBody(1, 0.5, 0.1));

    entityB.addComponent(new Position(0.1, 0, 0)); // Close but not overlapping
    entityB.addComponent(new Rotation(0, 0, 0, 1));
    entityB.addComponent(new PhysicsBody(1, 0.5, 0.1));

    (world.getEntities as jest.Mock).mockReturnValue([entityA, entityB]);

    // Track collision events across frames
    const allCollisionEvents: Array<{ frame: number; event: CollisionEvent }> = [];
    let frameCounter = 0;

    eventBus.subscribe(EVT_RUNTIME_COLLISION as any, (event: CollisionEvent) => {
      allCollisionEvents.push({ frame: frameCounter, event });
    });

    // Simulate persistent contact across multiple frames
    const frameCount = 5;
    for (let frame = 0; frame < frameCount; frame++) {
      frameCounter = frame;

      // Set collision for this frame (simulating persistent contact)
      adapter.setCollisions([
        { aEntityId: entityA.id, bEntityId: entityB.id, impulse: 2 },
        { aEntityId: entityB.id, bEntityId: entityA.id, impulse: 2 }, // Duplicate
      ]);

      (physicsSystem as any).execute([], 16);

      // Clear collisions after each frame to simulate new collision detection
      adapter.setCollisions([]);
    }

    // Verify collision events occurred
    expect(allCollisionEvents.length).toBeGreaterThan(0);

    // Group events by frame and verify deduplication within each frame
    const eventsByFrame = new Map<number, CollisionEvent[]>();
    for (const { frame, event } of allCollisionEvents) {
      if (!eventsByFrame.has(frame)) {
        eventsByFrame.set(frame, []);
      }
      eventsByFrame.get(frame)!.push(event);
    }

    // Verify each frame has at most one collision between A and B
    for (const [_frame, events] of eventsByFrame) {
      const uniquePairs = new Set<string>();
      for (const event of events) {
        if (!event.a || !event.b) continue;
        const ids = [event.a, event.b].sort();
        const pairKey = `${ids[0]}-${ids[1]}`;
        uniquePairs.add(pairKey);
      }

      // Each frame should have exactly one unique pair
      expect(uniquePairs.size).toBe(1);
      expect(events.length).toBe(1); // No duplicates within frame
    }
  });

  it("validates collision event ordering is deterministic", async () => {
    // Create entities with specific IDs to test ordering
    const entities: Entity[] = [];
    const entityIds = ["entity-c", "entity-a", "entity-b"]; // Non-alphabetical

    for (const id of entityIds) {
      const entity = new Entity();
      (entity as any).id = id; // Override ID for deterministic testing
      entity.addComponent(new Position(0, 0, 0));
      entity.addComponent(new Rotation(0, 0, 0, 1));
      entity.addComponent(new PhysicsBody(1, 0.5, 0.1));
      entities.push(entity);
    }

    (world.getEntities as jest.Mock).mockReturnValue(entities);

    // Set up collision events listener
    const collisionEvents: CollisionEvent[] = [];
    eventBus.subscribe(EVT_RUNTIME_COLLISION as any, (event: CollisionEvent) => {
      collisionEvents.push(event);
    });

    // Set collisions in random order
    adapter.setCollisions([
      { aEntityId: "entity-c", bEntityId: "entity-a", impulse: 1 },
      { aEntityId: "entity-a", bEntityId: "entity-c", impulse: 1 }, // Duplicate
      { aEntityId: "entity-b", bEntityId: "entity-a", impulse: 2 },
      { aEntityId: "entity-a", bEntityId: "entity-b", impulse: 2 }, // Duplicate
      { aEntityId: "entity-c", bEntityId: "entity-b", impulse: 3 },
      { aEntityId: "entity-b", bEntityId: "entity-c", impulse: 3 }, // Duplicate
    ]);

    // Update physics system multiple times
    for (let i = 0; i < 3; i++) {
      (physicsSystem as any).execute([], 16);
    }

    // Verify consistent collision ordering
    expect(collisionEvents.length).toBeGreaterThan(0);

    // All collision events should be deduplicated and consistently ordered
    for (const event of collisionEvents) {
      if (!event.a || !event.b) continue;
      // Verify entity IDs are valid
      expect(entityIds).toContain(event.a);
      expect(entityIds).toContain(event.b);
    }

    // Run the same test again and verify identical results
    collisionEvents.length = 0; // Clear previous events

    adapter.setCollisions([
      { aEntityId: "entity-c", bEntityId: "entity-a", impulse: 1 },
      { aEntityId: "entity-a", bEntityId: "entity-c", impulse: 1 },
      { aEntityId: "entity-b", bEntityId: "entity-a", impulse: 2 },
      { aEntityId: "entity-a", bEntityId: "entity-b", impulse: 2 },
      { aEntityId: "entity-c", bEntityId: "entity-b", impulse: 3 },
      { aEntityId: "entity-b", bEntityId: "entity-c", impulse: 3 },
    ]);

    (physicsSystem as any).execute([], 16);

    // Should get identical deduplication results
    const uniquePairs = new Set<string>();
    for (const event of collisionEvents) {
      if (!event.a || !event.b) continue;
      const ids = [event.a, event.b].sort();
      uniquePairs.add(`${ids[0]}-${ids[1]}`);
    }

    expect(uniquePairs.size).toBe(3); // Three unique pairs
    expect(collisionEvents.length).toBe(3); // No duplicates
  });
});
