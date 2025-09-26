import { Studio } from '@studio/Studio';
import { PhysicsBody } from '../../components/PhysicsBody';

/**
 * Task 18: Tower Cleared Event Test
 *
 * Test that tower-cleared event is emitted with correct payload count
 * when reset occurs and count > 0.
 *
 * Expected behavior:
 * - When buildTower() resets and removes existing entities, emit 'tower-cleared' event
 * - Event payload should contain the count of removed rigid bodies
 * - No event should be emitted if no entities were removed
 */
describe('TowerClearedEvent', () => {
  let studio: Studio;

  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
  });

  afterEach(() => {
    studio.pause();
  });

  it('should emit tower-cleared event with correct count when clearing existing tower', () => {
    const events: any[] = [];
    studio.eventBus.subscribe('tower-cleared', (payload: any) => {
      events.push(payload);
    });

    // Build first tower: 2x2 = 4 blocks
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });

    // Verify first tower was created but no cleared event yet
    let entities = studio.world.getEntities();
    let rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(4);
    expect(events.length).toBe(0); // No cleared event for first build

    // Build second tower: 1x3 = 3 blocks (should clear first tower)
    studio.buildTower({ rows: 1, blocksPerRow: 3, spacing: 1.2 });

    // Should have emitted tower-cleared event with count 4
    expect(events.length).toBe(1);
    expect(events[0]).toEqual({ count: 4 });

    // Verify second tower is now present
    entities = studio.world.getEntities();
    rigidBodyEntities = entities.filter(entity => {
      const physicsBody = entity.getComponent(PhysicsBody) as any;
      return physicsBody && physicsBody.mass !== Infinity;
    });

    expect(rigidBodyEntities.length).toBe(3);
  });

  it('should not emit tower-cleared event when no entities exist to clear', () => {
    const events: any[] = [];
    studio.eventBus.subscribe('tower-cleared', (payload: any) => {
      events.push(payload);
    });

    // Build tower on empty world (no entities to clear)
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    // Should not emit cleared event since there was nothing to clear
    expect(events.length).toBe(0);
  });

  it('should not emit tower-cleared event when reset is false', () => {
    const events: any[] = [];
    studio.eventBus.subscribe('tower-cleared', (payload: any) => {
      events.push(payload);
    });

    // Build first tower
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    // Build second tower with reset=false (should not clear)
    (studio as any).buildTower({ rows: 1, blocksPerRow: 1, spacing: 1.2 }, { reset: false });

    // Should not emit cleared event since reset was false
    expect(events.length).toBe(0);
  });

  it('should emit tower-cleared event multiple times with correct counts', () => {
    const events: any[] = [];
    studio.eventBus.subscribe('tower-cleared', (payload: any) => {
      events.push(payload);
    });

    // Build first tower: 1x1 = 1 block
    studio.buildTower({ rows: 1, blocksPerRow: 1, spacing: 1.2 });
    expect(events.length).toBe(0); // No clear event for first build

    // Build second tower: 2x2 = 4 blocks (clears 1 block)
    studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.2 });
    expect(events.length).toBe(1);
    expect(events[0]).toEqual({ count: 1 });

    // Build third tower: 1x5 = 5 blocks (clears 4 blocks)
    studio.buildTower({ rows: 1, blocksPerRow: 5, spacing: 1.2 });
    expect(events.length).toBe(2);
    expect(events[1]).toEqual({ count: 4 });

    // Build fourth tower: 3x1 = 3 blocks (clears 5 blocks)
    studio.buildTower({ rows: 3, blocksPerRow: 1, spacing: 1.2 });
    expect(events.length).toBe(3);
    expect(events[2]).toEqual({ count: 5 });
  });

  it('should emit tower-cleared event before demo-scene-built event', () => {
    const eventOrder: string[] = [];

    studio.eventBus.subscribe('tower-cleared', () => {
      eventOrder.push('tower-cleared');
    });

    studio.eventBus.subscribe('demo-scene-built', () => {
      eventOrder.push('demo-scene-built');
    });

    // Build first tower
    studio.buildTower({ rows: 1, blocksPerRow: 2, spacing: 1.2 });

    // Build second tower (should trigger both events)
    studio.buildTower({ rows: 1, blocksPerRow: 1, spacing: 1.2 });

    // Events should be in correct order: cleared first, then built
    expect(eventOrder).toEqual(['demo-scene-built', 'tower-cleared', 'demo-scene-built']);
  });
});

