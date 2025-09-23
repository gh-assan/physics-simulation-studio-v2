# Phase 10: Architecture Remediation & Hardening (TDD)

## Objective
Identify and correct current deviations from the architecture principles defined in `PROJECT_V2_BLUEPRINT.md` and earlier task phases. This phase consolidates cleanup, boundary enforcement, interface strengthening, and elimination of technical debt that risks erosion of architectural integrity.

## Architecture Principles (Reference Extract)
1. Frontend-only runtime (no Node-only APIs in browser path)
2. Clear separation of concerns: Physics vs Rendering vs UI vs ECS orchestration
3. Centralized orchestration (`RenderOrchestrator`, `VisibilityOrchestrator`)
4. Plugin-based extensibility (self-contained, schema-driven, no central parameter registry)
5. Data-driven & serializable state (entities/components should be JSON-friendly)
6. Minimal, stable interface contracts (no leaking concrete implementation details)
7. Logger abstraction instead of raw `console.*` in production-facing code
8. TDD discipline + avoidance of untested behaviors / silent fallbacks
9. Avoid tight coupling between Studio and low-level managers beyond interfaces
10. Clean dependency direction: `Studio` coordinates, core systems implement; plugins depend on interfaces not concrete classes.

## Detected Violations & Issues
| ID | Category | Description | Impact | Severity |
|----|----------|-------------|--------|----------|
| V1 | Logging | Raw `console.log/info/warn/error` in `PhysicsEngine`, `PluginRegistry` | Bypasses logging abstraction, harder to filter/silence in prod/tests | Medium |
| V2 | Interface Weakness | `IPhysicsEngine.getWorld(): unknown` returns concrete Rapier world later; forces casting downstream | Reduces type safety & clarity; encourages leaky abstractions | Medium |
| V3 | Node API in Frontend Path | `PluginRegistry` uses `fs` and `path` directly (browser-incompatible) | Breaks frontend-only principle if executed in browser runtime | High |
| V4 | Broad Dynamic Import Pattern | `PluginRegistry` selects first export heuristically | Fragile; undermines explicit contract of plugin entry point | Medium |
| V5 | Silent Error Swallowing | Multiple `try { } catch {}` blocks suppress actionable failure modes (e.g., plugin load) | Makes debugging harder; hides test-detectable regressions | Medium |
| V6 | Orchestrator Scope Drift | `RenderOrchestrator` delegates collision flash updates via type-cast hack `(graphicsManager as any)` | Leaks implementation detail; violates clean boundary | Low |
| V7 | UI System Responsibility Creep | `UIManager.createPhysicsObject` constructs ECS entities (domain logic) | Couples UI layer with ECS creation logic; hinders plugin extensibility | High |
| V8 | ECS Missing Removal / Reset API | `World` lacks `removeEntity`, `clear`, causing ad-hoc reset logic in `Studio.resetScene()` | Workarounds & reflection hacks, error-prone | Medium |
| V9 | Parameter Inspector Lifecycle | `PropertyInspectorSystem` disposes entire pane each frame/run | Inefficient; risks blowing away other UI folders (violates orchestrated visibility) | Medium |
| V10 | Selection & Drag Coupling | `Studio` handles raycasting directly; no dedicated interaction system | Hard to test/extend (e.g., future multi-select, gizmos) | Low |
| V11 | Gravity/Timestep Casting | `(this.physics as any)` usage in `Studio.setupUI` | Breaks interface abstraction; type leakage | Medium |
| V12 | Serialization Gap | No canonical serialization/deserialization API for ECS entities/components | Hinders data-driven persistence principle | Medium |
| V13 | Inconsistent Highlight / Flash API | Graphics highlight + collision flash invoked via `as any` | Weak contract; no formal interface methods | Low |
| V14 | Lack of Plugin Parameter Schema Enforcement | `getParameterSchema()` returns `any` | Risk of runtime errors and UI generation inconsistency | Medium |
| V15 | Risky Global Scene Clearing | `resetScene()` removes every scene child indiscriminately | Can remove lights/grid permanently; breaks orchestrator responsibilities | Medium |
| V16 | Missing Tests for Critical Flows | Plugin auto-registration, interaction loop, physics stepping integration partly untested or silently ignoring errors | Regression risk | High |

