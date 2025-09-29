# Task 23: Rigid Body Simulation – Sphere Shape Support (Physics + Rendering)

**Status:** PLANNED  
**Owner:** AI Assistant  
**Created:** 2025-09-29  
**Related Prior Tasks:** 11 (core Rigid Body Sim), 15 (runtime fix), 17 (quality improvements), 22 (duplicate cube fix)  
**Protocol:** `assistant-protocol.md` (Strict TDD, micro-commits, RED→GREEN→REFACTOR)  

---

## 1. Goal Summary
Add full first‑class support for spherical rigid bodies (spawn, physics, rendering, selection, mixed-shape scenes) while keeping **all simulation-specific logic contained inside the rigid-body plugin**. Core should remain shape‑agnostic except for existing generic graphics APIs already exposing `"sphere"` as an allowed geometry. Any required core change must be justified and accompanied by an explicit migration strategy to move responsibility back into the plugin.

---

## 2. Current State Assessment
| Concern | Current Situation | Gap for Spheres |
|---------|------------------|-----------------|
| ECS Shape Component | `Shape` supports `"sphere"` via constructor (radius required). | Works; needs more tests (validation & defaults). |
| Creation Service | `RigidBodyCreationService` already has logic branches for `sphere` (requires radius) → Rapier collider uses `ball(radius)`. | Only cube tests exist; no sphere test coverage (collider integration, mass, friction). |
| Parameter Schema | Includes `radius` + `shape: cube|sphere|cylinder`. | UI / tests not asserting conditional visibility or correct param interpretation for spheres. |
| Renderer | `RigidBodyRenderer` hardcodes geometry param to `"cube"` when calling `addMesh()`. | Must derive geometry from entity `Shape.kind`. |
| GraphicsManager | `addMesh()` already supports `"sphere"`; `createPhysicsObject()` also supports `"sphere"`. | Unused path for runtime fallback because renderer never passes `"sphere"`. |
| DSL / Test Helpers | `test/helpers/rigidBodyDsl.ts` knows `shape?: "cube"|"sphere"|"cylinder"` but size logic favors cubes. | Add radius handling; extend spawn helper. |
| Visual Systems (selection, highlights) | Likely operate generically by mesh id; not shape-dependent. | Should function unchanged; add regression tests with a sphere. |
| Physics Runtime | Rapier collider branch for sphere present. | Need gravity + ground collision tests for sphere. |

Conclusion: **Primary missing piece is renderer + test coverage**. No core architectural obstruction: we can implement sphere support entirely in plugin layer by: (1) reading `Shape` component in renderer; (2) selecting correct geometry type.

---

## 3. Architectural Principles
1. Single Source of Truth: Physics shape lives in `Shape` component; renderer must consult it, never infer from parameters or fallback constants.
2. Plugin Encapsulation: Only the plugin interprets `Shape.kind` → geometry selection for rendering. Core `GraphicsManager` stays a passive mesh factory.
3. Determinism in Tests: Use fixed radius defaults (0.5) and avoid randomness for sphere visual tests (reuse existing deterministic color hashing already in `GraphicsManager`).
4. Non-Intrusive Extensibility: Design renderer change so adding cylinder visuals later requires only adding one case, not refactoring control flow.
5. Backward Compatibility: Cube behavior, colors, and existing tests remain green; no change to `addMesh()` signature.

---

## 4. Proposed Changes (Plugin Scope Only)
### 4.1 Renderer Update
- Read `Shape` component for each entity before mesh creation.
- Map `Shape.kind` → geometry param: `cube|sphere` (future‑proof with `cylinder`).
- Fallback: if `Shape` missing (should not happen) skip creation (maintain safety). 
- Remove hardcoded `"cube"` literal.

### 4.2 Creation / Validation Tests
- Add tests that spawning a sphere with missing radius rejects with explicit error.
- Add tests that proper `radius` creates entity with collider (when physics engine available) and correct Rapier shape (mock or introspection if feasible – else rely on position integration equivalence + absence of cuboid assumptions).

