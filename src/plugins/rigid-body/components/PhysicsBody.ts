export class PhysicsBody {
  constructor(
    public mass: number = 1,
    public friction: number = 0.5,
    public restitution: number = 0.1,
    public rapierBody?: any, // Placeholder for Rapier's RigidBody
    public linearDamping: number = 0,
    public angularDamping: number = 0,
  ) {
    // Basic validation aligned with planning constraints
    if (mass <= 0) throw new Error("PhysicsBody: mass must be > 0");
    if (friction < 0 || friction > 1)
      throw new Error("PhysicsBody: friction must be in [0,1]");
    if (restitution < 0 || restitution > 1)
      throw new Error("PhysicsBody: restitution must be in [0,1]");
    if (linearDamping < 0)
      throw new Error("PhysicsBody: linearDamping must be >= 0");
    if (angularDamping < 0)
      throw new Error("PhysicsBody: angularDamping must be >= 0");
  }
}
