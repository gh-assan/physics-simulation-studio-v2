
import { World } from '../../../../src/core/World';
import { System } from '../../../../src/core/System';
import { PhysicsBody } from '../components/PhysicsBody';

export class InputSystem extends System {
  constructor(private world: World) {
    super();
  }

  update(deltaTime: number): void {
    // This system doesn't have a continuous update logic based on delta time
    // Input is handled by the handleInput method
  }

  handleInput(input: string): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      const physicsBody = entity.getComponent(PhysicsBody);
      if (physicsBody && physicsBody.rapierBody) {
        // Apply a simple impulse for now
        if (input === 'moveForward') {
          physicsBody.rapierBody.applyImpulse({ x: 0, y: 0, z: -0.1 }, true);
        }
      }
    }
  }
}