## Remediation Strategy (High-Level)
Group fixes into focused sub-phases executed with strict TDD (write failing tests first, then implement):

1. Strengthen Interfaces & Contracts (V2, V11, V14, V13)
2. Decouple UI from ECS Entity Creation (V7)
3. Safe, Browser-Compatible Plugin Loading Abstraction (V3, V4, V5, V16)
4. ECS Enhancements: Removal, Clear, Serialization (V8, V12)
5. Logging Standardization & Removal of Raw Console (V1)
6. Orchestrator Boundary Cleanup (V6, V15, V9)
7. Interaction & Selection System Extraction (V10)
8. Persistence & Scene Reset Refactor (V8, V12, V15 combined final polishing)

## Detailed Plan & Tasks
### 1. Strengthen Interfaces & Contracts
- Add `IRawPhysicsWorld` (minimal shape) or expose generic `getWorld<T>()` with bounded type.
- Update `IPhysicsEngine.getWorld(): RapierWorldHandle` (introduce a thin adapter if necessary).
- Create `IHighlighting` interface (methods: `highlightSelection(id|null)`, `flashCollision(ids: string[])`). Implement in `GraphicsManager` and expose through `IGraphicsManager`.
- Replace `any` return in `ISimulationPlugin.getParameterSchema()` with `IParameterSchema | null`.
- Add tests: type-safe usage in `Studio.setupUI` without casts; renderer update passes typed world.

### 2. Decouple UI from ECS Entity Creation
- Introduce `EntityFactory` (or `SimulationEntityFactory`) in core.
- Move logic from `UIManager.createPhysicsObject` into factory (UI calls event or factory wrapper).
- Tests: `UIManager` no longer directly constructs components; factory invoked via event or injected dependency.

### 3. Browser-Compatible Plugin Loading
- Abstract file system access behind `IFileSystemService` with noop / memory impl for browser.
- Refactor `PluginRegistry.autoRegisterPlugins` to accept manifest descriptors injected at startup (dependency inversion) OR use dynamic `import.meta.glob` (Vite) behind an abstraction.
- Remove direct `fs`/`path` usage from runtime path; keep dev-only tooling if needed.
- Replace heuristic 'first export' with explicit expected exported class name from manifest.
- Tests: simulate plugin manifests; assert error paths throw (not swallow) with clear messages.

### 4. ECS Enhancements
- Add `removeEntity(id: string)`, `clear()`, and optional `serialize()/deserialize()`.
- Define `IComponentSerializable` interface (method `toJSON()` optional). Fallback generic serialization using public fields.
- Tests: add/remove entities; full clear; round-trip serialize/deserialize.

### 5. Logging Standardization
- Replace all raw console usage in core with `ILogger` dependency (inject logger into subsystems or use singleton provider).
- Add test ensuring no `console.*` called during physics init and plugin registry operations (mock console & assert calls count = 0 except through logger spy).

### 6. Orchestrator Boundary Cleanup
- Move collision flash update & highlight concerns into dedicated `VisualEffectsSystem` or expand orchestrator contract.
- Ensure `RenderOrchestrator.update` only coordinates renderers and visual systems through interfaces (no `(as any)`).
- Refactor `PropertyInspectorSystem` to incremental diff-based UI updates instead of full `pane.dispose()`.
- Tests: inspector retains unrelated folders; orchestrator doesn't access non-declared methods.

### 7. Interaction & Selection System
- Extract raycasting, selection, drag operations into `InteractionSystem` (subscribed to events or tick updates).
- `Studio` delegates to this system, reducing class weight.
- Tests: selection highlight path works via system; drag updates position deterministically.

