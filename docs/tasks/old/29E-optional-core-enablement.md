# Task 29E – Optional Minimal Core Enablement (Last Resort)

Objective
- Introduce minimal, optional core APIs to unlock higher visual fidelity/performance while preserving backward compatibility.

Proposed APIs
- Lighting helper: `setDirectionalLight(position, target?)`, `getDirectionalLight()`.
- Material spec: `applyMaterialSpec(id, spec): boolean` with async texture load and headless-safe behavior.
- Instancing helpers: `createInstancedSpheres`, `updateInstanceTransform`, `disposeInstanced` or simple `addTrailPoint` batching.

Constraints
- Optional usage; plugins must feature-detect. No breaking changes to existing plugins.
- Headless-safe: never throw; return values indicate partial success.

Plan (no implementation here)
- Define interfaces in `IGraphicsManager` and implement in `GraphicsManager` with internal THREE usage.
- Add unit tests for success/failure; ensure no change to default lighting/materials when not used.
- Provide plugin fallbacks if APIs absent.

Checklists
- Analysis: API shape, error handling, logging, performance characteristics.
- Tests: contract tests for apply success/failure, texture load errors, and multi-material support.
- Non-regression: verify legacy plugin behavior unchanged when APIs present.

Acceptance criteria
- APIs are optional, documented, and thoroughly tested; no regressions to existing behavior.
- Texture mapping and/or trail performance measurably improved when used.

Risks & mitigations
- API surface creep → keep minimal and focused; document clear deprecation/compatibility policy.

Metrics
- Texture application success rate; performance gains for trails; duplication/guard compliance maintained.

Links
- See master analysis: `29-rendering-system-gap-analysis.md` Phase E and Minimal core extensions.
