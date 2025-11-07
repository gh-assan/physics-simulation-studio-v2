# Task 40 – Flag Simulation Plugin (Pole + Cloth) Planning

**Status**: 📋 Planning  
**Owner**: GitHub Copilot  
**Target Branch**: `flag-sim`  
**Document Date**: 2025-11-07  
**Breaking Change**: ❌ NO (Additive)  
**Risk Level**: 🟡 MEDIUM (Real-time deformable mesh + constraints)  

---

## 🎯 Executive Summary
Implement a new Flag Simulation Plugin leveraging `BaseSimulationPlugin` to render and simulate a flag (cloth) attached to a pole. Focus: physically plausible movement (wind + gravity), stable constraints, performant rendering, deterministic color assignment, and extensible parameter schema.

**Core Outcomes**:
- Procedural generation of pole + cloth mesh
- Cloth physics via mass-spring lattice (structural + shear + optional bend constraints)
- Wind force field + gravity integration
- Stable integration step with optional Verlet or semi-implicit Euler
- Renderer with vertex color updates & optional normals recomputation
- Control panel for wind, material, resolution, and visualization toggles
- Deterministic color strategy (per vertex or patch) ensuring reproducible results regardless of creation order

**Why Now**:
- Demonstrates deformable-body architecture not covered by rigid-body or solar-system plugins
- Exercises extensibility of `BaseSimulationPlugin` for more advanced runtime loops
- Provides groundwork for future cloth, soft-body, and fluid plugins

**Effort Estimate**: ~4-5 days (design, tests-first, incremental systems)

---

## 🗺️ Scope

### In-Scope (Phase 1)
- Flag + pole generation (geometry + ECS entity creation)
- Cloth lattice initialization (point masses + constraints graph)
- Physics update system (constraints solve + integration)
- Wind + gravity force application system
- Basic renderer (positions → mesh vertex buffer update)
- Parameter schema (resolution, wind speed/variation, stiffness, damping)
- Deterministic color assignment (striping or gradient) independent of spawn order
- Runtime scheduler registration (cloth tick) via `onSetupComplete`
- Cleanup: release buffers, remove entities

### Deferred (Phase 2+ / Separate Tasks)
- Self-collision handling
- GPU compute pass for constraint solving
- Advanced shaders (normal mapping, ripple amplification)
- Tear mechanics (breaking constraints under strain)
- Material anisotropy

---

## 🎨 Visual & Structural Design

### Geometry
- Pole: single vertical cylinder (configurable height & radius)
- Cloth: grid (widthSegments x heightSegments) mapped to rectangular mesh
- Top-left & top-right vertices pinned (attach to pole via offset)
- Option: multiple attachment points along one edge (improves stability)

### Data Model
```
Entity: FlagRoot
  Components: Transform, ClothMetadata, RenderableMeshRef
Entity: Pole
  Components: Transform, RenderableMeshRef, StaticTag
Entity: ClothVertex[i]
  Components: Position, Velocity, Mass, PinnedFlag(optional), AccumulatorForce
Constraints: Stored in ClothConstraintGraph service (structural/shear/bend arrays)
Renderer: FlagClothRenderer (updates shared BufferGeometry)
```

### Color Determinism Strategy
- Color palette generated from stable hashing of vertex (grid coordinates) not creation order.
- `color = palette[ (xIndex * PRIME1 + yIndex * PRIME2) % palette.length ]`
- Optional: alternating horizontal stripes or gradient by yIndex.
- Store assigned color in vertex userData only for debugging; rendering uses single typed array.

---