### 8. Persistence & Scene Reset Refactor
- Implement `SceneResetService` using ECS `clear()` + selective retention (lights/grid recreated via `GraphicsManager.setup*` methods extracted & idempotent).
- Tests: reset preserves essential infrastructure objects (grid, lights), clears entities & physics objects.

## Sequenced Execution (with Dependencies)
1. Interface Hardening (foundation for later refactors)
2. ECS Enhancements (needed before reset & serialization tasks)
3. Decouple UI Entity Creation (prereq to interaction system clean split)
4. Plugin Loading Abstraction (remove Node deps early)
5. Logging Standardization (uniform diagnostics for ongoing refactors)
6. Orchestrator & Inspector Refactor
7. Interaction System Extraction
8. Persistence & Reset Finalization
9. Add Missing Tests for Cross-Cutting Scenarios (plugin load failures, physics/render integration)

## TDD Checklist per Sub-Phase
For each sub-phase:
1. Identify current lacking behavior (write failing spec).
2. Implement minimal code to satisfy spec.
3. Refactor for cleanliness (no extra features).
4. Verify no raw console + no `(as any)` escapes introduced.

## Acceptance Criteria
- No `fs` or `path` imports in shipped browser path bundles.
- Zero `(as any)` in `src/core` and `src/studio` (except unavoidable external lib typings, documented).
- All orchestrators communicate only through declared interfaces.
- Inspector updates do not destroy other UI folders (test ensures stable folder count).
- Scene reset retains lights & grid; entities cleared.
- Plugin loading throws explicit errors on invalid manifests (and tests assert message substrings).
- Logger used for all diagnostic output (test spies confirm).
- Type-safe physics world retrieval without `unknown`.
- Parameter schema strongly typed & optional.
- Factory introduced: `UIManager` contains no component instantiation logic.
- Coverage added for new systems (threshold: maintain or increase existing global coverage %).

## Risk Mitigation
- Introduce changes in feature flags if needed (e.g., `ENABLE_SERIALIZATION` constant) toggled in tests.
- Keep adapter pattern for plugin loading to allow both dev (Node) and build-time (Vite glob) strategies.
- Document migration notes for plugin authors (constructor export requirement).

## Documentation Updates
- Update `PROJECT_V2_BLUEPRINT.md` (append section on serialization + interaction system).
- Add `docs/architecture/plugin-loading.md` summarizing new loader abstraction.
- Add `docs/architecture/ecs-serialization.md` for component serialization contract.

## Follow-Up (Deferred Scope)
- Physics debug draw subsystem
- Asset loading pipeline abstraction
- Live parameter schema hot-reload for plugin development
- Undo/redo stack integrated with serialization layer

## Implementation Order (Sprint-Level Breakdown)
| Sprint | Focus | Key Outputs |
|--------|-------|-------------|
| S1 | Interfaces & ECS | Hardened interfaces, ECS removal/clear tests |
| S2 | Plugin Loader | Abstraction + tests, removal of Node APIs |
| S3 | Logging & UI Decoupling | Logger standardized, EntityFactory introduced |
| S4 | Orchestrator & Inspector | Refactored inspector + visual effects interface |
| S5 | Interaction System | New system & tests, Studio slimmed |
| S6 | Persistence & Reset | Serialization + safe reset service |
| S7 | Final Hardening | Coverage enforcement, docs updates |

## Metrics for Completion

## Live Progress Tracking (Updated Sprint impl-task9-6)

