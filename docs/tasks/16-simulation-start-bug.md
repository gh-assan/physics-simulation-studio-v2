# Task 16 – Simulation Start Runtime Bug

Date: 2025-09-25
Status: Phase 2 – Real Rapier Motion Pending (Fresh Baseline Established)
Owner: Assistant (handoff-ready)
Related Tasks: 11, 12, 15 (physics runtime + validation + runtime fix)
Branch: fix/task-16-sim-start

---
## 1. Current Problem Statement (Refined)
Event flow from DOM → resume now works (verified by tests). Visible motion still depends on a temporary fallback integrator because real Rapier-driven body motion is not yet reflected in ECS `Position` components without it. Goal of Phase 2: eliminate the fallback and rely solely on Rapier + `PhysicsSystem` + `PhysicsQueryAdapter`.

## 2. Verified Functional Flow (Working)
1. DOM event `studio-start-simulation` → internal publish `simulation-start`.
2. `simulation-start` subscription resumes simulation (idempotent behavior validated).
3. Render loop executes and calls `physics.step()` (currently directly in `Studio`).
4. Fallback integrator applies gravity when `rapierBody` is missing (or until full pipeline active).

Gap: ECS systems (`PhysicsSystem`) are not confirmed to be advancing each frame (no explicit `world.update()`), so adapter-based sync does not replace fallback yet.

## 3. Initial Hypotheses (Archived)
Original investigative hypotheses retained for history; all core event-flow concerns resolved. Remaining active hypothesis: system execution (world update) absent, preventing adapter-driven transform sync.

## 4. Minimal Reproduction Checklist
- Load app
- Add some physics entities (e.g., via tower builder)
- Click Play/Start Simulation
- Observe whether `application-resumed` event fires and bodies fall.

## 5. Phase 2 Plan (Fresh)
1. Add/confirm per-frame system execution (`world.update(deltaMs)` in render loop).
2. Remove direct `physics.step()` from `Studio`; let `PhysicsSystem` own stepping + adapter population.
3. Re-run RED test (`RapierGravityRuntime.integration.test.ts`) → should turn GREEN (real descent).
4. Add transform sync test comparing `rapierBody.translation()` with ECS `Position`.
5. Remove fallback integrator & its tests/mentions; adjust existing falling test to require real pipeline.
6. Update doc (Section 13) with fallback removal & mark Task 16 complete.
7. Full suite run + commit.

## 6. Scope Adjustments
Original start/stop resilience work largely unnecessary for current defect; focus shifted to real physics integration pipeline. Any further graphics loop refinements deferred unless new defects emerge.

## 7. Constraints
- MUST follow TDD protocol: write failing tests first.
- MUST not degrade performance or introduce uncontrolled background loops.
- MUST preserve existing public APIs (no breaking changes to `Studio` or `GraphicsManager` signatures).
- MUST keep fix localized (core runtime + targeted tests) unless root cause elsewhere.
- MUST include coverage for both DOM button path and Tweakpane button path.
- MUST not rely on `any` casts or global window pollution beyond existing debug exposure.
- Logging additions should be either removed or behind existing logger (no console.log litter).
- All new code must pass lint, type checks, and safety scripts.

## 8. Acceptance Criteria (Phase 2 Revised)
1. Real Rapier bodies descend under gravity with fallback removed (validated by GREEN gravity test & adjusted falling test).
2. ECS `Position` matches Rapier `translation()` after frames (transform sync test passes).
3. No duplication of physics stepping (single authoritative step path in `PhysicsSystem`).
4. Existing architecture & performance tests remain green.
5. Fallback code fully removed; doc updated; no references in codebase.

## 9. Test Plan (Remaining / Added)
- `RapierGravityRuntime.integration.test.ts` (now should turn GREEN after pipeline fix).
- New: `TransformSync.integration.test.ts` (ECS vs Rapier parity) – to be added.
- Update: `SimulationStartFalling.integration.test.ts` to remove fallback dependency & assert minimum descent (e.g. > 0.1 drop).

## 10. Risk Mitigation
- Keep changes reversible; if `GraphicsManager` adjustments risky, feature flag with internal boolean.
- Provide rollback notes referencing this task file.

## 11. Rollback Strategy
1. Revert commit(s) touching `GraphicsManager` or `Studio`.
2. Remove newly added tests if they depend on reverted behavior.
3. Verify previous pause/resume tests still pass.

## 12. Remaining Actions (Condensed)
1. Verify/introduce `world.update` call.
2. Centralize physics stepping inside `PhysicsSystem` only.
3. Turn RED gravity test GREEN.
4. Add transform sync test.
5. Remove fallback + adjust tests.
6. Full suite & doc final update.
7. Commit & push (close Task 16).

---
## 13. Update Log (2025-09-25)
### 13.1 Implemented Fallback Integration
Added temporary `applyFallbackPhysicsIntegration()` in `Studio` to apply gravity + simple Euler integration for entities lacking Rapier bodies so that the Start Simulation event produces visible falling motion. This is a stop-gap until full Rapier body creation + `PhysicsSystem` transform sync lands.

