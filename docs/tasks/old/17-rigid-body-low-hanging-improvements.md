# Task 17: Rigid Body Simulation – Low‑Hanging Improvements

Status: Proposed
Owner: (assign on pickup)
Depends On: Task 16 (simulation start bug) completion / stabilization
Created: 2025-09-26
Protocol Alignment: Follows `docs/protocols/assistant-protocol.md` (TDD first, safety + rollback)

## 1. Problem Summary
Current rigid body / cube behavior shows several early-stage quality gaps that confuse users and reduce simulation clarity:
- Duplicate cube visuals: A static/original cube and a moved/updated cube coexist (likely double instantiation or stale mesh not removed when physics body becomes active).
- Missing authoritative ground plane: Cubes can descend below the expected zero-height plane (visual ground not enforced physically) or logic relies on ad‑hoc clamping in tests instead of an actual static collider.
- Uniform masses: All cubes effectively share a constant mass; no variability for demonstration or educational contrast. Mass randomness must remain deterministic in test mode.
- Visual feedback coupling: Movement cubes tinted yellow while originals remain—color semantics are unclear and may mask duplication bug instead of intentionally conveying state.

This task gathers QUICK, LOW-RISK improvements (≤ ~200 LOC net) to raise clarity without deeper architecture refactors.

## 2. Goals / Outcomes
Deliver clearer, minimal but meaningful improvements:
1. Single authoritative cube instance per entity (no duplicates) – renderer idempotency & cleanup.
2. Deterministic random mass assignment (configurable range) on cube spawn; expose value to property inspector.
3. Explicit static ground plane entity (massive / fixed) preventing penetration below y=0.
4. Visual consistency: Remove unintentional duplicate coloring; optional mass-based color gradient (light = low mass, darker = high) behind feature flag.
5. Guardrails: Tests ensuring no mesh duplication, masses within range, and ground collision stops descent.

## 3. Non-Goals / Out of Scope
- Broad physics integration overhaul (no new broad-phase or solver changes)
- Advanced material properties (anisotropic friction, etc.)
- Joints / constraints system
- Performance optimization for >5K bodies (separate performance tasks)
- Persistent serialization changes (unless trivial) 

## 4. Proposed Changes (Low Effort)
| # | Area | Change | Est. Effort |
|---|------|--------|-------------|
| 1 | Rendering | Ensure `RigidBodyRenderer` never creates duplicate meshes: verify id reuse + remove stale initial placeholders. | S |
| 2 | Initialization | Introduce `GroundPlaneFactory` (or simple helper) creating a static PhysicsBody at y=0 with large extents. | S |
| 3 | Mass Variability | Add deterministic PRNG (seed from config/env or test harness) to assign mass in range (default 0.5–5.0). | S |
| 4 | Config | Add `RigidBodySpawnConfig` interface (range + seed) – default exported constant to avoid magic numbers. | XS |
| 5 | Visual Feedback | Replace “moving cube = yellow” with optional gradient by mass (feature flag `RB_MASS_COLORING=true`). | S |
| 6 | Safety Checks | Add defensive assertion preventing negative y drift (log & clamp if physics engine missing ground collider). | XS |
| 7 | Tests | New focused tests: duplicate mesh prevention, mass range + determinism, ground stop, feature-flag color mapping. | M |

## 5. Detailed Design Notes
### 5.1 Mass Randomization (Deterministic)
- Implement `createDeterministicRNG(seed: string|number)` returning function `nextFloat()` using e.g. Mulberry32 (≈ 6 LOC) to avoid dependency.
- On cube spawn: `mass = massMin + rng() * (massMax - massMin)`; round to 3 decimals for stable snapshot tests.
- Store mass in existing `PhysicsBody` component (do NOT add new component) – ensure existing mass tests still pass by seeding default with constant when `process.env.TEST_MODE` set.

