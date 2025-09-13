import { UIManager } from '@core/UIManager';
import { World } from '@core/World';
import { Entity } from '@core/Entity';
import { Position } from '@plugins/rigid-body/components/Position';
import { Rotation } from '@plugins/rigid-body/components/Rotation';
import { PhysicsBody } from '@plugins/rigid-body/components/PhysicsBody';

jest.mock('@core/World');

describe('Object Creation UI', () => {
  it('creates an entity with specified shape and physics params when spawn is triggered', () => {
    const ui = new UIManager();
    const world = new World() as jest.Mocked<World>;
    const entities: Entity[] = [];
    (world.addEntity as any).mockImplementation((e: Entity) => entities.push(e));

    // Simulate object creation API (to be implemented)
    // We'll expect a function like createObject({type, size, mass})
    expect((ui as any).createPhysicsObject).toBeDefined();

    (ui as any).createPhysicsObject({
      shape: 'cube',
      size: { width: 2, height: 1, depth: 1 },
      mass: 5,
      friction: 0.3,
      restitution: 0.2,
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      world
    });

    expect(entities.length).toBe(1);
    const created = entities[0];
    const pos = created.getComponent(Position);
    const rot = created.getComponent(Rotation);
    const body = created.getComponent(PhysicsBody);
    expect(pos).toBeDefined();
    expect(pos?.x).toBe(1);
    expect(body?.mass).toBe(5);
  });
});
