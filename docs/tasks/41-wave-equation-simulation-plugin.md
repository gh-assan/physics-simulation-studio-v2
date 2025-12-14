# Task 41 – Wave Equation (2D Surface) Simulation Plugin

**Status**: 🚧 In Progress  
**Owner**: GitHub Copilot  
**Target Branch**: `waves-sim`  
**Document Date**: 2025-12-14  
**Breaking Change**: ❌ NO (additive)  
**Risk Level**: 🟢 LOW–MED (new plugin + perf/visual update rate)

---

## 🎯 Goal

Add a new simulation plugin implementing a **2D wave equation surface** (interactive ripples) using the existing ECS + renderer helper infrastructure.

The plugin must:
- Integrate cleanly with `BaseSimulationPlugin`.
- Simulate a 2D scalar field $u(x,y,t)$ over a grid and render it as a surface.
- Provide UI controls to tune wave parameters and inject impulses.
- Be deterministic for a fixed seed + fixed sequence of user actions.

---

## ✅ Definition of Done (Acceptance Criteria)

- [x] Plugin folder exists at `src/plugins/waves/` with a working `index.ts` export.
- [x] `manifest.json` exists and `npm run gen:plugins` includes the new descriptor.
- [x] Wave update is stable (no NaNs) within defined parameter limits.
- [x] Rendering updates correctly (surface geometry reflects field values).
- [x] Cleanup works on plugin deactivation (renderer cleared via `BaseSimulationPlugin`).
- [x] Control panel provides:
  - [x] pause/resume
  - [x] reset
  - [x] impulse injection action (“Pulse”)
  - [x] parameters: grid size (bounded), wave speed, damping, impulse strength, impulse radius
- [x] Tests exist and pass for:
  - [x] core step correctness invariants (zero state remains zero)
  - [x] determinism for identical inputs
  - [x] basic stability guardrails (NaN protection + bounded damping)
- [x] `npm run pre-change` and the affected test suite pass.
- [x] Minimal documentation exists describing how to run and verify.

---

## 🧾 Progress Log

- 2025-12-14: Created planning task doc (this file).
- 2025-12-14: Added plugin skeleton + `manifest.json` (registered via `gen:plugins`).
- 2025-12-14: Added TDD wave step module + tests (`WaveEquation2D`).
- 2025-12-14: Added ECS components (`WaveGrid`, `WaveField`, `WaveRuntime`) + `ensureWavesEntity` + `WaveTickSystem` with tests.
- 2025-12-14: Added `IControlPanelProvider` (pause/reset/pulse + parameters) with tests.
- 2025-12-14: Added `WavesSurfaceRenderer` with headless rendering test.
- 2025-12-14: Added minimal plugin README (`src/plugins/waves/README.md`).

---

## 🧩 Architecture Fit (Repo Patterns)

Follow the documented conventions:
- Guide: `docs/guides/creating-new-simulation.md`

Core patterns to use:
- Plugin base: `BaseSimulationPlugin`
- ECS:
  - `World.getEntities()`
  - `System.execute(entities, deltaMs)`
- Rendering:
  - Prefer `BaseRenderer` from `@core/plugin-helpers/renderers`
  - Use `renderingContext.geometry.acquire(...)`
  - Use `renderingContext.materials.create(...)`
- UI integration:
  - Prefer `IControlPanelProvider` for grouped parameters + actions
- Lifecycle:
  - rely on `BaseSimulationPlugin` cleanup (`renderer.clear()` + `onCleanup()`)

---

## 📦 Deliverables

- `src/plugins/waves/manifest.json`
- `src/plugins/waves/index.ts` (exports `WavesPlugin`)
- ECS:
  - components for grid config + wave state
  - systems for stepping + ticking + impulse injection
- Rendering:
  - surface renderer (mesh geometry updated from field)
- UI:
  - control panel provider (pause/reset/impulse + parameters)
- Tests:
  - stepping invariants, determinism, basic stability checks
- Docs:
  - short run/verify instructions (either plugin README or doc entry)

---

## 🎛️ Planned Parameters (Defaults + Bounds)

These are the initial parameters exposed via `IControlPanelProvider`. Bounds are chosen to keep performance reasonable and to avoid obvious stability blow-ups.