| Ref | Area / Task (Todo ID) | Scope Summary | Related Violations | Status | Notes / Next Step |
|-----|-----------------------|---------------|--------------------|--------|-------------------|
| T1  | Highlighting Interface (2) | Introduce `IHighlighting` + extend `IGraphicsManager` | V6, V13 | Done | Interface + tests (`HighlightingInterface.test.ts`) passing; integrated into `IGraphicsManager`. |
| T2  | Enforce explicit plugin export (3) | Remove first-export fallback; require `manifest.exportName` | V4 | Done | Heuristic removed; failing test added (`PluginRegistry.exportName-required.test.ts`). |
| T3  | Browser Plugin Loader (4) | Add `IPluginModuleResolver` (Vite glob impl) | V3, V5, V16 | Done | `BrowserPluginManifestLoader` behavior + missing module tests passing; no Node APIs in browser path. |
| T4  | Serialization Contract (5) | `ISerializableComponent` + logged skips | V12, V5 | Done | Unknown + malformed component tests added; deserialize hardened against invalid arrays. |
| T5  | Typed Raycaster Wrapper (6) | Remove `(as any)` from interaction & graphics lookups | V10, V13 | Done | `InteractionSystem` abstraction & architecture guard ensure zero casts. |
| T6  | Scene Reset Infra Polish (7) | Guarantee infra retention & idempotent ensure | V15 | Done | Added multi-reset idempotency test (`SceneResetIdempotency.test.ts`) verifying stable infra & dynamic clearance. |
| T7  | Remove Undocumented casts (8) | Replace or document `as any` | V6, V13 | Done | Global scan complete; `AnyCastUsage.test.ts` enforces zero unauthorized casts. |
| T8  | Parameter Schema Typing (9) | Ensure all plugins return `IParameterSchema | null` | V14 | Done | All plugins updated; parameter schema test suite green. |
| T9  | Negative Path Coverage (10) | Additional failure scenarios logged/thrown | V4, V5, V16 | Done | Added missing module loader test + malformed deserialize test; manifest validation already covered. |
| T10 | Docs Updates (11) | New plugin loading & serialization docs | All | Done | `plugin-loading.md` & `ecs-serialization.md` committed; remediation doc snapshots updated. |
| T11 | Final Pattern & Coverage (12) | Pattern scans + coverage gate | All | Done | Added coverage & pattern guard scripts; integrated into safety-check. |

Last Updated: (auto) Interaction system refactor & progress sync – ensure revisit before starting T7.

## 🔄 Progress Consolidation Update (2025-09-23)

This section was appended after a repository scan to reflect actual code state versus the earlier plan.

### ✅ Confirmed Completed (Matches or Exceeds Plan)
- Highlighting Interface (T1): `IHighlighting` present; `GraphicsManager` implements `highlightSelection` & `flashCollision`. Architecture test green.
- Explicit Plugin Export Requirement (T2): Heuristic removed; `PluginRegistry.exportName-required.test.ts` enforces rule.
- Serialization Contract (T4): `World.serialize()/deserialize()` implemented; unknown components logged via logger abstraction.
- Interaction System Extraction (portions of T5 & T7 prerequisites): `InteractionSystem` exists; `Studio.ts` no longer constructs Raycaster directly nor holds drag state logic. Multiple architecture tests enforce absence of direct THREE constructs / drag state pollution.
- Logging Standardization (part of broader V1 remediation): Architecture test `LoggingStandardization.test.ts` passes; only controlled console usage inside `Logger.ts`.
- UI Entity Creation Decoupling: `UIManager` delegates entity creation to injected `IEntityCreationService`; `StudioEntityCreationDecoupling.test.ts` guards this.
- Property Inspector Efficiency: Refactored incremental binding strategy present; `pane.dispose()` removed from execution path; architecture test passes.
- Scene Reset Service baseline: `SafeSceneResetService` + `Studio.resetScene` uses `world.clear()` and safe reset abstraction.
- Physics World Typing: `IPhysicsEngine.getWorld()` returns strongly typed Rapier world (no `unknown`).
- Parameter Schema Typing: All plugins expose `getParameterSchema(): IParameterSchema | null` (rigid-body + mocks updated) — confirmed via grep.