## ⚙️ Parameter Schema (Preliminary)
```typescript
export const flagSimulationParameterSchema: IParameterSchema = {
  width: { type: "number", label: "Flag Width", min: 0.5, max: 20, step: 0.5, default: 5, group: "geometry" },
  height: { type: "number", label: "Flag Height", min: 0.5, max: 20, step: 0.5, default: 3, group: "geometry" },
  segmentsX: { type: "number", label: "Width Segments", min: 4, max: 100, step: 1, default: 30, group: "resolution" },
  segmentsY: { type: "number", label: "Height Segments", min: 4, max: 100, step: 1, default: 20, group: "resolution" },
  mass: { type: "number", label: "Vertex Mass", min: 0.01, max: 5, step: 0.01, default: 0.1, group: "material" },
  stiffnessStructural: { type: "number", label: "Structural Stiffness", min: 10, max: 5000, step: 10, default: 800, group: "constraints" },
  stiffnessShear: { type: "number", label: "Shear Stiffness", min: 10, max: 5000, step: 10, default: 600, group: "constraints" },
  stiffnessBend: { type: "number", label: "Bend Stiffness", min: 10, max: 5000, step: 10, default: 300, group: "constraints" },
  damping: { type: "number", label: "Damping", min: 0, max: 5, step: 0.01, default: 0.02, group: "material" },
  windSpeed: { type: "number", label: "Wind Speed", min: 0, max: 50, step: 0.1, default: 5, group: "wind" },
  windVariation: { type: "number", label: "Wind Gust Variation", min: 0, max: 1, step: 0.01, default: 0.3, group: "wind" },
  gravityScale: { type: "number", label: "Gravity Scale", min: 0, max: 5, step: 0.1, default: 1, group: "physics" },
  integrator: { type: "select", label: "Integrator", options: ["semi-implicit", "verlet"], default: "semi-implicit", group: "physics" },
  iterations: { type: "number", label: "Constraint Iterations", min: 1, max: 50, step: 1, default: 8, group: "constraints" },
  stripeMode: { type: "select", label: "Color Mode", options: ["horizontal", "vertical", "gradient"], default: "horizontal", group: "visual" },
  normalRecompute: { type: "boolean", label: "Recompute Normals", default: true, group: "visual" },
};
```

---

## 🧱 Systems Overview

1. FlagInitializationSystem (runs once)
   - Generates pole and cloth entities
   - Builds constraint arrays
   - Allocates typed arrays for position, velocity, colors
   - Pins edge vertices

2. FlagForceApplicationSystem (each tick)
   - Calculates wind vector: baseSpeed + gustNoise(t) (e.g., simplex or pseudo-random)
   - Applies gravity (scaled)
   - Accumulates forces per vertex

3. FlagConstraintSolverSystem (each tick, iterations)
   - For each structural/shear/bend constraint: project positions toward rest length (PBD-style)
   - Skip pinned vertices movement; accumulate correction for others

4. FlagIntegrationSystem (each tick)
   - Choose integrator based on parameter (semi-implicit vs Verlet)
   - Apply damping
   - Update velocities/positions
   - Zero force accumulator

5. FlagRendererUpdateSystem (post-physics tick or dedicated renderer update)
   - Copy positions into BufferGeometry attributes
   - Optionally recompute normals if enabled
   - Update color buffer if stripeMode changed

---

## 🧩 Services / Helpers
- ClothConstraintGraph: stores constraint arrays (structural, shear, bend)
- WindFieldService: provides wind vector per frame (deterministic pseudo-random sequence seeded)
- ColorAssignmentService: pure function mapping (x,y) → color index

---

## 🔧 Runtime Loop
Registered in `onSetupComplete()` if scheduler available:
```typescript
scheduler.register({
  id: 'flag-sim-loop',
  priority: 95,
  active: true,
  tick: (dt) => {
    // Order: forces → constraints(iterations) → integration → renderer update request
  }
});
```

---

## 🔍 Determinism & Testing Strategy

### Determinism Goals
- Given identical parameter config and seed, vertex positions at N ticks reproducible.
- Color assignment independent of entity creation order.

### Test Categories (Failing-first TDD)
1. Initialization
   - Creates correct number of vertices (segmentsX+1)*(segmentsY+1)
   - Pins top row vertices
   - Constraints counts match expected formulas
2. Force Application
   - Applies gravity uniformly (except pinned unaffected velocity if design chooses)
   - Wind variation bounded by windSpeed ± windSpeed*windVariation
3. Constraint Solver
   - After one solver iteration structural edge lengths ≤ tolerance from rest
4. Integration
   - Semi-implicit vs Verlet divergence expected (snapshot comparison)
5. Color Determinism
   - Same (x,y) yields same color across two plugin instances regardless of creation order
