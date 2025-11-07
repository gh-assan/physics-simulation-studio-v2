# Phase 12: Rigid Body Plugin Validation & Certification

Status: PLANNED (Validation Pass Pending)
Owner: TBD
Prerequisites: Phase 11 complete (Rigid Body Plugin implemented & merged)

## Objective
Formally validate that the Rigid Body Simulation Plugin (Phase 11) is production-ready: fully functional, observable, debuggable, performant, deterministic (within tolerances), and integrated cleanly with the Studio architecture. This phase does NOT add new simulation features—its purpose is verification, stabilization, polish, and certification.

## Why This Phase Exists
Although Task 11 delivered the implementation, a dedicated validation pass ensures:
- The documented guarantees (performance, debug zero-cost gating, schema-only configuration) actually hold in practice.
- No regressions have been introduced post-merge.
- All core runtime behaviors are observable through tests or diagnostics.
- Future contributors have a clear baseline and certification report.

## Hard Constraints & Must-Do Requirements (Non-Negotiable)
Violations block completion. Must be enforced by tests, pattern guards, or explicit review checklist.

1. No Functional Drift: No new physics features added—only validation, tiny refactors for testability, or instrumentation.
2. Isolation: Any helper utilities added for validation live under `src/plugins/rigid-body/validation/**` or `test/` helpers—no invasive core edits unless a defect is proven.
3. Deterministic Harness: All timing-sensitive tests use fixed timesteps & mock time (no reliance on real `performance.now()` jitter for assertions).
4. Zero Overhead Debug Mode: When all `DebugFlags` false / absent, the debug system must:
   - Allocate zero new objects per frame in its update path.
   - Not traverse entity lists beyond cheap presence checks.
   - Be proven via a micro allocation counter or spy.
5. Collision Deduplication: Per-frame collision event emission must not emit duplicate (A,B) / (B,A) pairs. Covered by explicit test.
6. Memory Discipline: Performance loop (physics → sync → metrics) must not allocate per entity per frame. At most O(1) temporary allocations.
7. Schema Exclusivity: All parameter-driven behaviors originate from `parameterSchema.ts`. Adding runtime-only hidden parameters is forbidden.
8. Event Contract Stability: Only approved events published (`collision`, `performance-stats`, `rigid-body-debug`, `rigid-body-forces-applied`). No new event names without mini-task justification.
9. Coverage Threshold: ≥ 90% statements for `src/plugins/rigid-body/**` excluding test-only helpers.
10. Diagnostics Availability: A snapshot or log path must expose active physics counts (bodyCount, activeBodies) & last step time for debug tooling.
11. Performance Guard Test: A designated test fails (not warns) if synthetic scenario exceeds defined thresholds.
12. No Raw Console: All logging via shared logger abstraction—no stray `console.*` in plugin runtime path.
13. Rollback Safety: Every change in this phase must be revert-friendly (no destructive asset migrations or interface breaks).
14. Test-First Changes: Any defect fix is accompanied by a failing test added first.
15. No Leaky Rapier Types: External consumers (UI, orchestration) do not touch raw Rapier handles—encapsulation verified by architecture test.

## Must-Do Checklist
- [ ] Add UI interaction test (spawn, select, modify parameter via schema)
- [ ] Add end-to-end scenario test (gravity + collision + metrics + debug toggle)
- [ ] Add allocation discipline test (ensures no per-frame growth)
- [ ] Add collision deduplication stress test (N bodies contacting)
- [ ] Add performance threshold test (synthetic fixed scenario)
- [ ] Add deterministic gravity scenario test (positions within epsilon)
- [ ] Add schema negative tests (invalid ranges rejected)
- [ ] Add debug gating test (overlay system inert when disabled)
- [ ] Add metrics enrichment assertion (physics fields present)
- [ ] Add event contract test (only allowed event names emitted)
- [ ] Add diagnostic snapshot test (expose counts & timings)
- [ ] Add coverage guard configuration (enforce ≥ 90%)
- [ ] Add architectural encapsulation test (no Rapier leakage)
- [ ] Ensure no raw console usage (pattern guard / test)
- [ ] Produce final validation report markdown (artifact)
- [ ] Update tasks README with Phase 12 status

## Scope & Non-Scope
IN SCOPE:
- Tests, diagnostics, minor refactors for testability
- Documentation updates (debugging, performance)
- Safety / determinism enforcement

OUT OF SCOPE:
- New physics features (joints, new shapes)
- UI redesign
- Cross-plugin refactors unrelated to validation

