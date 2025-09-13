
import { PhysicsEngine } from '@core/PhysicsEngine';
import { World } from '@core/World';
import { System } from '@core/System';

export class PhysicsSystem extends System {
  constructor(private physicsEngine: PhysicsEngine, private world: World) {
    super();
  }

  update(deltaTime: number): void {
    this.physicsEngine.step();
  }
}
