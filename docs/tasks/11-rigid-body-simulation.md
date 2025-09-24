# Phase 11: Robust Rigid Body Simulation Plugin (Planning Only)

Status: Planning Draft (DO NOT IMPLEMENT YET)
Owner: TBD
Prerequisites: Phases 1–10 complete; baseline rigid-body placeholder plugin exists.

## Hard Constraints & Must-Do Requirements (Non-Negotiable)
These constraints govern the implementation and are enforceable via code review, pattern guard scripts, and tests. Violations must block merge.

1. Isolation: All new runtime logic for this phase MUST reside under `src/plugins/rigid-body/**` (except strictly necessary interface/type augmentations already planned). No cross-cutting edits to core unless explicitly justified in a follow-up remediation task.
2. Parameter Definition: All configurable rigid body parameters MUST come exclusively from the plugin-owned `parameterSchema.ts`. No ad-hoc UI control creation or hard-coded tweakpane calls outside schema-driven generation.
3. Event Usage: Only publish events defined in this doc. Adding new event names requires updating `IStudioEventMap` in a separate, reviewed mini-task.
4. No Global Singletons: Do not introduce global state outside the plugin systems; all state lives in ECS components, Rapier bodies, or system-local encapsulated structures.
5. Deterministic Tests: All tests must avoid time-based flakiness; use fixed timesteps & seeded randomness when applicable.
6. No Hidden Side Effects: Plugin module top-level code must remain side-effect minimal (class/constant definitions only). Initialization occurs in `register()`.
7. Debug Guarding: Debug overlays and metrics sampling must be 100% inert (no allocations, no traversal) when disabled.
8. Strict Schema Validation: Attempting to create an entity with parameters outside declared ranges MUST throw (unit-tested).
9. Allocation Discipline: Per-frame heap allocations inside tight loops (physics sync, renderer update) must be zero or constant; use object reuse (tests may assert stable memory pattern via lightweight allocation counter in mocks if added).
10. Incremental TDD: Each system/component introduced with failing test first (enforced by review—document commit ordering).

### Must-Do Checklist (Track During Implementation)
- [ ] All new source files live under `src/plugins/rigid-body/`
- [ ] Extended `parameterSchema` includes every tunable value (mass, friction, restitution, damping, shape, size, initialVelocity, spawnCount)
- [ ] No direct UI control creation outside generic inspector path
- [ ] Collision events deduped per frame
- [ ] Metrics merged into `performance-stats` (not a new event)
- [ ] Debug toggling verified: off state = zero overlay updates
- [ ] Force queue emptied after application & event emitted
- [ ] Schema validation negative tests present
- [ ] Scenario test asserts gravity effect & collision emission
- [ ] Performance scenario executes within target thresholds (flagged test)


## 1. Purpose & Vision
Provide a production-grade, extensible rigid body simulation plugin built on Rapier that:
- Encapsulates creation, simulation, rendering, and interaction of rigid bodies.
- Emits structured events (collisions, selection, debug metrics) via the central `eventBus`.
- Supports parameter-driven entity creation (mass, friction, restitution, shapes, initial velocity, damping).
- Exposes performance instrumentation (step time, body count, broadphase pairs) and integrates with a Performance Panel.
- Enables deterministic testing & reproducibility (seeded randomized scenes optional).

Out of Scope (Future Phases):
- Advanced constraints (hinge, slider joints)
- Soft body, cloth, fluid coupling
- Network sync
- Save/load persistence serialization

## 2. High-Level Outcomes
1. Users can spawn rigid bodies (cube, sphere, cylinder) through UI or scripted creation service.
2. Physics advances at engine timestep; ECS components kept in sync with Rapier state.
3. Renderer reflects transforms, scaling by shape dimensions.
4. Collision events published to `eventBus` and can be observed (for UI overlays or logging).
5. Debug overlay toggle: bounding boxes, velocity vectors, center-of-mass markers.
6. Performance dashboard receives periodic metrics events.
7. Automated test suite validates correctness, determinism (within tolerances), event emission, and safety contracts.

## 3. Architectural Components
| Concern | Element | Notes |
|--------|---------|-------|
| Entity Data | Components: `Position`, `Rotation`, `Velocity`, `PhysicsBody`, `Shape`, `DebugFlags` | Split `PhysicsBody` into physical parameters vs runtime handles |
| Simulation | `RigidBodyPhysicsSystem` | Steps Rapier, syncs back transforms |
| Input/Forces | `ForceApplicationSystem` | Consumes queued impulses/forces events |
| Rendering | `RigidBodyRenderer` | Extends existing, adds shape-specific mesh factory |
| Creation | `RigidBodyCreationService` | Validates params; publishes `entity-created` (future) |
| Event Integration | Event bus publishing/subscribing | Collision, metrics, selection bridge |
| Debug | `RigidBodyDebugSystem` | Produces overlays & metrics; optional cost gating |
| Performance | Metrics sampler | Emits `performance-stats` extension payload including physics fields |
| Parameter Schema | `parameterSchema.ts` | Extended with shape + damping + initial velocity |

