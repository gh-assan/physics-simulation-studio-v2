import { Entity } from "@core/Entity";
import { World } from "@core/World";
import { PhysicsBody } from "@plugins/rigid-body/components/PhysicsBody";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";

export interface RigidBodyParams {
  mass?: number;
  friction?: number;
  restitution?: number;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };
}

export function createRigidBodyEntity(
  world: World,
  params: RigidBodyParams,
): Entity {
  const entity = new Entity();
  const pos = params.position ?? { x: 0, y: 0, z: 0 };
  const rot = params.rotation ?? { x: 0, y: 0, z: 0, w: 1 };
  const mass = params.mass ?? 1.0;
  const friction = params.friction ?? 0.5;
  const restitution = params.restitution ?? 0.1;
  entity.addComponent(new Position(pos.x, pos.y, pos.z));
  entity.addComponent(new Rotation(rot.x, rot.y, rot.z, rot.w));
  entity.addComponent(new PhysicsBody(mass, friction, restitution));
  world.addEntity(entity);
  return entity;
}

export interface BatchParams extends RigidBodyParams {
  count: number;
  map?: (entity: Entity, index: number) => void;
}

export function createRigidBodiesBatch(
  world: World,
  params: BatchParams,
): Entity[] {
  const result: Entity[] = [];
  for (let i = 0; i < params.count; i++) {
    const e = createRigidBodyEntity(world, params);
    params.map?.(e, i);
    result.push(e);
  }
  return result;
}

export interface GridParams extends RigidBodyParams {
  x: number; // columns
  y: number; // rows
  z: number; // layers
  spacing?: number;
  baseMass?: number;
  massStep?: number; // optional additive mass step per X increment for deterministic variation
}

export function createRigidBodiesGrid(
  world: World,
  params: GridParams,
): Entity[] {
  const {
    x,
    y,
    z,
    spacing = 1,
    baseMass = params.mass ?? 1,
    massStep = 0,
  } = params;
  const entities: Entity[] = [];
  for (let ix = 0; ix < x; ix++) {
    for (let iy = 0; iy < y; iy++) {
      for (let iz = 0; iz < z; iz++) {
        const e = createRigidBodyEntity(world, {
          ...params,
          position: {
            x: ix * spacing,
            y: iy * spacing,
            z: iz * spacing,
          },
          mass: baseMass + ix * massStep,
        });
        entities.push(e);
      }
    }
  }
  return entities;
}
