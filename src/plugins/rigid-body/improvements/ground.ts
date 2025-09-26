import { Entity } from '@core/Entity';
import { World } from '@core/World';
import { Position } from '../components/Position';
import { Rotation } from '../components/Rotation';
import { Shape } from '../components/Shape';
import { PhysicsBody } from '../components/PhysicsBody';

/**
 * ensureGroundPlane
 * Creates a single static-like ground entity if one does not already exist.
 * Criteria: Position.y ~ 0 AND (mass === Infinity OR isStatic flag) counts as existing.
 */
export function ensureGroundPlane(world: World): void {
  const existing = world.getEntities().find(e => {
    const pos = e.getComponent(Position as any) as Position | undefined;
    const body = e.getComponent(PhysicsBody as any) as PhysicsBody | undefined;
    return pos && Math.abs(pos.y) < 0.0001 && body && (body.mass === Infinity || (body as any).isStatic);
  });
  if (existing) return;

  const ground = new Entity();
  // Tag for renderer exclusion logic
  (ground as any).__rbGround = true;
  ground.addComponent(new Position(0, 0, 0));
  ground.addComponent(new Rotation(0, 0, 0, 1));
  ground.addComponent(new Shape('cube', { size: { x: 200, y: 2, z: 200 } }));
  const pb = new PhysicsBody(Infinity, 0.7, 0.1);
  (pb as any).isStatic = true; // marker used only by tests / logic guards
  ground.addComponent(pb);
  world.addEntity(ground);
}
