# Task 15: Rigid Body Simulation Runtime Fix

Status: 🆕 Proposed
Owner: AI Assistant
Branch: impl-task-15
Depends On: Task 14 (static plugin index complete)
Supersedes: Ad‑hoc physics stepping & inert ECS systems

---
## 1. Problem Summary
Launching the studio and building a tower spawns entities/meshes, but nothing moves: gravity has no visible effect, collisions never emit, and UI pause/resume/step controls appear ineffective. Core interactive physics value is absent at runtime.

### Symptoms
- Tower builds; all blocks remain suspended (no falling).
- Pause toggle changes state but motion already absent.
- Single-step produces no observable change.
- No collision flash / metrics updates.

### Impact
Undermines demonstration, hinders validation of later tasks, and creates divergence between test expectations and user experience.

---
## 2. Root Cause Analysis
| Defect | Detail | Consequence |
|--------|--------|-------------|
| Missing ECS execution | `World.run(delta)` never called from the main loop. | All registered systems inert. |
| Wrong system method | Systems implement `update()` instead of overriding `execute(entities, delta)`. | Even if `World.run` were called nothing would happen. |
| Physics stepped outside ECS | `Studio` render callback calls `physics.step()` directly. | System responsibilities blurred; duplication risk with `PhysicsSystem`. |
| No Rapier body creation | `RigidBodyCreationService` does not create Rapier rigid bodies/colliders. | Gravity cannot act; positions static regardless of stepping. |
| Adapter unused | `PhysicsQueryAdapter` never wired to `PhysicsSystem`; no transform or collision sync path. | ECS Position/Rotation never updated; no collision events. |
| UI expectations mismatched | Pause/resume manipulate graphics loop only; no independent simulation loop exists. | UI appears functional but hides missing simulation phase. |

Primary blockers: (1) No rigid bodies instantiated in Rapier. (2) No system execution loop. (3) Systems not overriding correct method.

---
## 3. Remediation Strategy (Chosen Architecture)
Single authoritative per-frame sequence executed inside graphics render callback (while not paused):
1. PRE systems (impulse/force preparation) – ForceApplicationSystem.
2. Rapier body step (`physics.step()`).
3. Sync transforms & collisions (PhysicsSystem) + POST systems (Debug, Metrics, Input).
4. Render orchestrator & visual effects.

Rationale: Maintain existing reliable timing site (graphics callback) and introduce phased system execution without introducing a full scheduler. This minimizes churn, keeps determinism, and confines physics stepping to one location.

Adjustments:
- Introduce optional `phase: 'pre' | 'post'` metadata on systems (lightweight property).
- Update `Studio` loop to: run pre-phase -> physics.step() -> populate adapter -> run post-phase -> render.
- Refactor systems to implement `execute()` (remove/rename `update`). (do not)
- Extend `RigidBodyCreationService` to create Rapier bodies + colliders at spawn (cube/sphere/cylinder) storing reference on `PhysicsBody.rapierBody`.
- Wire a shared `PhysicsQueryAdapter` instance into `PhysicsSystem` so post-step sync updates ECS Position/Rotation components and emits deduplicated collisions.
- Maintain pause semantics: Paused => no pre-phase, no physics step, no post-phase (render loop early return). Single-step triggers exactly one frame sequence.

---
## 4. Implementation Plan (TDD First)
1. RED: `RigidBodyRuntime.integration.test.ts`
   - Start Studio.
   - Build small tower (2x2).
   - Simulate ~120 frames (inject artificial ticks) unpaused.
   - Assert at least one block Y decreased (gravity).
2. RED: `PauseResumeBehavior.test.ts`
   - Run N frames, record Y.
   - Pause, advance frames (no change).
   - Resume, Y decreases further.
3. RED: `SingleStepDeterminism.test.ts`
   - Pause, capture Y.
   - Call `stepOnce()` repeatedly; each call advances exactly one physics step (delta tolerance 1e-5 on expected displacement using current gravity & timestep).
4. RED: `SystemMethodConformity.test.ts`
   - Assert every system instance has `execute` (function) and no own `update` method.
5. RED: `NoDoubleStepping.test.ts`
   - Spy on `physics.step` count vs frames advanced (1:1 ratio) including single-step.