## 4. Detailed Components & Data Model
### 4.1 Components
- `Position { x,y,z }`
- `Rotation { x,y,z,w }`
- `Velocity { linear: vec3, angular: vec3 }` (optionally keep or compute on demand)
- `PhysicsBody { mass, friction, restitution, linearDamping, angularDamping, rapierHandle }`
- `Shape { kind: 'cube'|'sphere'|'cylinder'; size: vec3 or radius/height union }`
- `ForcesQueue { impulses: Array<{vec:vec3; point?:vec3}> }` (cleared after system application)
- `DebugFlags { showAabb:boolean; showVelocity:boolean; showCenter:boolean }`

### 4.2 Parameter Schema Additions
```
mass: number (>=0.01)
friction: number [0,1]
restitution: number [0,1]
linearDamping: number [0,10]
angularDamping: number [0,10]
shape: enum
size / radius / height (conditional fields)
initialVelocity: { x,y,z }
spawnCount (batch creation helper)
```
Conditional UI logic documented (renderer/UI phase uses schema hints like `visibleIf`).

### 4.3 Events (Event Bus)
| Event | Producer | Payload | Purpose |
|-------|----------|---------|---------|
| `collision` | Physics system | `{ a: entityId, b: entityId }` | UI highlighting, analytics |
| `physics-settings-changed` | Settings panel | existing event reused | Gravity & timestep application |
| `performance-stats` | Metrics sampler | extend with `{ physicsStepMs, bodyCount, islandCount }` | Perf dashboard |
| `entity-selected` | Selection UI | existing | Drive inspection panel |
| `scene-reset` | Global reset service | existing | Dispose all Rapier bodies |
| `rigid-body-debug-toggled` | Debug UI | `{ enabled: boolean }` | Activate overlay system |
| `rigid-body-forces-applied` | Force system | `{ total: number }` | Debug counters |
| (future) `entity-created` | Creation service | `{ id, kind }` | Auditing |

Subscription Points:
- Physics system subscribes to `physics-settings-changed` to update gravity/timestep.
- Debug system subscribes to `rigid-body-debug-toggled`.

### 4.4 Systems Responsibilities
1. `RigidBodyPhysicsSystem`
   - Pre-step: nothing (unless queued config).
   - Step: call `physicsEngine.step()`.
   - Post-step: iterate Rapier bodies → update `Position`, `Rotation`, `Velocity` components.
   - Collision detection: use Rapier contact pairs; publish `collision` events (dedupe per frame via set).

2. `ForceApplicationSystem`
   - Iterate entities with `ForcesQueue` + `PhysicsBody`.
   - Apply impulses/forces to Rapier bodies.
   - Clear queue; publish `rigid-body-forces-applied` with count.

3. `RigidBodyDebugSystem`
   - If disabled (flag), skip.
   - Draw overlays (lines, arrows) using graphics manager debug layer.
   - Collect metrics (optional) & integrate with performance sampler.

4. `RigidBodyRenderer`
   - Create mesh per entity (idempotent).
   - Map `Shape.kind` to geometry.
   - Update transforms each frame.
   - Handle removal on scene reset.

5. `MetricsSampler` (could be integrated in Debug or separate)
   - Every N frames (configurable, default 30) gather metrics; publish `performance-stats` merged payload.

### 4.5 Creation Service Enhancements
Validate parameters, enforce defaults, support batch spawn (loop spawnCount). Optionally derive stable pseudo-random placement when a seed is supplied.

## 5. Performance Considerations
Targets:
- 5k static bodies or 1k dynamic bodies @ 60 FPS on mid-tier laptop GPU.
- Physics step < 4 ms (average) for 1k dynamic bodies.
- Renderer updates O(n) with no per-frame allocations (reuse vectors, scratch objects).

Optimizations:
- Avoid frequent component churn; store Rapier handle in `PhysicsBody`.
- Lazy create debug meshes only when feature toggled.
- Batch performance events every N frames.
- Dedupe collision events (set of sorted pair ids).

Performance Metrics Collected:
- `physicsStepMs`
- `bodyCount`
- `islandCount` (if available)
- `broadPhasePairs`
- `activeBodies`

## 6. Debug & Diagnostics
Features:
- Toggle overlay from UI (publishes `rigid-body-debug-toggled`).
- Velocity vectors: arrow helpers.
- AABB boxes via geometry lines.
- Center-of-mass markers.
- Panel showing live counts & step time percent of frame budget.
- Event bus diagnostics (use `getDiagnosticsSnapshot()` + filter rigid-body related).

Failure Modes & Logging:
- Rapier init failures (already handled by `PhysicsEngine`).
- Invalid parameters → throw early with descriptive message (also log). 
- Shape mismatch (size missing) → fallback to default cube (warn).

