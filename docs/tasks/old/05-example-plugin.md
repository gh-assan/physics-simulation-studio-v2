# Phase 5: Example Plugin - Rigid Body (TDD)

This phase involves creating the first fully functional simulation plugin to validate the architecture.

- [ ] **Plugin Structure:**
  - [ ] Create the directory `src/plugins/rigid-body`.
  - [ ] Add a `plugin.json` manifest file.

- [ ] **Components (TDD):**
  - [ ] Define and implement components for a rigid body (e.g., `Position`, `Rotation`, `Velocity`, `PhysicsBody`).

- [ ] **Systems (TDD):**
  - [ ] Implement a `PhysicsSystem` that updates the physics world.
  - [ ] Implement a system to apply user inputs (e.g., forces) to bodies.

- [ ] **Parameter Schema:**
  - [ ] Create the `parameterSchema.ts` file for the rigid body plugin.
  - [ ] Define parameters for properties like mass, friction, and restitution.

- [ ] **Renderer (TDD):**
  - [ ] Create a `RigidBodyRenderer` that implements `IRenderer`.
  - [ ] Write tests for the renderer (using a mock graphics manager).
  - [ ] Implement the logic to draw the rigid bodies (e.g., as cubes or spheres) in the scene based on their component data.

- [ ] **Registration:**
  - [ ] Ensure the plugin's main class implements `ISimulationPlugin`.
  - [ ] Provide the components, systems, and schema to the core application.
