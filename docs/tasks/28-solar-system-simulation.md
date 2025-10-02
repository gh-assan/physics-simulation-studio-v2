# Task 28: Solar System Simulation Plugin

## Objective
Introduce a modular solar system simulation plugin capable (initial phase) of stable Sun–Earth orbital motion with acceptable energy conservation and period accuracy, implemented strictly within the plugin directory without modifying core engine code.

## Current Phase (v1)
- Two-body (Sun fixed as central massive body) using velocity Verlet integration.
- Energy drift goal (initial gate): < 2% over one simulated year.
- Orbital period approximation goal: within 5% of sidereal year (365.25 days) – achieved.
- Architecture extracted into dedicated `SolarSystemEngine` to avoid monolithic plugin file growth.

## Implemented Architecture
```
plugins/solar-system/
  index.ts                # Plugin entry – registers runtime loop & control panel
  physics/
    engine/
      SolarSystemEngine.ts  # Core state container + integration loop + period tracking
    integrators/
      VelocityVerletIntegrator.ts  # Future pluggable integrator (not yet swapped in)
    __tests__/
      SolarSystemEngine.initialization.test.ts
  __tests__/
    TwoBodyOrbit.integrator.test.ts
```

### Engine Responsibilities
- Holds body state (currently central + orbiters) – simple array of structs (AoS).
- Performs substepped velocity Verlet to reduce numerical drift (`maxSubDt = 900s`).
- Tracks cumulative unwrapped angular displacement to detect first full orbit.
- Computes total (kinetic + potential) energy (central-mass approximation).

### Plugin Responsibilities
- Time scaling (control panel parameter).
- Lazy engine instantiation with canonical Sun/Earth initial conditions.
- Pass-through helpers (`getTotalEnergy`, `getLastMeasuredPeriod`) used by tests (non-public API contract long term).

## Deviation Log
| Deviation | Rationale | Impact | Future Action |
|-----------|-----------|--------|---------------|
| Extracted dedicated `SolarSystemEngine` early | Prevent code bloat in `index.ts`, enable future N-body & integrator swapping | Cleaner test surface, easier extension | Formalize engine interface & register as service later |
| Added substepping (15 min) in first iteration | Mitigate energy drift at 1h external tick size without shrinking scheduler dt globally | Slight performance cost | Make substep size adaptive (error-controlled) |
| Period detection via cumulative angle (|delta| sum) | Original sign / wrap methods produced half / inconsistent periods | Reliable first-orbit measurement | Replace with pericenter detection for eccentric orbits |
| Inline integration still in engine (integrator class unused) | Quicker path to GREEN; integrator abstraction scaffold created | Minor duplication risk | Wire engine to strategy pattern for integrators |
| Test helpers exposed directly on plugin | Expedite TDD without expanding core APIs | Leaky abstraction in tests | Migrate tests to engine-focused ones only |

## Metrics / Validation
(Observed locally after refactor – documented qualitatively because automated numeric logging not yet added):
- Period relative error < 5% gate (test green).
- Energy drift < 2% gate (test green) after substepping & correct initial energy capture.

## Known Limitations / Next Steps
1. Only central-mass gravity (no planet-planet interaction). -> Add full pairwise Newtonian sum (O(n^2)) with optional Barnes–Hut later.
2. No unit conversion / scaling layer for UI (raw SI values). -> Introduce formatting utilities.
3. No adaptive time step. -> Add error-estimated adaptive integrator (e.g., RKF45) option.
4. Engine uses Array-of-Structs; may prefer Struct-of-Arrays for SIMD/cache once body count increases.
5. Lacks per-body orbital element extraction (semi-major axis, eccentricity). -> Add diagnostics module.
6. Single integrator path; integrator abstraction not yet applied. -> Inject chosen integrator via engine options.
7. No rendering / visual layer yet. -> Add system that feeds positions to a scene graph component.

## Acceptance (Phase v1 Complete When)
- [x] Tests for period & energy pass with gates.
- [x] Engine initialization test passes.
- [x] No core or shared interface modifications required.
- [x] Documentation (this file) created.

## Planned Tightening (Future Phases)
| Metric | Current Gate | Target (Phase v2) | Target (Phase v3) |
|--------|--------------|-------------------|-------------------|
| Period Error | <5% | <1% | <0.1% |
| Energy Drift (1 year) | <2% | <0.5% | <0.05% |
| Bodies Supported (performance) | 2 | 25 (O(n^2)) | 1k (Barnes–Hut) |

## Rollback Strategy
If instability or regression appears:
1. Disable engine substepping (revert to previous commit) while keeping plugin scaffold.
2. Re-run safety scripts and baseline tests.
3. If architectural extraction itself causes issues, re-instantiate minimal two-body inline (kept in git history) and file an issue for structured re-extraction.

## Open Questions
- Where to publish engine diagnostics (studio overlay vs. control panel)?
- Should the engine live eventually in a shared physics namespace for reuse across plugins?
- What abstraction boundary for integrators (function vs class vs system)?

---
Document created: 2025-10-02

## Progress Update (2025-10-03)
### Done Since Initial Draft
- Extracted and wired `VelocityVerletIntegrator` into `SolarSystemEngine` (engine delegates instead of duplicating integration logic).
- Added substepping + improved cumulative angle period detection (first-orbit measurement stable within gate).
- Unified all plugin-related tests under a single `src/plugins/solar-system/__tests__/` directory (removed scattered `tests/` and nested `physics/__tests__`).
- Removed obsolete RED-phase guard code from orbital test (no longer depends on internal method names).
- Added legacy engine initialization verification test alongside plugin & orbital tests.

### Current Test Suite
| Test | Purpose |
|------|---------|
| `SolarSystemPlugin.test.ts` | Verifies loop registration & control panel parameter behavior |
| `TwoBodyOrbit.integrator.test.ts` | Validates orbital period & energy drift bounds |
| `SolarSystemEngine.legacy-initialization.test.ts` | Ensures engine API & energy calculation function |

### Pending / Future
- Introduce multi-body interactions (full pairwise gravity) before tightening error gates.
- Add diagnostics harness for orbital parameters.
- Consider adaptive step integrator option for Phase v2 accuracy goals.

## Progress Update (2025-10-03 - Dedup & Quality Gates)
### Added / Changed
- Refactored integrator with shared `accel` helper and introduced shared `BodyState` type to reduce structural duplication.
- Simplified engine substep loop & extracted period detection helper, eliminating repeated integration patterns.
- Consolidated engine initialization tests into a single `SolarSystemEngine.initialization.test.ts` (legacy duplicate replaced with a skipped placeholder earmarked for removal after baseline stabilization).
- Resolved duplication gate failures; latest safety check passes with no new duplicated blocks.

### Rationale
Early integrator/engine parallel evolution triggered the clone detector. Shared type + helper extraction reduced semantic overlap without premature generalization.

### Next Immediate Step
Remove the skipped legacy placeholder test file entirely after one successful commit cycle to avoid lingering noise in reports.

### Maintenance (2025-10-03 Later)
- Removed deprecated `SolarSystemEngine.legacy-initialization.test.ts` (previously skipped) after duplication baseline stabilized.