- `gridWidth`: default **64**, min **16**, max **128**, step **1**
- `gridHeight`: default **64**, min **16**, max **128**, step **1**
- `tickHz`: default **30**, min **1**, max **120**, step **1**
- `waveSpeed` ($c$): default **1.0**, min **0.0**, max **5.0**, step **0.1**
- `damping`: default **0.02**, min **0.0**, max **0.2**, step **0.01**
- `impulseStrength`: default **1.0**, min **0.0**, max **10.0**, step **0.1**
- `impulseRadius`: default **1**, min **0**, max **10**, step **1**

Stability note (implementation detail): keep $r = c\,\Delta t/\Delta x$ small (CFL-ish) by constraining the above ranges and/or clamping effective step params.

---

## 🗺️ Implementation Plan (Trackable)

### Phase 0 — Setup & guardrails

- [x] Confirm protocol green: `npm run pre-change` (must pass before code changes)
- [x] Create task-local test command:
  - `npm test -- --testPathPatterns=src/plugins/waves --verbose`

### Phase 1 — Plugin skeleton + registration

- [x] Create folder `src/plugins/waves/`
- [x] Add `manifest.json`:
  ```json
  {
    "id": "waves",
    "main": "./src/plugins/waves/index.ts",
    "exportName": "WavesPlugin",
    "displayName": "Wave Equation (2D Surface)"
  }
  ```
- [x] Implement minimal `WavesPlugin extends BaseSimulationPlugin`:
  - [x] `getName()`
  - [x] `createSystems()` (tick system)
  - [x] `createRenderers()` (surface renderer)
- [x] Run `npm run gen:plugins` and verify descriptor registration

### Phase 2 — Core wave step (TDD, pure module)

**Design decision**: represent the surface as a fixed grid with two time buffers.

- State buffers:
  - `uPrev[]` (at $t-Δt$)
  - `u[]` (at $t$)
  - compute `uNext[]` (at $t+Δt$)

- [x] Add pure stepping module (no ECS, no rendering):
  - `stepWave2D(state, params): nextState`
  - includes damping and stable parameter clamping

- [x] Tests first (RED):
  - [x] “all zeros stays zero”
  - [x] impulse at center produces symmetric ripple (one step)
  - [x] determinism for identical inputs
- [x] Implement minimal step to pass tests (GREEN)

### Phase 3 — ECS integration

- [x] Components:
  - [x] `WaveGrid` (width, height, spacing)
  - [x] `WaveRuntime` (paused, tickHz, accumulatorMs, waveSpeed, damping)
  - [x] `WaveField` (buffers uPrev/u)

- [x] Systems:
  - [x] `WaveTickSystem` (accumulator, steps at tick rate)
  - [ ] `WaveImpulseSystem` (optional; current MVP applies impulse directly)

- [x] Tests first:
  - [x] tick advances only when not paused
  - [x] reset clears field (via control panel action)

### Phase 4 — Rendering

**Simplest reliable approach**: one `PlaneGeometry` with vertex heights updated each frame (or each step).

- [ ] Implement `WavesSurfaceRenderer extends BaseRenderer` targeting a single wave entity
- [ ] `createMeshForEntity`:
  - acquire plane geometry sized to grid
  - create material with standard policy
- [ ] `updateMesh`:
  - write wave heights into geometry position attribute (Y)
  - recompute normals (only if needed; gate behind a flag for perf)

- [ ] Tests (headless):
  - [ ] renderer creates a mesh
  - [ ] updateMesh does not throw with typical grid sizes

### Phase 5 — UI controls via `IControlPanelProvider`

- [ ] Controls:
  - [ ] Pause/Resume
  - [ ] Reset
  - [ ] “Drop/Pulse” impulse action (center or cursor-based if available)

- [ ] Parameters (bounded):
  - [ ] `gridWidth`, `gridHeight` (limits to protect perf)
  - [ ] `tickHz`
  - [ ] `waveSpeed`
  - [ ] `damping`
  - [ ] `impulseStrength`

- [ ] Wire controls to ECS state + event bus (impulse queue)

### Phase 6 — Documentation & verification

- [ ] Add minimal instructions:
  - how to enable the plugin in Studio
  - recommended defaults (safe stable values)
  - quick manual verification checklist (drop impulse → ripple propagates and dampens)

---

## 🔎 Notes / Open Questions (keep minimal)

- Boundary mode: clamp edges (fixed) vs wrap vs reflective. Default to simplest (fixed/clamped).
- Rendering performance: updating all vertices each tick is fine for modest grids; enforce parameter bounds accordingly.
