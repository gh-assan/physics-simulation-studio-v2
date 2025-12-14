# Task 40 – Conway’s Game of Life Simulation Plugin

**Status**: 🚧 In Progress  
**Owner**: GitHub Copilot  
**Target Branch**: `game-of-life-sim`  
**Document Date**: 2025-12-14  
**Breaking Change**: ❌ NO (additive)  
**Risk Level**: 🟢 LOW–MED (new plugin + rendering perf considerations)

---

## 🎯 Goal

Add a new simulation plugin implementing **Conway’s Game of Life** using the existing ECS + renderer helper infrastructure.

The plugin must:
- Integrate cleanly with `BaseSimulationPlugin`.
- Render a configurable grid of cells.
- Provide UI controls to:
  - start/pause
  - step one generation
  - reset / randomize
  - tune grid size and tick rate
  - pick common presets (optional)
- Be test-driven and deterministic.

---

## ✅ Definition of Done (Acceptance Criteria)

- [ ] Plugin folder exists at `src/plugins/game-of-life/` with a working `index.ts` plugin export.
- [ ] `manifest.json` exists and `npm run gen:plugins` includes the new descriptor.
- [ ] Simulation updates are deterministic for a fixed seed.
- [ ] Visuals render correctly and cleanup works on plugin deactivation.
- [ ] Core gameplay rules are correct (birth/survival rules).
- [ ] Tests exist and pass for:
  - rule correctness (blinker, block, glider)
  - step determinism
  - performance guardrails for medium grid sizes (basic)
- [ ] `npm run pre-change` and the affected test suite pass.
- [ ] Minimal documentation exists for how to run and verify.

---

## 🧾 Progress Log

- 2025-12-14: Re-ran `npm run pre-change` (green).
- 2025-12-14: Added plugin skeleton (`src/plugins/game-of-life/index.ts`) compatible with generated plugin factories.
- 2025-12-14: Added RED tests for rule engine patterns (block, blinker, glider).
- 2025-12-14: Implemented `nextGeneration()` and got GREEN tests + lint.
- 2025-12-14: Added `manifest.json` and regenerated plugin descriptors.
- 2025-12-14: Added ECS components (`GameOfLifeGrid`, `GameOfLifeRuntime`) and `GameOfLifeTickSystem` with tests.
- 2025-12-14: Added `ensureGameOfLifeEntity()` helper and wired plugin setup to ensure a grid entity exists.
- 2025-12-14: Added `GameOfLifeRenderer` (InstancedMesh) with a headless RenderingContext test.
- 2025-12-14: Added `IControlPanelProvider` (pause, tickHz, step, clear, deterministic randomize).
- 2025-12-14: Added `GameOfLifeCreationService` + tests (UI-state creation + deterministic randomize) and wired it into the plugin.

---

## 🧩 Architecture Fit (Repo Patterns)

This plugin should follow the documented conventions:
- Guide: `docs/guides/creating-new-simulation.md`

Core patterns to use:
- Plugin base: `BaseSimulationPlugin`
- ECS:
  - `World.getEntities()`
  - `System.execute(entities, deltaMs)`
- Rendering:
  - `BaseRenderer` from `@core/plugin-helpers/renderers`
  - use `renderingContext.geometry.acquire(...)`
  - use `renderingContext.materials.create(...)`
- UI integration:
  - Prefer `IControlPanelProvider` for actions (pause/step/reset/randomize)
  - Optionally provide `IParameterSchema` for simple knobs
- Lifecycle:
  - rely on `BaseSimulationPlugin` cleanup (renderer `.clear()` + `onCleanup()`)

---

## 📦 Deliverables

- `src/plugins/game-of-life/manifest.json`
- `src/plugins/game-of-life/index.ts` (exports `GameOfLifePlugin`)
- ECS:
  - components for cell state + grid config
  - systems for stepping + ticking
- Rendering:
  - renderer for cells (instanced or mesh-per-cell; start simple, then optimize if needed)
- UI:
  - control panel provider with actions + parameters
- Tests:
  - rule tests for known patterns
  - determinism tests
- Docs:
  - `src/plugins/game-of-life/README.md` or a short doc under `docs/running/`

---

## 🗺️ Implementation Plan (Trackable)

### Phase 0 — Setup & guardrails

- [x] Confirm protocol green: `npm run pre-change` (must pass before code changes)
- [ ] Create task-local test command:
  - `npm test -- --testPathPatterns=src/plugins/game-of-life`
  - (Verified in practice during development)

### Phase 1 — Plugin skeleton + registration

- [x] Create folder `src/plugins/game-of-life/`
- [x] Add `manifest.json`:
  ```json
  {
    "id": "game-of-life",
    "main": "./src/plugins/game-of-life/index.ts",
    "exportName": "GameOfLifePlugin",
    "displayName": "Game of Life"
  }
  ```
- [x] Implement minimal `GameOfLifePlugin extends BaseSimulationPlugin`:
  - [x] `getName()`
  - [x] `createSystems()` returns empty
  - [x] `createRenderers()` returns empty
- [x] Run `npm run gen:plugins` and verify `src/plugins/__generated__/plugin-descriptors.ts` includes it