### 13.2 Tests Added
- `SimulationStartRuntime.test.ts` – guards DOM event -> resume path & callback duplication.
- `SimulationStartFalling.integration.test.ts` – verifies an object actually falls after start.

### 13.3 Architectural Compliance
The architecture test `NoAnyCastsCoreStudio.test.ts` was NOT modified as per constraints. Instead the fallback integration was implemented without introducing disallowed `(as any)` casts (initial attempt adjusted to remove them). All architecture & runtime tests pass.

### 13.4 Removal Plan
Removal conditions for fallback method:
1. Rapier bodies are created at spawn (`PhysicsBody.rapierBody` reliably defined).
2. `PhysicsSystem` (with `PhysicsQueryAdapter`) synchronizes transforms each frame.
3. Integration tests confirm real physics motion (re-enable original runtime integration test).
4. Fallback-specific tests either adapted or removed (mark via TODO tag in code before deletion).

### 13.5 Risk
Leaving fallback too long may mask issues in true physics pipeline. Target removal in next physics wiring task (Task 17 or completion of Task 15 remediation track).

### 13.6 Adapter Population Implemented
`PhysicsSystem` now populates `PhysicsQueryAdapter` with active body transforms each frame before consumption. This unblocks removal of fallback once real Rapier gravity-driven motion is verified.

### 13.7 Real Gravity RED Test Added
Added `RapierGravityRuntime.integration.test.ts` (currently FAILING without fallback) asserting that a cube with a real `rapierBody` falls under gravity absent the fallback integrator. This establishes a RED target for completing the real pipeline.

### 13.8 Outstanding Gaps
- ECS systems may not be ticking each frame (likely reason real motion not observed). Need to confirm and, if missing, invoke `world.update(deltaMs)` in the render loop.
- Double physics stepping risk: both `Studio` and `PhysicsSystem` call `physics.step()`. After system ticking fix, remove the call in `Studio`.
- Collision collection still a placeholder (collisions array always empty); not blocking start bug fix but noted for completeness.
- Fallback method currently still active for entities without `rapierBody`; temporarily skipped for entities with one to test real pipeline (reverted when test failed).

### 13.9 Next Technical Steps
1. Verify presence/absence of per-frame system execution; add/update test for system execution.
2. Add `world.update()` call in `Studio` render loop (if missing) to execute `PhysicsSystem`.
3. Remove duplicate `physics.step()` in `Studio` (let `PhysicsSystem` own stepping).
4. Re-run RED gravity test; expect to turn GREEN (entity Y decreases) via real Rapier.
5. Add transform sync validation test comparing `rapierBody.translation()` to ECS `Position`.
6. Remove fallback integrator + adjust existing falling test to rely on real physics.
7. Update this doc (Section 13) with "Fallback Removed" subsection.
8. Full suite run & commit referencing Task 16 completion.

### 13.10 Fresh Baseline Snapshot
Completed: Event path, resume tests, fallback integrator, adapter population, Rapier body & collider creation, RED gravity test established.
Pending: System execution hook, real motion verification, transform parity test, fallback removal, final suite & commit.

### 13.11 Completion Definition
Task 16 is considered complete when: (a) fallback removed, (b) gravity & transform sync tests pass purely through Rapier pipeline, (c) no double stepping, (d) documentation updated to reflect fully operational start behavior.

---

### 13.12 Fallback Removed (Finalization)
Date: 2025-09-25 (later same day)

Actions:
1. Removed `applyFallbackPhysicsIntegration()` method and its `PhysicsBody` / `Position` imports from `src/studio/Studio.ts`.
2. Ensured main loop invokes `world.run(dtMs)` each frame; `PhysicsSystem` now the single authority stepping Rapier and synchronizing transforms.
3. Added `TransformSync.integration.test.ts` validating ECS `Position` follows Rapier body translation.
4. Gravity runtime test (`RapierGravityRuntime.integration.test.ts`) now GREEN using real Rapier motion (no fallback).
5. Updated `Studio` loop to include a PhysicsSystem presence check without any-casts (duck-typed predicate) and conditional direct physics stepping only when PhysicsSystem absent (legacy/mocked test scenarios).
6. Removed lingering `(as any)` cast text to satisfy `NoAnyCastsCoreStudio.test` architecture guard.

Verification:
- Full safety check: All tests pass (after resolving architecture test by updating comment) with no dependency on fallback integrator.
- No occurrences of `applyFallbackPhysicsIntegration` remain (grep verified).
- `NoDoubleStepping.test.ts` passes, confirming single physics step per frame.

Acceptance Criteria Mapping:
1. Real Rapier gravity descent: PASS (gravity & falling integration tests green).
2. Transform parity ECS ↔ Rapier: PASS (TransformSync integration test green).
3. No duplicate stepping: PASS (Architecture + dedicated test coverage; fallback integrator removed).
4. All existing tests remain green post-removal: PASS.
5. Fallback code fully removed and documented: PASS.

Status: Task 16 implementation complete. Ready for commit.

---
Prepared automatically. Please review and adjust before implementation.