## Validation Dimensions
| Dimension | Goal | Method |
|-----------|------|--------|
| E2E User Flow | Spawning, interaction, and observation work as expected | Manual run-through + automated scenario test |
| Determinism | Stable gravity & collision ordering (within epsilon) | Fixed timestep harness |
| Performance | Step time & loop allocations within bounds | Synthetic perf test + allocation spy |
| Debug Inertness | Zero overhead when disabled | Allocation + invocation count assertions |
| Observability | Metrics & diagnostics accessible | Event inspection + snapshot API |
| API Encapsulation | No Rapier leakage | Static + runtime architectural tests |
| Schema Integrity | All params validated centrally | Negative schema tests |
| Event Hygiene | No unauthorized events | Bus capture & whitelist enforcement |

## Test Plan
### 1. End-to-End Scenario Test
- **Goal**: Verify the complete user-to-engine loop.
- **Steps**:
  1. Scripted UI action: spawn a cube.
  2. Advance N frames.
  3. Assert position changed due to gravity.
  4. Scripted UI action: spawn a second cube to collide with the first.
  5. Advance M frames.
  6. Assert a `collision` event was emitted.
  7. Assert `performance-stats` includes physics metrics.
  8. Scripted UI action: toggle a debug flag.
  9. Assert debug overlay system became active.
  10. Scripted UI action: reset the scene.
  11. Assert all rigid body entities and overlays are gone.

### 2. Deterministic Gravity Test
Create body at height → advance fixed frames → final Y matches expected (± epsilon). Repeat to confirm stability.

### 3. Collision Deduplication Stress Test
Arrange clustered bodies → simulate contact frame → capture events → assert uniqueness set size equals emission count.

### 4. Debug Gating Test
Add entity + DebugFlags all false → run frames → assert zero overlay creations. Toggle one flag → expect overlay count increase.

### 5. Allocation Discipline Test
Instrument update loop (wrap alloc-sensitive sections) → run 120 frames with 300 bodies → assert stable allocation delta (threshold near zero).

### 6. Performance Threshold Test
Synthetic scene (e.g., 500 dynamic bodies) with mocked step timing instrumentation → average physicsStepMs < 4ms (or configured target). Fail if exceeded.

### 7. Metrics Enrichment Test
Simulate sample interval boundary → expect `performance-stats` payload includes physicsStepMs, bodyCount, activeBodies, broadPhasePairs.

### 8. Schema Negative Validation
Attempt creation with: mass < 0.01, restitution > 1, invalid shape dimensions → expect throws.

### 9. Event Contract Test
Capture all published events over scenario → assert set ⊆ allowedEventNames.

### 10. Diagnostics Snapshot Test
Invoke (or add) diagnostic accessor returning body counts & last step ms → assert shape & numeric sanity.

### 11. Architectural Boundary Test
Static scan / runtime assertion: No consumer imports raw Rapier types outside physics engine adapter.

## Tooling / Utilities To Add (If Missing)
- Allocation counter utility (simple wrapper capturing object count deltas or using controlled mocks)
- Deterministic frame runner helper (advance N frames at fixed dt)
- Event capture harness (collect events by name)
- Diagnostics accessor (adapter or bus snapshot filter)

## Acceptance Criteria
All Must-Do checklist items checked AND:
- ≥ 90% coverage for plugin path (excluding test helpers)
- All validation tests passing & stable
- Performance test passes on 3 consecutive runs
- Debug system verified zero cost when disabled
- No forbidden events or raw console usage
- Validation report committed summarizing metrics & confirmations

## Deliverables
1. `src/plugins/rigid-body/__tests__/validation/*` test suite
2. `docs/reports/rigid-body-validation.md` (auto or manual summary)
3. Updated `docs/tasks/README.md` with Phase 12 status
4. Optional helpers under `test/helpers/rigid-body/*`

## Reporting Template (For Final Report)
```markdown
# Rigid Body Plugin Validation Report (Phase 12)
Date: YYYY-MM-DD
Commit: <sha>

## Summary
✅ Validation complete – plugin certified production-ready.

## Metrics
- Average physicsStepMs (@ scenario X bodies): <value>
- Allocation delta over 120 frames: <value>
- Collision events (unique pairs): <value>
- Coverage: <value>%

## Checklist Status
(All items from phase doc with final states)

## Notes / Follow-ups
- (Any minor future enhancements)
```

## Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| False confidence if mocks diverge from real engine | Use hybrid tests with partial real integration where feasible |
| Flaky perf thresholds on different machines | Keep timing instrumentation mocked, assert relative not absolute wall time |
| Over-strict allocation assertions | Allow small constant baseline; focus on growth trend |

## Definition of Done
Phase closed when validation report merged, checklist complete, and no open P1 issues against plugin.

---
End of validation planning document (ready for execution).