### Phase 2 — Data model & rules (TDD)

**Design decision**: represent the grid as either:
- A) One entity with a `Grid` component holding a 2D bitset/boolean array, OR
- B) One entity per cell with `Cell { x, y, alive }`

Recommended: **A (single grid entity)** for performance and simplicity.

- [x] Add pure rule engine module (no rendering, no ECS):
  - `nextGeneration(current: boolean[][]): boolean[][]` or bitset variant
- [x] Tests first (RED):
  - [x] block (still life)
  - [x] blinker (oscillator period 2)
  - [x] glider (moves diagonally)
- [x] Implement minimal rule engine to pass tests (GREEN)

### Phase 3 — ECS integration

- [x] Create component(s):
  - [x] `GameOfLifeGrid` (width, height, cells/buffer)
  - [x] `GameOfLifeRuntime` (paused, tickHz, accumulatorMs)
- [x] Create system(s):
  - [x] `GameOfLifeTickSystem`:
    - accumulates deltaMs
    - advances simulation at configured tick rate when not paused
  - [ ] `GameOfLifeStepSystem` (optional): handles “step once” requests via events
- [x] Tests first:
  - [x] tick system advances the grid after enough time
  - [x] pause prevents stepping
  - [ ] determinism for a fixed seed / fixed initial grid

### Phase 4 — Rendering

Start simple, keep API correct; optimize only if needed.

- [x] Implement `GameOfLifeRenderer extends BaseRenderer`:
  - [x] `shouldRenderEntity` targets the grid entity
  - [x] `createMeshForEntity` creates a visual representation
  - [x] `updateMesh` updates visuals when grid changes

Rendering approach options:
- Option 1 (simplest): mesh-per-live-cell (may be slow on large grids)
- Option 2 (recommended): **Instancing** using `RenderingContext.instancing` (if stable)
- Option 3: single `PlaneGeometry` + texture update (most complex)

Plan:
- [x] Start with a correct instanced rendering approach + tests
- [ ] If performance is unacceptable, add a dedicated perf test and optimize further

### Phase 5 — UI controls via `IControlPanelProvider`

- [x] Implement `getControlPanelProvider()` with:
  - Parameters:
    - [ ] `gridWidth`, `gridHeight` (with sensible limits)
    - [x] `tickHz`
    - [ ] `showGridLines` (optional)
  - Actions:
    - [x] Pause/Resume toggle
    - [x] Step once
    - [x] Reset (clear)
    - [x] Randomize (seedable)

- [x] Wire updates to ECS state and publish `runtime-config-changed` (consistent with other plugins)

### Phase 6 — Entity creation / scene building

For Game of Life, entity creation is usually “initialize grid” rather than “spawn shapes”.

Choose one:
- A) `createFromUIState({ kind: 'game-of-life', ... }, world)` on an `IEntityCreationService`
- B) `getSceneBuilder()` with a scene like `"game-of-life"`

Recommended: **A** (creation service) because it’s simpler and aligns with how `solar-system` creates `solar-system`.

- [ ] Add `GameOfLifeCreationService implements IEntityCreationService`:
- [x] Add `GameOfLifeCreationService implements IEntityCreationService`:
  - [x] `supports(kind)` returns true for `"game-of-life"`
  - [x] `createFromUIState` creates/clears the world’s grid entity
- [x] Plugin returns `getEntityCreationService()`

### Phase 7 — Cleanup & lifecycle

- [ ] Ensure deactivation cleans renderers (BaseSimulationPlugin already does)
- [ ] Ensure world entities are cleared or reset appropriately:
  - [ ] if plugin owns entities, remove them in `onCleanup()` or override `setActive(false)`

### Phase 8 — Documentation + verification checklist

- [ ] Add `src/plugins/game-of-life/README.md` with:
  - [ ] how to run
  - [ ] controls
  - [ ] manual verification steps (block/blinker/glider)

---

## 🧪 Testing Strategy

Minimum unit tests:
- [ ] Rule engine patterns:
  - [x] Still life: block unchanged
  - [x] Oscillator: blinker toggles
  - [x] Glider moves (allow tolerance in bounding box)
- [ ] Tick determinism:
  - [x] fixed initial seed produces deterministic randomization

Optional performance tests:
- [ ] grid 128×128 updates within a threshold (keep threshold generous)

---

## ⚠️ Risks & Mitigations

- **Rendering perf**: mesh-per-cell can be too slow.
  - Mitigation: start correct → then instancing.
- **Determinism**: randomness must be seeded.
  - Mitigation: use a small deterministic RNG (no `Math.random()` in core logic).
- **UI coupling**: avoid importing plugin components in UI.
  - Mitigation: use control panel provider + creation service.

---

## 🚫 Out of Scope (for this task)

- GPU texture-based cellular automata
- Infinite grid / sparse quadtree
- Pattern importing (RLE) UI
- Recording / playback

---

## 🔍 Suggested Milestones

- M1: Plugin loads + descriptor generated
- M2: Rule engine tests passing
- M3: ECS tick + pause/step working
- M4: Renderer displays grid correctly
- M5: Control panel actions and parameters
- M6: Cleanup + docs + all tests green
