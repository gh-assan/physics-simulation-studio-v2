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