### 🟡 Partial / In-Progress
- Scene Reset Infra Polish (T6): Needs explicit test asserting infrastructure objects (lights, grid, helpers) retained & idempotent after multiple resets.
- Browser Loader Behavior Test (T3): `BrowserPluginManifestLoader` implemented but behavior spec remains `describe.skip`; need active tests using injected resolver map + failure case assertions.
- Any-Cast Reduction (T7): Residual `(as any)` occurrences in `World`, `PropertyInspectorSystem`, `ApplicationEventBus`, and `GraphicsManager` (infrastructure/light detection & Color construction). Some are potentially eliminable via lightweight typed helpers; others might need documented exceptions.
- Negative Path Coverage (T9): Some manifest validation tests exist, but additional cases (module import failure in browser loader, malformed serialized component recovery) still missing.
- Docs Updates (T10): New loader & serialization docs not yet added.

### 🔴 Not Yet Started / Gaps
- Visual Effects Boundary Cleanup: Collision flash decay currently invoked directly via `graphics.updateCollisionFlashes()` inside render loop; consider relocating to a `VisualEffectsSystem` to tighten orchestrator boundaries.
- Centralized Test for Zero Raw Console (already exists) needs extension to forbid `console.debug` except inside logger — currently permitted but unverified (optional enhancement).
- Global Architecture Test for Core/Studio `(as any)` (beyond limited target files) — existing `NoAnyCastsCoreStudio.test.ts` only checks `Studio.ts` + `RenderOrchestrator.ts`; broader scan needed or integrate code-mod to enforce allowlist.
- Plugin Switching Logic (TODO in `Studio.setupUI`): Placeholder comment remains — implement safe unload/reload sequence (deregister systems, clear ECS entities, re-register plugin systems) once plugin lifecycle contract is codified.

### 🎯 New/Refined Next-Step Action Items
| ID | Priority | Action | Rationale | Exit Criteria |
|----|----------|--------|-----------|---------------|
| A1 | High | Unskip & implement `BrowserPluginManifestLoader` behavior test | Validate browser path decoupling & error surfaces | Test passes with successful load + failing missing module case |
| A2 | High | Add infrastructure retention & idempotency test for `SafeSceneResetService` | Close remaining V15 risk | Test shows identical infra count & no duplication after 3 consecutive resets |
| A3 | High | Extract typed helper for component iteration to remove `(entity as any).components` casts | Reduce `(as any)` surface in `World` & `PropertyInspectorSystem` | World & inspector compile with zero casts for iteration |
| A4 | Medium | Introduce `IVisualEffectsSystem` OR move collision flash decay into a system | Strengthen orchestrator boundaries (V6) | Render loop no longer calls `graphics.updateCollisionFlashes` directly |
| A5 | Medium | Expand `(as any)` architecture guard to include `core/World.ts`, `core/PropertyInspectorSystem.ts`, `core/GraphicsManager.ts` with targeted allowlist | Prevent regressions | New test fails if new unauthorized casts added |
| A6 | Medium | Add negative path tests: loader missing exportName, invalid module spec (browser), deserialize with malformed component data | Increase reliability (V4, V5, V16) | Tests assert explicit error messages/log entries |
| A7 | Medium | Document plugin loader abstraction (`docs/architecture/plugin-loading.md`) | Knowledge sharing & onboarding | New doc linked from remediation task |
| A8 | Low | Document serialization contract (`docs/architecture/ecs-serialization.md`) | Clarify extension path for plugin authors | Doc published & referenced |
| A9 | Low | Implement plugin switching (deregister + re-register) | Complete UX feature & remove TODO | Switch triggers expected event & resets ECS/plugin state deterministically |
| A10 | Low | Evaluate replacing remaining THREE `(as any)` Color usage with proper typed construction or documented exception | Reduce casts | Either removed or justified in test allowlist |

### 📊 Risk & Mitigation Snapshot
- Residual casts could entrench if guard not broadened — address via A5 early.
- Skipped browser loader test may hide bundling regression — prioritize A1.
- Scene reset idempotency untested; risk of infra duplication in future changes — handle A2 before further rendering features.

### 📌 Updated Acceptance Criteria Delta
- (Added) Browser plugin loader behavior test active (no skips).
- (Added) Infrastructure retention test ensures stable count across resets.
- (Refined) Zero `(as any)` in `World` & `PropertyInspectorSystem` (unless documented exception) — GraphicsManager limited allowlist for external lib metadata.

