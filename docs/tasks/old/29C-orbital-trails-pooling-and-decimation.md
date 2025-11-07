# Task 29C – Orbital Trails with Pooling and Decimation (Plugin-Only)

Objective
- Visualize orbital paths using pooled small sphere meshes with decimation and max length limits; provide user controls.

Scope
- No instancing in core; rely on GraphicsManager `addMesh/updateMesh/removeMesh/getMesh`.

Constraints
- Pattern guard; headless-safe. Avoid geometry churn; prefer ID reuse.

Plan (no implementation here)
- Maintain `Map<bodyId, TrailPool>` of mesh IDs; ring-buffer reuse up to `maxPoints` per body.
- Record every N frames (`decimation`); clamp pool length. Expose `showTrails`, `trailLength`, `decimation` via control panel.
- Use mesh.scale to render small points; geometry segment count remains default.

Checklists
- Analysis: pool sizing heuristics; global caps; default decimation (e.g., 4).
- Tests: pool reuse (stable IDs), bounds enforcement, decimation adherence; CI smoke perf.

Acceptance criteria
- Baseline scenario (≤ 8 bodies × ≤ 300 points): frame time within CI budget.
- No unbounded memory; per-body pool ≤ `maxPoints`.

Risks & mitigations
- Performance under heavy loads → decimation + global caps; consider batching API later.

Metrics
- Average frame time; active trail points; memory footprint delta.

Links
- See master analysis: `29-rendering-system-gap-analysis.md` Phase C & Operational contracts.
