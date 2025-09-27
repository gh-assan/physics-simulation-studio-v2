import { Entity } from "./Entity";

export class System {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  execute(entities: Entity[], delta: number): void {
    // Base system does nothing
  }
}
