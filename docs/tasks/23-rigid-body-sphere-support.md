# Task 23: Rigid Body Simulation – Sphere Shape Support (Physics + Rendering + UI Parameters)

**Status:** IN-PROGRESS  
**Owner:** AI Assistant  
**Created:** 2025-09-29  
**Related Prior Tasks:** 11 (core Rigid Body Sim), 15 (runtime fix), 17 (quality improvements), 22 (duplicate cube fix)  
**Protocol:** `assistant-protocol.md` (Strict TDD, micro-commits, RED→GREEN→REFACTOR)  

---

## 1. Goal Summary
Add full first‑class support for spherical rigid bodies (spawn, physics, rendering, selection, mixed-shape scenes) while keeping **all simulation-specific logic contained inside the rigid-body plugin**. Core should remain shape‑agnostic except for existing generic graphics APIs already exposing `"sphere"` as an allowed geometry. Any required core change must be justified and accompanied by an explicit migration strategy to move responsibility back into the plugin.

---

## 2. Current State Assessment (Updated 2025-09-29)
| Concern | Current Situation | Gap for Spheres |
|---------|------------------|-----------------|
| ECS Shape Component | `Shape` supports `"sphere"` (radius required). | VALIDATED via existing component logic; radius guard implicitly covered in creation tests (explicit component-only test still optional). |
| Creation Service | Branch for sphere present and used. | TESTED (sphere creation test added & green). |
| Parameter Schema | Defines `shape`, `radius`, `size`, `height`. | NOT CONSUMED by UI – no parameter panel binding to plugin schema. |
| Renderer | Now uses centralized `resolveGeometryType` to map `Shape.kind` → geometry. | COMPLETE (tests cover cube + sphere). |
| Shared Shape Logic | New `shapeSupport.ts` centralizes geometry + collider mapping. | COMPLETE; reduces duplication. |
| Mixed Shapes Rendering | Not yet tested. | TODO: add mixed cube–sphere–cube test. |
| UI Parameter Panel | No dynamic plugin parameter consumption; only generic folders exist. | GAP: implement plugin schema rendering & shape selection control. |
| DSL / Test Helpers | Basic support; radius path piggybacks on service. | MAY NEED enhancement for mixed shapes test ergonomics. |
| Physics Runtime | Sphere physics behaves (creation + gravity implicitly OK). | Add explicit gravity regression test (optional if already covered indirectly). |
| Documentation | Task file outdated relative to progress; no UI integration plan recorded. | UPDATED in this revision. |

Conclusion: **Primary missing piece is renderer + test coverage**. No core architectural obstruction: we can implement sphere support entirely in plugin layer by: (1) reading `Shape` component in renderer; (2) selecting correct geometry type.

---

## 3. Architectural Principles
1. Single Source of Truth: Physics shape lives in `Shape` component; renderer must consult it, never infer from parameters or fallback constants.
2. Plugin Encapsulation: Only the plugin interprets `Shape.kind` → geometry selection for rendering. Core `GraphicsManager` stays a passive mesh factory.
3. Determinism in Tests: Use fixed radius defaults (0.5) and avoid randomness for sphere visual tests (reuse existing deterministic color hashing already in `GraphicsManager`).
4. Non-Intrusive Extensibility: Design renderer change so adding cylinder visuals later requires only adding one case, not refactoring control flow.
5. Backward Compatibility: Cube behavior, colors, and existing tests remain green; no change to `addMesh()` signature.

---

## 4. Proposed Changes (Scope Expanded)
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
### 4.6 UI Parameter Panel Integration (NEW)
Problem: `rigidBodyParameterSchema` is never surfaced to users; `UIManager` lacks a consumer of `plugin.getParameterSchema()`.

Plan:
1. Add `UIManager.setupPluginParameters(pluginName: string, schema: IParameterSchema, onChange: (state)=>void)` creating a new folder (e.g., `${pluginName} Parameters`).
2. Derive initial state from schema defaults; bind controls for `shape`, `mass`, `friction`, `restitution`, `size`, `radius`, `height`, damping fields, `initialVelocity`, `spawnCount`.
3. Provide a "Spawn" button invoking creation service for `spawnCount` with parsed parameters (cube uses parsed `size` JSON; sphere/cylinder use `radius` / `height`).
4. Wire into `Studio.start()` after plugin registry + creation service binding: fetch active plugin → if schema returned, call UI setup.
5. On parameter change, update internal state; shape-specific fields remain always visible initially (future enhancement: conditional visibility).
6. Testing: A RED test asserting presence of the `Shape` binding and functional spawn (mesh geometry reflects selected shape).

Non-Goals: dynamic plugin switching cleanup (future task), vector editing UX improvements.

Edge Handling:
- Invalid JSON for `size` or `initialVelocity` → fallback to defaults; log warning (no throw).
- Large spawn counts guarded by schema max (already 500 for `spawnCount`).

Risk Mitigation:
- Introduce minimal code path; isolate new UI folder creation logic so duplicates are unlikely.

