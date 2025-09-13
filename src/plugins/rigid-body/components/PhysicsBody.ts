export class PhysicsBody {
  constructor(
    public mass: number = 1,
    public friction: number = 0.5,
    public restitution: number = 0.1,
    public rapierBody?: any // Placeholder for Rapier's RigidBody
  ) {}
}
