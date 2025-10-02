# Task 29: Solar System Activation & Minimal Visualization

> Status: Draft (immediately actionable). Builds on Task 28 by making the Solar System plugin visibly selectable and minimally rendered without altering `src/core/` or `src/studio/` boundaries (except optional, clearly marked adapter hook if absolutely required). Follows TDD + Assistant Protocol.

## Purpose
Task 28 delivered a headless orbital mechanics loop (runtime + metrics) but selecting the plugin in the Studio currently produces no distinct scene change. This task introduces an activation model, simple rendering markers, and proper scene lifecycle so the user can visually experience the solar system prototype when choosing the plugin.

## Objectives (SMART)
| # | Objective | Success Metric | Validation Method |
|---|-----------|----------------|-------------------|
| 1 | Activation gating | Solar loop only ticks when plugin is active | Unit test mocking `setActive` + tick counter |
| 2 | Visual confirmation | Sun + ≥1 planet visibly rendered when active | Manual + screenshot harness (non-failing placeholder) |
| 3 | Scene isolation | Switching away hides solar system visuals within 1 frame | Event-driven integration test |
| 4 | Zero core modifications | No diffs under `src/core/**` & `src/studio/**` (unless optional adapter file explicitly approved) | Git diff check |
| 5 | Deterministic scaling | Bodies positioned using stable scale factor constant | Unit test asserts scale transform |
| 6 | Control panel retained | Existing Time Controls group operates (speeds orbit) | Integration test (period shrinks when timescale >1) |

## Scope (In)
- Add active state flag & API (`setActive(boolean)`) to `SolarSystemPlugin`.
- Guard runtime loop `tick` by active flag.
- Introduce minimal scene builder OR internal visualization bootstrap using `renderingHost` (preferred: scene builder parity with rigid body plugin).
- Add simple mesh markers (basic spheres or cubes) for Sun, Earth, Mars (if Mars path initialized) using scaling constant.
- Provide show/hide logic on activation state change.
- Add tests: activation gating, timescale still functional, visual nodes count (mocked rendering host).

## Scope (Out)
- Orbit trails, lighting realism, textures (reserved for Task 30+ or later Phase 3 of Task 28).
- Adaptive time step or performance optimizations.
- Moons, additional planets beyond current helper bodies.

## Design
### Activation Model
- Plugin exposes `setActive(active: boolean)`.
- Loop early-return if `!active`.
- Visual assets created lazily on first activation (idempotent).
- Deactivation sets `visible = false` (no disposal yet to minimize churn) — future task may recycle or dispose.

### Rendering Strategy
- Use `bag.renderingHost?.getScene()` (Three.js scene) if available.
- Geometry: `SphereGeometry(1, 16, 16)` or fallback `BoxGeometry(1,1,1)`.
- Scale: Each body mesh scaled by `Math.cbrt(mass)/Math.cbrt(MASS_EARTH)` * `BASE_BODY_MESH_SCALE` (constant) to keep relative size hint without extreme disparity.
- Position transform: `mesh.position.set(body.x / AU_SCALE_DIVISOR, body.y / AU_SCALE_DIVISOR, body.z / AU_SCALE_DIVISOR)` each tick.

### Constants
```ts
const AU_RENDER_SCALE = 1 / 1.495978707e11 * 5; // compress astronomical meters into scene units (5 scene units = 1 AU)
const BASE_BODY_MESH_SCALE = 0.2; // tuning constant for visibility
```

### Scene Builder (Optional vs Internal)
Preferred: `SolarSystemSceneBuilder` implementing `ISceneBuilder`:
- `canBuildScene(id)` → true for `"solar-system-default"`.
- `buildScene(id, opts)` → ensures engine + visuals; returns `{ success: true, created: n }`.
Plugin adds `getSceneBuilder()` parity with rigid body plugin so `PluginRegistry` can auto-select if none selected yet.

### Event Integration
Minimal path (no core edits): Activation performed externally via a thin adapter script (`src/plugins/solar-system/activationHook.ts`) imported by studio bootstrap *only if* we choose to add it. For strict zero-studio-change approach: manual activation can be invoked from console for now; however, preferred approach is a **follow-up micro-task** to formalize active plugin concept.

For this task: Provide a test harness that directly calls `setActive(true)` simulating selection.

## Testing Strategy
| Test | Description |
|------|-------------|
| `SolarSystemPlugin.activation.test.ts` | Verifies loop tick suppression when inactive and invocation when active. |
| `SolarSystemPlugin.visual-init.test.ts` | Mocks renderingHost scene; asserts meshes added only once on first activation and hidden on deactivation. |
| `SolarSystemPlugin.timescale-period.test.ts` | Confirms increase in timeScale shortens measured period (approx comparative ratio). |

Mock scene type with minimal API: `{ add(obj), remove(obj)?, children: [] }` and simple mesh stand-ins capturing `visible` & `position`.

## Definitions of Done
- All new tests pass (red→green sequence followed).
- Coverage for new plugin lines ≥90%.
- No `src/core/` or `src/studio/` modifications (unless explicitly approved adapter — default none).
- Selecting plugin manually via console shows bodies (document snippet in Task 28 progress section if needed).
- Documentation: Update Task 28 deviation log referencing Task 29 activation completion.

## Risks & Mitigation
| Risk | Mitigation |
|------|------------|
| Rendering host absent in some environments | Null-check and skip visuals gracefully |
| Scale too large/small | Central scaling constants adjustable; test asserts numeric range |
| Multiple activations cause duplicate meshes | Idempotent guard & stored references array |
| Future trail/texture tasks require refactor | Encapsulate visuals in `SolarSystemVisuals` helper class |

## Implementation Steps
1. Add active flag + `setActive` in plugin; gate tick.
2. Add visuals helper class (`SolarSystemVisuals.ts`).
3. Add scene builder (simple) + `getSceneBuilder()`.
4. Add tests for activation, visuals, timescale effect.
5. Update Task 28 deviation log (line item referencing activation & scaling choices).
6. Safe commit.

## Rollback Strategy
If rendering/activation causes instability, revert plugin to previous commit (loop ungated) — no other subsystems touched.

## Follow-Up Candidates
- Task 30: Orbit trails & camera focus modes.
- Task 31: Expanded dataset (all planets + major moons) with scale management.
- Task 32: Control panel: integrator toggle & mutual gravity UI binding.

---
Prepared: 2025-10-03