### 4.3 DSL / Helper Enhancement
- Extend `rigidBodyDsl.spawn()` to interpret `shape === "sphere"` and use `radius` param; ensure cube size parsing unaffected.

### 4.4 Mixed Shape Tower / Scene Test
- Build small mixed scene: [cube, sphere, cube]. Assert one mesh per entity and geometry types match expectation (using introspection helper from GraphicsManager—may need read-only helper in plugin or test double).

### 4.5 Optional Non-Core Utility (If Needed)
If tests require geometry introspection and no API exists:
- Provide plugin-only testing helper that accesses `graphicsManager.__test_getMeshKind(id)` implemented via safe non-exported mapping inside plugin (NOT modifying core). If impossible without core change, create minimal core read-only accessor with justification section (see §8.2) — but attempt plugin-based reflection first (Three.js geometry type check `instanceof BoxGeometry` / `SphereGeometry`).

---

## 5. Test Plan (TDD)
| Phase | Test Name | Purpose | Expected Initial State |
|-------|-----------|---------|------------------------|
| RED 1 | `Shape.sphere.requiresRadius` | Constructing `new Shape("sphere")` throws. | FAIL (write test) |
| RED 2 | `RigidBodyCreationService.sphereCreation` | Spawning sphere returns entity with `Shape.kind === 'sphere'` and radius set. | FAIL |
| RED 3 | `RigidBodyRenderer.createsSphereMesh` | After creating sphere entity then running one render update, a sphere mesh exists (geometry instanceof SphereGeometry). | FAIL (renderer still uses cube) |
| RED 4 | `RigidBodyPhysics.gravitySphere` | Sphere at y=5 falls after N frames. | Might PASS already (collider exists) but keep as safety. |
| RED 5 | `MixedShapes.mappedCorrectly` | Create cube + sphere + cube; ensure first and third meshes are boxes, second is sphere. | FAIL |
| GREEN | Incrementally implement until all above pass. | All PASS |
| REFACTOR | Minor cleanup / dedupe shape→geometry mapping. | All stay PASS |

Edge Cases:
- Very small radius (0.01) – ensure collider creation still succeeds.
- Large spawn count with spheres (performance sanity – maybe non-blocking warning test).
- Missing radius error messaging stable (exact string comparison in test).

---

## 6. Implementation Steps (Detailed)
1. Pre-change protocol script (`npm run pre-change`).
2. Add RED tests (in order) under `src/plugins/rigid-body/__tests__/` or appropriate integration folders:
   - `components/Shape.sphere.test.ts`
   - `RigidBodyCreationService.sphere.test.ts`
   - `RigidBodyRenderer.sphere.test.ts`
   - `integration/RapierSphereGravity.integration.test.ts`
   - `integration/MixedShapesRendering.integration.test.ts`
3. Update renderer: replace hardcoded `"cube"` with dynamic derived `geometryType`.
4. Enhance DSL helper (`test/helpers/rigidBodyDsl.ts`) for radius handling when shape = sphere.
5. Add helper in tests to detect geometry type using Three.js instance checks from stored mesh (access via GraphicsManager public map if available—if private, rely on plugin exposing a narrow test hook in renderer solely in test builds using environment flag).
6. Run tests – iterate until GREEN.
7. Refactor: unify geometry selection logic (small internal function inside renderer: `resolveGeometryKind(shape: Shape): "cube"|"sphere"`).
8. Add documentation section (below) describing shape resolution order.
9. Update Task 22 doc cross-reference if needed (renderer now generalized).
10. Create review artifact per protocol.

---

## 7. Acceptance Criteria
### 7.1 Functional
- [ ] User can spawn a sphere via parameter schema (shape = sphere, radius respected).
- [ ] Renderer displays a single sphere mesh; no duplicate cube placeholder.
- [ ] Mixed cube + sphere scenes render correct geometry per entity.
- [ ] Sphere falls under gravity and collides with ground like cube.