### 🧪 Immediate TDD Targets (Next Commit Sequence)
1. Write failing `BrowserPluginManifestLoader` behavior test (unskip) — RED.
2. Write failing infra retention/idempotency test — RED.
3. Implement minimal code for A1 & A2 — GREEN.
4. Refactor casts in `World` & `PropertyInspectorSystem` (add small internal iterator or accessor) — RED -> GREEN.
5. Introduce broadened `(as any)` guard test — RED -> adjust allowlist -> GREEN.

## 📍 Execution Reordering (Pragmatic Adjustment)
Original sequence largely stands; insert A1 & A2 at front of current sprint to lock down environment + reset integrity before deeper refactors (A3–A5). Post A5, proceed with visual effects boundary (A4) then remaining negative path & docs (A6–A8). Plugin switching (A9) left to tail to avoid churn during test stabilization.

## 📝 Document Maintenance Note
Future edits to this remediation file should append additional progress snapshots rather than rewriting historical sections to preserve audit trail. Each snapshot should include date, completed IDs, newly added actions, and rationale for any reprioritization.


### Current Sprint Focus
- Primary: T1, T2 (creates foundation for removing casts & tightening plugin boundary)
- Secondary: Prep interface for T3 (define `IPluginModuleResolver` contract draft)

### Recently Completed (Previous Branch impl-task9-4)
- Plugin manifest validation tests (partial V4/V16)
- Safe scene reset service tests (partial V15)
- Interaction system extraction baseline (partial V10)
- Logging standardization tests (V1)

### Risk Watch
- Mixing loader strategies (Node vs Vite) — ensure conditional path not bundled for browser.
- Potential increase in type complexity when adding highlighting & raycasting abstractions — keep interfaces minimal.

Prepared during Phase 10 remediation planning. Execute with strict TDD protocol.

---

## 🔄 Progress Snapshot (2025-09-23 – Post Visual Effects Boundary Extraction)

### Newly Completed Since Last Snapshot
- A3/A5 Combined: Eliminated remaining `(as any)` usages across core (World, PropertyInspectorSystem, InteractionSystem, ApplicationEventBus) and introduced architecture guard test `AnyCastUsage.test.ts` enforcing zero unauthorized casts.
- Visual Effects Boundary: Extracted `VisualEffectsSystem` (collision flash ownership) and delegated from `GraphicsManager` via `attachVisualEffects()`. Added `IVisualEffectsSystem` interface and unit tests (`VisualEffectsSystem.test.ts`); updated studio render loop to invoke `visualEffectsSystem.update()` instead of `graphics.updateCollisionFlashes()`.
- Dynamic Importer Injection (earlier A1 foundation) now reinforced by keeping `PluginRegistry` free of direct `import()` usage in tests—DI pattern documented for future browser loader consolidation.
- Entity Component Iteration Helpers: Added `componentTypes()`, `componentsIter()`, `snapshotComponents()` to `Entity` and refactored serialization + inspector iteration to remove internal map casting.

### Documentation Impact
Pending docs (this file + new architecture docs) must now reflect:
1. Visual effects separated from rendering infrastructure.
2. Standard pattern for capability extraction: (a) interface, (b) dedicated system, (c) orchestration injection, (d) guard tests.
3. Zero-tolerance any-cast policy enforced by automated test with explicit allowlist (currently empty).
4. Plugin loader evolution: dynamic importer DI baseline; upcoming step is consolidating browser manifest resolution under dedicated abstraction with explicit test coverage.