## 7. Testing Strategy
### 7.1 Unit Tests
- Component construction defaults & validation (parameter schema validation util if added).
- Physics system: mocks `physicsEngine.step` & Rapier world to assert sync logic invoked.
- Force application: applying queued impulses clears queue & publishes event.
- Collision publishing: mock contact pairs; ensure dedup + event count.
- Renderer: creates mesh once, updates transform, removes on clear.
- Debug system: no overlay generation when disabled.

### 7.2 Integration Tests
- Spawn N bodies → run several frames → ensure positions changed under gravity.
- Apply impulse through event or queue → verify velocity/position delta.
- Collision between two falling bodies triggers at least one `collision` event.
- Scene reset removes meshes + clears internal handles.

### 7.3 E2E / Scenario Tests
- Script builds demo scene (e.g., stack of cubes) → run fixed steps → snapshot final y positions within tolerance.
- Performance threshold guard: run synthetic scene (e.g., 300 cubes, 120 frames) measure average step (mock timer) ≤ target threshold; if slower, test warns (non-fatal) or fails behind flag.

### 7.4 Determinism & Tolerance
Because floating point + Rapier internal nondeterminism may vary, compare within epsilon (e.g., 1e-3). For random spawn, seed PRNG or skip determinism assertions.

### 7.5 Event Bus Testing Pattern
Inject a test event bus capturing `publish` calls. Assert sequences: e.g., after 10 frames with a known collision scenario, at least one collision event payload referencing involved ids.

### 7.6 Test Utilities Needed
- `createTestRigidBody(world, overrides)` helper.
- Mock Rapier world abstraction shim returning predictable body list.
- Deterministic time-step harness to run N frames.
- Event capture helper collecting events per type.

### 7.7 Coverage Goals
- ≥ 90% statements within `src/plugins/rigid-body/**`.
- All systems & creation service lines executed.
- At least 2 integration tests and 1 scenario test.

## 8. Acceptance Criteria
- All systems & components implemented per specification.
- Extended parameter schema present and used in UI (fields appear & can be adjusted; effect observable in simulation).
- Collision events observable via subscribing test.
- Debug overlay toggling works; no overhead when disabled (micro-bench shows <1% diff in step time at 500 bodies).
- Performance metrics extended and visible (or at least published onto bus) with new physics fields.
- Tests passing with coverage thresholds.
- Documentation updated (architecture, tasks README link, performance & debugging guides).
- All Hard Constraints section items satisfied (isolation, schema-only parameters, deterministic tests, debug gating, allocation discipline).
- Must-Do checklist items all checked prior to merge.

## 9. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Performance regression with large body counts | Add perf scenario test + optional benchmark script |
| Event spam (collision duplicates) | Dedupe per frame using ordered pair key |
| Debug overhead | Lazy instantiate helpers; frame-skipping debug updates |
| Flaky physics tests | Use epsilon comparisons + limited frame counts |

## 10. Implementation Plan (Step-by-Step)
(Do NOT implement yet; sequence for future execution.)
1. Define new components (`Shape`, `ForcesQueue`, `DebugFlags`) + extend `PhysicsBody` fields (tests first).
2. Implement & test `RigidBodyCreationService` enhancements (batch, defaults validation).
3. Add extended `parameterSchema` + tests for schema integrity (keys, ranges).
4. Implement `RigidBodyPhysicsSystem` with transform sync + collision publishing (mock tests).
5. Implement `ForceApplicationSystem` with queue processing.
6. Extend `RigidBodyRenderer` for shape-specific geometry; update tests.
7. Implement `RigidBodyDebugSystem` + overlay toggling.
8. Implement metrics sampling logic (extend performance event payload) + test emission frequency.
9. Write integration tests (spawn bodies, run frames, collisions, reset).
10. Write scenario/performance test harness.
11. Update docs (architecture, performance, debug) + tasks README.
12. Final coverage + lint + protocol compliance checks.

## 11. Documentation To Add / Update
- `docs/performance/rigid-body.md` (metrics, targets, profiling tips)
- `docs/debug/rigid-body-debugging.md` (overlays, event inspection, troubleshooting)
- Update `docs/architecture/plugin-loading.md` minor reference to advanced plugin features.
- Update `docs/tasks/README.md` adding Phase 11 entry.

## 12. Open Questions
- Should velocity be authoritative from Rapier each frame or derived locally? (Decision: pull from Rapier for accuracy.)
- Introduce generic `PhysicsBody` vs plugin-specific? (Stick to plugin for now to avoid premature generalization.)
- Where to host perf dashboard UI? (Reuse existing studio panel; extend event consumer.)

## 13. Definition of Done (Condensed)
All acceptance criteria met + no open critical TODOs in code + documentation merged + tests stable for 3 consecutive runs.

---
End of planning document. No implementation performed.