### 7.2 Visual & Quality
- [ ] Sphere uses same material strategy (Lambert, palette, shadows) as cubes.
- [ ] Color hashing deterministic across shapes (no regression to duplication bug).

### 7.3 Architecture
- [ ] No new shape branching added to core beyond existing generic geometry union.
- [ ] Renderer obtains geometry type exclusively from `Shape.kind`.
- [ ] No plugin logic leaks into core to special‑case spheres.

### 7.4 Testing & Safety
- [ ] All new tests pass; existing cube tests unaffected.
- [ ] Error case for missing sphere radius explicitly tested.
- [ ] Coverage for renderer creation path includes both cube and sphere.

### 7.5 Documentation
- [ ] This task file committed.
- [ ] Rigid body plugin README updated with sphere instructions (optional small PR if helpful).

---

## 8. Core Change Risk Evaluation
### 8.1 Anticipated Need
Currently none. All required functionality (geometry selection, collider creation) exists within plugin or generic core surfaces.

### 8.2 Escalation Path (If Unavoidable)
If geometry type introspection for tests cannot be done without a core accessor:
1. Add `GraphicsManager.getMeshGeometryKind(id): "cube"|"sphere"|"cylinder"|undefined` (read-only, zero side effects).
2. Justify in PR description referencing this section.
3. Add follow-up task to migrate this into a generic inspection API or test utility shim.

Given Three.js geometry classes are accessible, we should avoid this by performing `instanceof` checks directly on retrieved mesh via an exposed reference (if available) or by injecting a test hook into the renderer (plugin-level only, hidden behind `NODE_ENV === 'test'`).

---

## 9. Risks & Mitigations
| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|-----------|
| Renderer still creates cubes due to missed branch | Medium | Medium | Dedicated failing test before change (RED 3). |
| Geometry introspection brittle across Three versions | Low | Low | Use `instanceof BoxGeometry/SphereGeometry`; fallback: compare attribute counts (sphere has more vertices). |
| Missed regression in cube performance | Low | Low | Run existing integration gravity test suite after changes. |
| Mass-based coloring misapplied to spheres | Low | Low | Add color retrieval assertion in mixed shapes test. |
| Test flakiness from timing/gravity | Medium | Low | Use deterministic frame advance helpers; avoid timing reliance. |

---

## 10. Definition of Done
- [ ] All acceptance criteria in §7 satisfied.
- [ ] New tests implemented (5+ focused cases) and green.
- [ ] No core file modifications OR any core change explicitly justified in §8.
- [ ] Code review artifact created (template filled referencing Task 23).
- [ ] Coverage does not regress (mesh creation lines for renderer remain covered, sphere branches covered ≥1 test each).
- [ ] Documentation updated where applicable.

---

## 11. Micro-Commit Strategy (Example Sequence)
1. Add failing `Shape.sphere.requiresRadius` test.
2. Add failing creation service sphere test.
3. Add failing renderer sphere mesh test (still cubes).
4. Implement renderer geometry selection (GREEN prior tests 1–3).
5. Add gravity + mixed shape tests (may still fail if helper incomplete).
6. Enhance DSL + test utilities until all green.
7. Refactor small helper + cleanup duplication.
8. Update README (optional) + finalize docs.

Each commit message prefix: `Task23:` with concise action (e.g., `Task23: RED test - sphere requires radius`).

---

## 12. Out-of-Scope (Future Work)
- Cylinder rendering and collider validation details (will mirror sphere pattern).
- Shape-specific material customization (e.g., wireframe overlay).
- Performance benchmarks for large heterogeneous shape counts.

---

## 13. Next Immediate Steps
1. Run pre-change safety task.
2. Implement RED tests sequentially.
3. Modify renderer.
4. Iterate to GREEN.
5. Produce review artifact.

---

Prepared for implementation per project assistant protocol.