### Updated Action Items
| ID | Status | Note |
|----|--------|------|
| A1 | Done (earlier) | Browser loader test infra ready; behavior test activation ensured; revisit for negative path expansions. |
| A2 | Pending | Infrastructure idempotency multi-reset assertion still to be appended (scene infra retention). |
| A3 | Done | Iteration helpers + cast removal completed and guarded. |
| A4 | Done | VisualEffectsSystem implemented & integrated. |
| A5 | Done | Guard test `AnyCastUsage.test.ts` enforces zero casts. |
| A6 | Pending | Negative path tests (loader failure, malformed deserialize) next priority. |
| A7 | In Progress | This remediation doc receiving incremental updates; separate architecture docs now required. |
| A8 | Pending | Serialization contract doc to be authored after negative path tests. |
| A9 | Deferred | Plugin switching left until after loader negative tests. |
| A10 | Superseded | THREE Color cast removal already achieved with typed `THREE.Color`. |

### Next Immediate Steps (Planned Order)
1. Author docs/architecture/plugin-loading.md (explain DI importer + manifest contract; set stage for browser resolver strategy).
2. Author docs/architecture/ecs-serialization.md (snapshot format, unknown component handling, extensibility guidelines).
3. Add negative path tests: malformed serialized component data (graceful skip), browser loader missing module mapping (explicit error), invalid manifest `exportName` mismatch.
4. Add infrastructure retention multi-reset assertion test (ensure stable light/grid count across N resets). 

### Acceptance Criteria Delta
- Visual effects logic no longer resides solely in `GraphicsManager`; moved to dedicated system—meets orchestrator boundary enhancement goal.
- Any-cast guard baseline established preventing regression of cast removal.

---

## 🔄 Progress Snapshot (2025-09-23 – Negative Path Coverage & Deserialize Hardening)

### Recently Completed (since previous snapshot)
1. Negative deserialize edge cases: Added `World.deserialize-negative.test.ts` covering null/invalid component arrays and factory exceptions; hardened `World.deserialize` to safely ignore malformed `components` collections (no crash, skipped gracefully).
2. Browser plugin loader behavior: Added `BrowserPluginManifestLoader.behavior.test.ts` validating successful load and explicit error on missing module path. Confirms decoupling from Node APIs in browser context.
3. Cast elimination consolidation: Verified zero `(as any)` in core/studio via `AnyCastUsage.test.ts` (guard remains green post new tests).
4. Documentation already in place (`plugin-loading.md`, `ecs-serialization.md`) — no further adjustments required after deserialize hardening.

### Status Adjustments
- T3 moved from Partial to Done (behavior test active; missing-module negative path covered).
- T4 expanded to include malformed component array handling (resilience improvement captured in acceptance criteria).
- T7 marked Done (guard test ensures sustainability).
- T8 moved to Done (all plugin schemas typed; no lingering `any`).
- T9 marked Done (negative manifest + loader + deserialize failure paths exercised).
- T10 marked Done (docs committed earlier; snapshot alignment confirmed).

### Remaining Open Items
| ID | Gap | Planned Action |
|----|-----|----------------|
| T6 | No explicit multi-reset infra retention/idempotency test | Add test invoking `resetScene()` thrice; assert same count & identities for retained infra (grid, lights) |
| T11 | Final pattern & coverage gate not enforced | Introduce coverage threshold check and broaden Node API / forbidden import scan |

### Risk Review
- Low: Deserialize path now resilient; residual risk limited to future component API changes. Mitigated by tests.
- Moderate: Without infra idempotency test, future reset changes could duplicate or remove essential infrastructure. Prioritize T6 next.
- Low: Plugin loader path validated; further edge case (export name mismatch) already covered by `PluginRegistry.exportName-required.test.ts`.

### Next Immediate Targets
1. Implement infrastructure retention/idempotency test (T6/A2) – write failing spec first.
2. Add final coverage / pattern enforcement (T11) – integrate into safety check to prevent regressions.

### Acceptance Criteria Delta
- Added: Deserialize gracefully handles non-array `components` input (documented behavior; tests assert no throw).
- Confirmed: Explicit error surfaced on missing browser plugin module path.

Snapshot authored 2025-09-23 after merging negative path tests & deserialize hardening.

## 🔄 Progress Snapshot (2025-09-23 – Scene Reset Idempotency)