6. Parameter Changes
   - Changing iterations affects solver passes count
   - Changing stripeMode recomputes color buffer (detect change)
7. Performance Guard (optional)
   - Single tick under threshold for default resolution (< 5 ms mock environment)

---

## 📐 Constraint Counts (Reference)
For grid (segmentsX, segmentsY):
- Vertices: (segmentsX+1)*(segmentsY+1)
- Structural (horizontal): segmentsY * segmentsX
- Structural (vertical): segmentsX * segmentsY
- Shear: 2 * segmentsX * segmentsY
- Bend (2-step horizontal): segmentsY * (segmentsX-1)
- Bend (2-step vertical): segmentsX * (segmentsY-1)

Tests will assert these counts for default parameters.

---

## 🛡️ Error / Edge Cases
- Zero or very high stiffness → clamp to min/max
- High wind causing instability → suggest increased iterations
- segmentsX/segmentsY change → full re-init required (documented)
- Damping > 1 (invalid) → clamp
- Missing scheduler (headless) → systems still tick via FrameLoop if integrated, else plugin disabled gracefully

---

## 🚨 Risks & Mitigations
| Risk | Impact | Probability | Mitigation |
|------|--------|------------|------------|
| Instability at high wind | Medium | Medium | Iterative solver + clamp windVariation |
| Performance degradation (high resolution) | High | Medium | Provide warning + cap segments at 100 |
| Non-deterministic wind | Low | Medium | Seeded pseudo-random sequence |
| Color buffer mismatch after param change | Low | Low | Centralize recompute + tests |
| Memory leaks on re-init | Medium | Low | Cleanup typed arrays in onCleanup |

---

## 🧪 Acceptance Criteria
- All planned tests pass (>90% coverage for plugin code paths)
- Deterministic color test passes (creation order independence)
- Runtime loop updates cloth each frame without exceptions
- Parameter updates propagate (iterations, wind, stripeMode)
- Cleanup removes entities and releases buffers
- No unbounded allocations on parameter changes

---

## 📦 Files to Introduce (Planned)
```
src/plugins/flag-simulation/
  index.ts                // FlagSimulationPlugin class (extends BaseSimulationPlugin)
  parameterSchema.ts      // Export flagSimulationParameterSchema
  systems/
    FlagInitializationSystem.ts
    FlagForceApplicationSystem.ts
    FlagConstraintSolverSystem.ts
    FlagIntegrationSystem.ts
    FlagRendererUpdateSystem.ts
  services/
    ClothConstraintGraph.ts
    WindFieldService.ts
    ColorAssignmentService.ts
  rendering/
    FlagClothRenderer.ts
  __tests__/
    FlagInitialization.test.ts
    FlagConstraintCounts.test.ts
    FlagColorDeterminism.test.ts
    FlagIntegrationVerletVsSemiImplicit.test.ts
    FlagParameterUpdates.test.ts
```

---

## 📝 TDD Roadmap (Order of Implementation)
1. Write failing tests: Initialization + constraint counts + color determinism
2. Implement minimal systems to satisfy initialization tests
3. Add force + integration tests (semi-implicit only) → implement Force + Integration systems
4. Add constraint solver tests → implement solver (structural only) then shear/bend
5. Add determinism + alternative integrator tests → implement Verlet path
6. Add renderer update tests → implement renderer and update system
7. Add parameter mutation tests → implement dynamic re-init or selective updates
8. Performance sanity test (optional)

---

## 🔄 Lifecycle Summary
1. registerWithServices() → createSystems()
2. onSetupComplete() → runtime loop register
3. Per tick: forces → constraints(iterations) → integration → renderer update
4. setActive(false) → onCleanup() → clear buffers, remove entities

---

## 📚 References
- Existing pattern: `RigidBodyPlugin` param schema grouping & control panel provider
- Base class lifecycle: `BaseSimulationPlugin`
- Determinism pattern: Upcoming GraphicsManager color determinism test (Task reference)

---

## ✅ Next Action
Begin TDD: create initial failing tests for initialization + constraint counts + color determinism before any implementation code.

**Status**: Ready for test authoring.
