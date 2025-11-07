# Task 29A – Dynamic Lighting (Plugin-Only)

Objective
- Reposition existing DirectionalLight each frame based on the Sun’s ECS position using the `scene` in `IRenderer.update`. Keep emissive sun material and optional dark background for contrast.

Scope
- No core changes. No creation of new lights. Read-only scene traversal and safe property updates.

Constraints
- THREE.js pattern guard: no THREE construction in plugin.
- Use existing AU-to-scene scale preserved in renderer.
- Headless-safe: must not throw if lights/materials absent/mocked.

Plan (no implementation here)
- Locate and cache DirectionalLight from `scene.children` (first match); if none, optional `graphics.ensureInfrastructure()` once.
- Compute scene-space sun position (AU-to-scene scale) from ECS.
- Update `dirLight.position` and `dirLight.target.position` (towards origin); call `dirLight.target.updateMatrixWorld()` guarded.
- Keep intensity/color unchanged unless explicitly configured; position-only by default.

Checklists
- Analysis: Sun detection strategy; confirm existing scale constants.
- Implementation outline: cache light, transform positions, guarded updates, infra ensure fallback.
- Test plan: angular error ≤ 5°; headless scene without lights; multiple lights caches first.

Acceptance criteria
- Direction follows sun within ±5°.
- No guard violations; headless tests pass; default lighting intact when plugin idle.

Risks & mitigations
- Missing light → ensureInfrastructure; otherwise no-op.
- Multiple lights → use first, document behavior.

Metrics
- Angular error distribution under motion; zero-throw count in headless.

Dependencies
- Uses `GraphicsManager.getScene()` via RenderOrchestrator-provided scene; MaterialManager for emissive sun.

Links
- See master analysis: `29-rendering-system-gap-analysis.md` Phases A & Operational contracts.

---

Progress (2025-10-05)
- Implementation added in `src/plugins/solar-system/rendering/DynamicLightingRenderer.ts` and registered via `src/plugins/solar-system/index.ts`.
- Test coverage added in `src/plugins/solar-system/__tests__/rendering/DynamicLightingRenderer.test.ts`.
- Jest run confirms all tests for this task pass (3 tests):
	- Aligns directional light toward sun within ≤ 5° (validated via position and direction check)
	- Headless-safe when no lights are present (no-throw + optional ensureInfrastructure invoked)
	- Multiple lights present: first light cached and updated; others remain unchanged

What’s Done
- No THREE construction inside the plugin; only reads/updates existing scene objects.
- Uses AU-to-scene-scale consistent with `SolarSystemRenderer` (1 AU → 5 scene units).
- Finds and caches first `DirectionalLight` in `scene.children`; invalidates cache if removed.
- Optional `ensureInfrastructure()` invoked at most once if no light found, then retry.
- Updates `dirLight.position` to sun scene-space position; sets `dirLight.target` to origin and calls `updateMatrixWorld()` if available.
- Leaves intensity/color unchanged by default.
- Headless-safe guards around all optional operations.

Still Needed / Follow-ups
- Documentation: Brief usage note in Solar System docs about dynamic lighting behavior and “first light” policy.
- Optional: Add a configuration toggle to enable/disable dynamic lighting from control panel or parameters (currently always active when renderer is registered).
- Optional: Dark background preset for higher contrast, behind a non-default toggle (out of scope for plugin-only change but worth tracking).
- Optional metric: Add runtime metric sampling for angular error distribution to `SolarSystemMetricsSystem` (currently verified by unit tests only).

Acceptance Criteria Status
- Direction follows sun within ±5° → Met (unit test validates).
- No guard violations; headless tests pass → Met (unit test validates no-throw path).
- Default lighting intact when plugin idle → Met by no-op behavior when sun/light absent and by position-only updates.

Notes
- The renderer is registered from the plugin (`index.ts`) via the render orchestrator; it requires the orchestrator to be present to run in-app. In headless tests, the renderer is exercised directly.
- Behavior with multiple lights is deterministic (first directional light only) and documented here.