### Newly Completed
- T6: Implemented `SceneResetIdempotency.test.ts` ensuring repeated `resetScene()` calls keep infrastructure count constant (lights + grid) while removing dynamic meshes. Confirms idempotent `ensureInfrastructure` path and safe scene reset service integration.

### Impact
- Closes remaining V15 risk of infrastructure duplication or accidental removal across consecutive resets.
- Strengthens confidence before introducing any further rendering or reset-related features.

### Remaining Open (Unchanged)
- T11 (Final Pattern & Coverage Gate): Add coverage threshold + extended Node API / forbidden import scan.

### Next Focus Recommendation
Proceed with T11 to lock architectural guarantees pre-merge (coverage enforcement + final scans).

Snapshot authored 2025-09-23 following addition of idempotency test.

## 🔄 Progress Snapshot (2025-09-23 – Final Pattern & Coverage Gate)

### Completed
- Implemented `coverage-baseline.json` with thresholds (lines 87.0, statements 85.5, functions 80.0, branches 65.0) slightly below current run to prevent regression while allowing minor fluctuation.
- Added `scripts/coverage-guard.js` (fallback aggregation from `coverage-final.json` if summary absent; supports `--ratchet`).
- Added `scripts/pattern-guard.js` scanning for:
	- Raw `console.*` outside logger allowlist
	- `(as any)` usage
	- Node core imports (`fs`, `path`, `child_process`, `os`) outside explicit infrastructure allowlist
	- Unauthorized `new THREE.*` construction outside graphics / visual effects / allowed renderer (`VelocityVectorRenderer`)
	- Legacy plugin loader export-heuristic patterns.
- Wired both guards into `safety-check` script ensuring they run on every safe commit.

### Allowlist Rationale
- `NodePluginManifestLoader.ts`: Node-only tooling kept under `src/infrastructure` – explicitly allowed Node core imports.
- `VelocityVectorRenderer.ts`: Plugin renderer legitimately constructs specialized Three primitives; extension surface accepted.

### Enforcement Outcome
- Current run: Pattern guard passes with zero violations; coverage guard passes (actual coverage higher than baseline).
- Future commits failing coverage or introducing forbidden patterns halt safety pipeline before merge.

### Ratchet Strategy
- Optional manual ratchet via `node scripts/coverage-guard.js --ratchet` after intentional test coverage improvements; prevents accidental downward drift.

### Remaining (Phase Closure)
- No open remediation tasks; Phase 10 objectives satisfied. Further enhancements (undo/redo, asset pipeline, plugin lifecycle) deferred to later phases.

Snapshot authored 2025-09-23 completing T11.

## 🔄 Progress Snapshot (2025-09-23 – Pre-Commit Hook Integration)

### Completed
- Updated `.githooks/pre-commit` to delegate to unified `npm run safety-check` pipeline (single source of truth for: lint → build → tests → coverage guard → pattern guard).
- Preserved TDD presence enforcement (staged `src/**/*.ts` changes must include accompanying test changes) ahead of running full pipeline.
- Hardened hook with `set -euo pipefail` ensuring early exit on undefined vars or pipeline failures.

### Rationale
- Eliminates duplicated logic (previously ad-hoc build + test) reducing risk of drift when quality gates evolve.
- Guarantees coverage & architectural pattern enforcement on every commit (not only when developers manually invoke safe commit script).
- Provides deterministic, centralized failure messaging from guard scripts instead of fragmented inline shell checks.

### Operational Notes
- Existing `safe-commit` script still runs full `safety-check` before invoking `git commit`; this results in double execution if developers use it (accepted for now). Future optimization (optional) is to simplify `safe-commit` to rely on the hook or pass a bypass env flag.
- Hook remains conservative: if protocol doc missing or TDD presence violated, it fails fast before heavier work (saves time on large test suites).

### Acceptance Impact
- Strengthens Phase 10 closure by ensuring gates cannot be bypassed with manual `git commit`.
- Locks in architectural invariants and coverage baseline as part of everyday workflow, reducing regression surface.

Snapshot authored 2025-09-23 following pre-commit integration.

