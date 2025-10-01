import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { EVT_RUNTIME_INPUT_COMMAND } from "@core/runtimeEvents";
import { System } from "@core/System";
import { World } from "@core/World";
import { PhysicsBody } from "../components/PhysicsBody";

export class InputSystem extends System {
  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
    // Subscribe to generic runtime-input-command events so UI can publish without direct coupling.
    this.eventBus.subscribe(EVT_RUNTIME_INPUT_COMMAND, (evt: { command: string }) => {
      if (evt && typeof evt.command === "string") {
        this.handleInput(evt.command);
      }
    });
  }

  // Unified Task 15 system contract: instance-owned execute() (even if inert per-frame)
  // Arrow so hasOwnProperty('execute') === true for conformity test.
  execute = (_entities: any[], _delta: number): void => {
    // Intentionally no-op: input is event-driven via handleInput().
  };

  handleInput(input: string): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      const physicsBody = entity.getComponent(PhysicsBody);
      if (physicsBody && physicsBody.rapierBody) {
        // Apply a simple impulse for now
        if (input === "moveForward") {
          physicsBody.rapierBody.applyImpulse({ x: 0, y: 0, z: -0.1 }, true);
        }
      }
    }
  }
}
