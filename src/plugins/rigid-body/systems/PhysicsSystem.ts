
import { PhysicsEngine } from '../../../../src/core/PhysicsEngine';
import { World } from '../../../../src/core/World';
import { System } from '../../../../src/core/System';

export class PhysicsSystem extends System {
  constructor(private physicsEngine: PhysicsEngine, private world: World) {
    super();
  }

  update(deltaTime: number): void {
    this.physicsEngine.step();
  }
}