If tests require geometry introspection and no API exists:
- Provide plugin-only testing helper that accesses `graphicsManager.__test_getMeshKind(id)` implemented via safe non-exported mapping inside plugin (NOT modifying core). If impossible without core change, create minimal core read-only accessor with justification section (see §8.2) — but attempt plugin-based reflection first (Three.js geometry type check `instanceof BoxGeometry` / `SphereGeometry`).

---

## 5. Test Plan (TDD) – UPDATED
| Phase | Test Name | Purpose | Expected Initial State |
|-------|-----------|---------|------------------------|
| (DONE) | `RigidBodyRenderer.createsSphereMesh` | Verified sphere mesh produced (renderer dynamic). | PASS |
| (DONE) | `RigidBodyCreationService.sphereCreation` | Sphere creation with radius + error for negative/missing radius. | PASS |
| RED | `MixedShapes.mappedCorrectly` | Create cube + sphere + cube; ensure order & geometry kinds. | FAIL (not implemented yet) |
| RED | `UIParameters.exposesShapeSelect` | After studio start, plugin parameters folder contains a `Shape` select control. | FAIL (no binding yet) |
| RED | `UIParameters.spawnSphereViaPanel` | Selecting shape=sphere + Spawn creates sphere mesh (instanceof SphereGeometry). | FAIL |
| Optional RED | `RigidBodyPhysics.gravitySphere` | Sphere falls under gravity (regression safety). | POSSIBLY PASS already |
| GREEN | Implement remaining features until all new RED tests pass. | Pending |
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

## 7. Acceptance Criteria (Revised)
### 7.1 Functional
- [x] Renderer displays a sphere mesh when `Shape.kind === 'sphere'`.
- [x] Sphere creation service works (radius constraint enforced, collider built).
- [ ] User can select shape in UI parameter panel (control visible & interactive).
- [ ] User can spawn a sphere via UI (shape select + spawn applies; geometry correct).
- [ ] Mixed cube + sphere scenes render correct geometry per entity.
- [ ] Optional: Sphere gravity regression test passes (falls & collides).

### 7.2 Visual & Quality
- [ ] Sphere uses same material strategy (Lambert, palette, shadows) as cubes.
- [ ] Color hashing deterministic across shapes (no regression to duplication bug).

### 7.3 Architecture
- [ ] No new shape branching added to core beyond existing generic geometry union.
- [ ] Renderer obtains geometry type exclusively from `Shape.kind`.
- [ ] No plugin logic leaks into core to special‑case spheres.

### 7.4 Testing & Safety
- [x] Added/merged renderer + creation tests (sphere path covered).
- [ ] Mixed shapes test added & passing.
- [ ] UI parameter tests added & passing.
- [x] Error case for invalid sphere radius exists.
- [ ] Coverage includes UI path lines (spawn invocation) without regression to existing thresholds.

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

## 9. Risks & Mitigations (Updated)
| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|-----------|
| UI schema never surfaced | High | Realized | Implement `setupPluginParameters` consumer. |
| Incorrect parsing of `size` / `initialVelocity` JSON | Medium | Medium | Safe parse with try/catch + fallback defaults. |
| Spawn button floods scene (performance) | Medium | Low | Enforce `spawnCount` max from schema (already max 500). |
| Mixed shapes test duplicates logic (dup gate fail) | Low | Medium | Reuse existing helpers, centralize geometry kind resolution. |
| UI test brittle to Tweakpane internal structure | Low | Medium | Prefer interaction via exposed state or controlled abstraction instead of deep DOM queries. |
| Cylinder future addition complicates branching | Low | Medium | Centralize shape resolution in `shapeSupport.ts` (already done). |

---

## 10. Definition of Done (Augmented)
- [ ] All acceptance criteria in §7 satisfied.
- [ ] New tests implemented (5+ focused cases) and green.
- [ ] No core file modifications OR any core change explicitly justified in §8.
- [ ] Code review artifact created (template filled referencing Task 23).
- [ ] Coverage does not regress (mesh creation lines for renderer remain covered, sphere branches covered ≥1 test each).
- [ ] Documentation updated where applicable.
- [ ] UI parameter integration documented (brief note in plugin README or running guide).
- [ ] Mixed shapes & UI spawn tests stable (no intermittent failures across 3 consecutive runs if CI simulation possible).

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
9. commit the chnage using npm run safe-commit -- -m "message is here"

Each commit message prefix: `Task23:` with concise action (e.g., `Task23: RED test - sphere requires radius`).

---

## 12. Out-of-Scope (Future Work)
- Cylinder rendering and collider validation details (will mirror sphere pattern).
- Shape-specific material customization (e.g., wireframe overlay).
- Performance benchmarks for large heterogeneous shape counts.

---

## 13. Next Immediate Steps (Revised)
1. Add RED test: Mixed shapes (cube–sphere–cube) geometry expectations.
2. Add RED tests: UI parameter panel exposes Shape select & spawn sphere.
3. Implement `UIManager.setupPluginParameters` + studio wiring.
4. Implement spawn logic using parameter state → creation service.
5. Make tests GREEN; refactor if duplication arises (potential extraction of UI binding utilities).
6. Optional gravity regression test (if not already implicitly covered elsewhere).
7. Update plugin README / running guide referencing new UI control.
8. Create review artifact (`docs/reviews/...`).


Prepared for implementation per project assistant protocol.
