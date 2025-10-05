# Task 29B – Material Enhancement Without Textures (Plugin-Only)

Objective
- Improve readability by applying color/emissive properties to existing mesh materials (single and multi-material), without creating THREE resources.

Scope
- No textures; no THREE constructors in plugin. Use `MaterialManager` to apply compatible fields and set `needsUpdate`.

Constraints
- Pattern guard compliance; headless-safe behavior.
- Support both `THREE.Material` and `THREE.Material[]`.

Plan (no implementation here)
- Detect material vs. material[]; iterate submaterials safely.
- Apply `color`, `emissive`, `emissiveIntensity` when present; set `needsUpdate` accordingly.
- Store minimal `userData.materialConfig` for inspection.

Checklists
- Analysis: compatibility matrix for Lambert/Phong/Standard; skip unsupported fields.
- Tests: single/multi-material updates; missing fields skipped safely; cache size and dispose.

Acceptance criteria
- `userData.enhanced === true` and visual fields updated without throws in headless.
- Multi-material support verified by tests.

Risks & mitigations
- Incompatible materials → skip fields safely; log only in dev if needed.

Metrics
- Number of enhanced meshes; cache hits in `MaterialManager`.

Links
- See master analysis: `29-rendering-system-gap-analysis.md` Phase B & Operational contracts.
