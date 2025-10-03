export class GravitationalBody {
  constructor(
    public affectedByGravity: boolean = true, // Responds to gravitational forces
    public exertsGravity: boolean = true, // Influences other bodies
    public physicsHandle?: any // Reference to engine body (like rapierBody)
  ) {
    // No validation needed for boolean flags and optional handle
  }
}