### 5.2 Ground Plane
- Create entity with `Position(0,0,0)`, large box collider or treat as immovable (mass = Infinity or use a flag like `isStatic = true`). If current engine lacks explicit static body support, emulate by skipping integration & velocity updates.
- Add test: dropping cube from y=5 should never end < -0.01 after N frames.

### 5.3 Duplicate Mesh Bug
Hypothesis: Renderer creates first mesh at spawn, and a secondary path (maybe plugin loader or reinitialization) updates again causing visually two cubes (original one never removed). Quick mitigation:
- Before `addMesh`, check if `graphicsManager` already holds mesh id; if so, skip add and force update.
- Add a `validateRendererState()` lightweight dev-only check enumerating world entity ids vs created set (throw in test mode if mismatch).

### 5.4 Visual Mass Gradient (Optional)
- If feature flag enabled: map mass proportion (normalized in configured range) to color ramp (e.g., low: #d6f5ff, high: #003f6b). No external lib required.
- Keep default neutral color if flag off.

### 5.5 Clamp / Assertion
- After physics step, if `position.y < -0.001` AND entity != ground: log warning once per entity and clamp to small epsilon above ground to avoid runaway visuals.

## 6. Constraints
- Max net new production LOC: ~200 (excluding tests & docs).
- Must maintain or increase coverage; no reduction below baseline in `coverage-baseline.json`.
- All new logic behind minimal, testable units (no direct randomness in tests unless seeded).
- Deterministic under identical seed – supply `RIGID_BODY_RNG_SEED` env override for reproducibility.
- Zero new runtime dependencies.
- Lint + type check clean (no `any` unless existing patterns require it – prefer typed helper).
- Preserve existing public plugin interfaces.
- Strict Isolation: All implementation changes confined to `src/plugins/rigid-body/**` (plus new test files). No edits to `src/core/**` or shared engine utilities unless a separate remediation task is explicitly approved.

## 7. Hard Constraints & Must-Do Requirements (Non-Negotiable)
Each item must be testable (directly or indirectly) and failure blocks task completion. These mirror the pattern established in Task 14.

1. Deterministic Mass Generation: Given identical seed & cube spawn order, produced mass list must be byte-for-byte identical (tested).
2. Seed Override Safety: Absence of `RIGID_BODY_RNG_SEED` uses default constant; presence changes first mass value (tested) – no silent fallback to Math.random.
3. No Duplicate Mesh Creation: `addMesh` may be invoked at most once per entity lifecycle (enforced by a counter test + optional runtime assertion in test mode).
4. Ground Plane Authority: Any dynamic cube y-position must never persist below -0.01 after physics step completion (test sim frames); penetration triggers clamp & logged warning once.
5. Coverage Non-Regression: Global coverage not below baseline; new logic (rng + ground + renderer guard) ≥ 90% branch coverage.
6. Zero New Runtime Deps: `package.json` unchanged regarding dependencies (CI diff guard / manual review).
7. Feature Flag Isolation: With `RB_MASS_COLORING` unset/false, color code path does not execute gradient logic (verified via mock spy).
8. Pure Helper Functions: RNG + color mapping helpers have no side effects (no I/O, no global mutation) – unit tests assert referential transparency for identical inputs.
9. Logger Use Only: No raw `console.*` calls in new production code (renderer, rng, ground) – enforced via pattern guard or test.
10. Static LOC Budget: Net production LOC delta (excluding tests/docs) <= 200 (manual review note recorded in PR description).
11. Single Source of Mass Range: Exactly one exported config object defines mass range; tests fail if duplicate constant definitions appear (grep/pattern test).
12. Fail Fast On Invalid Range: If `massMin >= massMax`, initialization throws descriptive error (unit test).
13. Idempotent Renderer Update: Calling renderer update twice without entity changes does not alter internal created set size (test).
14. Warning De-Duplication: Each entity can emit at most one ground penetration warning per run (test via forced multiple penetrations).
15. No Interface Breakage: Existing public plugin exports unchanged (import shape verified in a type-level test or simple import test).
16. Plugin Scope Isolation: No modifications to `@core` sources; any accidental change outside plugin directory fails review (enforced by a test that scans git diff paths or a script stub).

## 8. Acceptance Criteria
1. Spawning N cubes yields exactly N meshes (test: track mesh count before/after).
2. Mass values each within [massMin, massMax]; repeated run with same seed reproduces identical ordered list of masses.
3. Cube dropped from y=3 stops (|finalY - cubeHalfExtent| <= 0.05) and never dips below -0.01 over simulated frames.
4. With `RB_MASS_COLORING` disabled, all cube materials share baseline color; enabled: at least 3 distinct color buckets appear for masses spread across range.
5. No entity logs duplicate creation warnings during test run.
6. All new tests pass under Jest; existing validation tests remain green.
7. No coverage regression (enforced via `npm run safety-check`).

## 9. Test Plan (Add Before Implementation)
Create new test files under `src/plugins/rigid-body/__tests__/improvements/`:
- `MassRandomization.test.ts`
  - Given seed S produce stable array of masses; change seed => different first element.
  - All masses within range.
- `GroundPlaneCollision.test.ts`
  - Simulate frames until rest; assert non-negative final y.
- `DuplicateMeshPrevention.test.ts`
  - Mock `GraphicsManager` to count `addMesh` calls == number of entities.
- `MassColorGradientFlag.test.ts`
  - With flag off: `updateMesh` color arg constant.
  - With flag on: colors vary across quantized buckets.
- `YClampOnPenetration.test.ts`
  - Force position below ground, run post-step sync; assert clamp & single warning.

Reuse existing mocks where possible (search helpers under `test/mocks` & `plugins` folders).

## 10. Rollback Strategy
All changes isolated:
- New helper modules (rng, gradient) unreferenced can simply be deleted.
- Renderer adjustments guarded; if regression, revert `RigidBodyRenderer` diff.
- Feature flag defaults to false—disable flag to neutralize visual changes.

## 11. Implementation Order (Recommended)
1. Write tests (they will fail initially).
2. Add deterministic RNG helper + config constants.
3. Implement mass assignment logic.
4. Add ground plane creation (simple helper invoked during plugin init).
5. Fix renderer duplicate mesh logic + dev validation.
6. Add color gradient behind feature flag.
7. Add y-clamp safeguard & warning registry.
8. Refine tests until green.
9. Update task status & produce protocol compliance note.

## 12. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Hidden second rendering path still creates duplicates | Add internal invariant check comparing `created.size` to entity count each frame in test mode |
| RNG impacts existing deterministic tests | Inject seed only in new spawn path; default constant seed in test mode |
| Ground plane introduces unexpected collisions | Tag ground with `isStatic`; skip velocity integration; verify collision filtering if any |

## 13. Metrics (Lightweight)
- addMesh call count vs entity count <= 1.0 ratio
- Mass distribution sample variance > 0 when N > 3 (basic diversity check) when randomization enabled

## 14. Open Questions (If Needed Before Start)
- Should mass range be user adjustable via UI now? (Proposed: defer; expose only via config constant)
- Is there an existing authoritative location for plugin runtime flags? (If absent, use `process.env` pattern with fallback.)

## 15. Ready Checklist (Pick-Up Gate)
- [ ] All tests for Task 16 stable
- [ ] Developer sets seed decision (default `'rb-default-seed'`)
- [ ] Confirm no parallel refactor in renderer active

## 16. Completion Definition
Merged PR containing:
- New tests (all green)
- Changes meeting acceptance criteria
- Updated `CHANGELOG` or summary note (if project maintains one)
- Task file updated to Status: Completed

---
Prepared via assistant per low-hanging improvement request. Keep scope tight; escalate anything that risks architecture drift.
