# Graphics Flexibility Roadmap – Tasks and Acceptance Criteria (2025-10-07)

This roadmap turns the deep-dive findings into actionable tasks. Each task includes scope, acceptance criteria, risks, and migration notes. Sequence is ordered for low risk and high leverage.

## Phase 1 – Safer surfaces and headless readiness

1. Defer DOM binding in GraphicsManager
- Scope: Accept optional mount element or selector; perform DOM attachment in start() instead of constructor. Guard window/document reads.
- AC:
  - GraphicsManager can be constructed in headless tests without throwing.
  - start() attaches renderer to provided element (or body) and renders.
  - Existing Studio bootstrap passes the container explicitly.
- Risks: Minor bootstrap changes. Provide default behavior for current tests.

2. Strengthen RenderingHost indexing
- Scope: Maintain an internal Map<string, Object3D>; keep it in sync on add/remove; migrate getObject to O(1).
- AC:
  - addObject/removeObject/getObject run in O(1) average time.
  - getObjectIds() returns consistent ids after add/remove/clear.
  - Unit tests added under src/core/__tests__/RenderingHost.indexing.test.ts.
- Risks: Low; keep legacy linear scan as fallback if userData missing.

## Phase 2 – Extensible geometry

3. GeometryFactory registry
- Scope: New core service: registerGeometryFactory(kind: string, factory), createGeometry(kind, params). Default factories for cube/sphere/cylinder.
- AC:
  - addMesh(kind) delegates to registry; cylinder renders through addMesh.
  - Plugins can register a new kind (e.g., "capsule") and addMesh("capsule") works.
  - Tests: core unit tests for registry; plugin-style test registering a custom factory.
- Risks: Medium; touch addMesh and createPhysicsObject alignment.
- Migration: Keep backwards compatibility for existing kinds.

## Phase 3 – Material policy strategy

4. MaterialPolicy interface and pluggable strategy
- Scope: Define IMaterialPolicy with createMaterial(id, kind, hints) and applyTo(mesh, hints) methods. Implement CoreDefaultPolicy and NeutralPolicy mirroring current behavior.
- AC:
  - GraphicsManager delegates material creation to current policy; default matches existing visuals.
  - Solar System plugin can supply hints (emissive desired) and see them applied at creation time in a test.
  - Policy can be swapped at runtime; existing meshes updated per policy change (preserve existing setAppearancePolicy semantics).
- Risks: Medium; ensure highlight logic remains compatible.

## Phase 4 – Instancing and pooling

5. Instanced rendering API (slice 1)
- Scope: Introduce addInstanced(kind, count, perInstanceTransforms) and updateInstanceTransform(id, index, transform). Begin with cube/sphere only.
- AC:
  - Rendering N=1000 cubes as instances uses a single draw call per kind and passes smoke tests.
  - Unit tests validate instance count and transform updates (headless-safe with mocks).
- Risks: Medium/High due to WebGL details; gate behind feature flag.
- Migration: Keep per-mesh path; allow plugins to opt-in.

6. Object pooling and disposal hooks
- Scope: Provide acquireMesh/releaseMesh hooks for pooled geometries/materials; expose disposeUnused().
- AC:
  - Basic pool metrics visible via logger; no leaks across build/reset cycles.
  - Tests simulate create/remove cycles and assert reduced allocations.
- Risks: Medium; careful with Three.js disposal.

## Phase 5 – Plugin ergonomics and docs

7. RenderingHost plugin surface doc and examples
- Scope: Add docs and samples for addObject/setTransform lifecycle; discourage direct GraphicsManager coupling.
- AC:
  - New docs page with examples; CI link check passes.
- Risks: Low.

8. Core asset services extraction
- Scope: Extract TextureManager and LightingManager patterns to core optional services and publish them via CoreServiceBag.
- AC:
  - Plugins can consume core TextureManager; Solar System keeps its specialization but can adopt core service.
- Risks: Medium; public API surface expansion.

---

## Estimates (very rough)
- Phase 1: 1.5–2.5 days
- Phase 2: 2–3 days
- Phase 3: 3–5 days
- Phase 4: 5–8 days (slice over sprints)
- Phase 5: 1–2 days

## Tracking and Ownership
- Tech Lead: Graphics domain owner
- Dev Owners: Core + Plugin maintainers (shared)
- QA: Extend existing jest suites; add headless safety tests

## Open Questions
- How much of instancing should be generalized vs. per-plugin strategy?
- Should material hints be typed per kind, or generic key/value?
- RenderingHost relation to IGraphicsManager long-term: converge or keep parallel surfaces?