6. Implement body creation in `RigidBodyCreationService` (with collider & mass properties). Atomic add: entity inserted only after successful body creation.
7. Add system phasing & adapt `RigidBodyPlugin` to set `phase` on ForceApplicationSystem.
8. Update Studio loop: remove direct world stepping (previous nonexistent) but integrate phased system execution list built from `world.getSystems()` each frame.
9. Refactor all rigid body systems: rename `update` to `execute` & adjust parameters. PhysicsSystem now only: transform sync, collision emission, damping, metrics scheduling (no direct step).
10. GREEN: run tests until passing.
11. Add negative test: building tower while paused, then resume -> bodies fall.
12. Coverage validation ≥90% of new/modified lines.
13. Documentation update (this file final) & optional README addition (deferred if not critical).
14. Safe commit using protocol (`npm run safe-commit -- -m "feat(task-15): enable live rigid body simulation (gravity, pause, step)"`).

---
## 5. Acceptance Criteria
| Criterion | Verification |
|-----------|--------------|
| Bodies fall under gravity | Integration test Y decrease > 0.1 within 120 frames. |
| Pause integrity | Y unchanged across paused frames. |
| Resume integrity | Motion resumes post-resume. |
| Single-step determinism | Each step changes Y by expected per-timestep displacement ± tolerance. |
| One physics step per frame | Spy count == frame count (including single steps). |
| Rapier body creation | Each spawned entity has `PhysicsBody.rapierBody` defined. |
| Transform sync | ECS Position matches Rapier translation after frames. |
| Collision dedup intact | Existing collision tests still pass (or new synthetic test). |
| System API conformity | No `update` own methods; all use `execute`. |
| Phase ordering | Pre system(s) run before step; post after (assert ordering in test). |
| Deterministic spawn | Repeated tower build produces identical initial coordinates. |
| Coverage | ≥90% for changed modules. |
| No console leakage | Lint / pattern guard passes. |

---
## 6. Hard Constraints (Non-Negotiable)
1. Single authoritative physics step per frame.
2. No raw `console.*`; use shared logger only.
3. System phasing limited to `'pre' | 'post'` (no additional states this task).
4. Deterministic spawn positions (except explicit jitter parameter).
5. Single-step triggers exactly one physics step while remaining paused afterward.
6. Paused state → zero physics steps & zero system executions.
7. Body creation atomic: failure aborts entity insertion (no partial components).
8. No reintroduction of dynamic plugin discovery artifacts.
9. Adapter operations pure (only snapshot writes / reads).
10. Tests simulate frames without depending on real `requestAnimationFrame` timing.
11. Coverage guard enforced by existing `coverage-guard` script.
12. Commit messages for this task prefixed `feat(task-15):` via safe commit.
13. No double registration: calling `registerGenerated` again after readiness is a no-op (already guarded) — test asserts warning path if attempted.
14. Gravity/timestep configurable; tests respect current defaults (1/60s, -9.81 Y).
15. Lint & pattern guard pass (no banned patterns) before commit.

---
## 7. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Accidental double step reintroduced later | Explicit test + single owner comment near loop. |
| Collision features still inert (no bodies) | Body creation added; ensure basic collider for shape. |
| Performance overhead from phasing | Minimal system count; documented for future profiling. |
| Refactor leaves stray `update` method | Conformity test fails build. |
| Test flakiness due to floating precision | Use deterministic expected displacement with tolerance 1e-4. |

---
## 8. Out of Scope / Follow-Up Tasks
- Task 16: Populate & validate collision + active body adapter snapshots for UI/analytics.
- Task 17: TransformSync or mesh auto-updater enhancements (if still required).
- Task 18: Fixed-step accumulator & interpolation for rendering smoothness.

---
## 9. Developer Workflow & Safe Commit Protocol
1. Write failing tests (Section 4 steps 1–5).  
2. Run: `npm run pre-change`.  
3. Implement code changes iteratively (small commits optional locally).  
4. Run: `npm run safety-check`.  
5. Safe commit:  
   `npm run safe-commit -- -m "feat(task-15): enable live rigid body simulation (gravity, pause, step)"`  
6. If additional refinements: repeat pre-change + safe-commit.

All commits MUST use safe commit path — do not bypass gating scripts.

---
## 10. Definition of Done
- All acceptance criteria + hard constraints satisfied.
- New & existing tests green via `npm run safety-check`.
- Document (this file) finalized & committed.
- Visual manual check: blocks fall, pause freezes, single-step advances one frame.
- No dynamic discovery code resurrected.

---
Prepared: 2025-09-25
