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

## Live Progress Tracking (Updated Sprint impl-task9-5)

| Ref | Area / Task (Todo ID) | Scope Summary | Related Violations | Status | Notes / Next Step |
|-----|-----------------------|---------------|--------------------|--------|-------------------|
| T1  | Highlighting Interface (2) | Introduce `IHighlighting` + extend `IGraphicsManager` | V6, V13 | Done | Interface + tests (`HighlightingInterface.test.ts`) passing; integrated into `IGraphicsManager`. |
| T2  | Enforce explicit plugin export (3) | Remove first-export fallback; require `manifest.exportName` | V4 | Done | Heuristic removed; failing test added (`PluginRegistry.exportName-required.test.ts`). |
| T3  | Browser Plugin Loader (4) | Add `IPluginModuleResolver` (Vite glob impl) | V3, V5, V16 | Partial | `BrowserPluginManifestLoader` + no-Node architecture test done; behavior test still skipped—will unskip after DI resolver test added. |
| T4  | Serialization Contract (5) | `ISerializableComponent` + logged skips | V12, V5 | Done | Unknown component warning test added (`World.serialization-unknown-component.test.ts`). |
| T5  | Typed Raycaster Wrapper (6) | Remove `(as any)` from interaction & graphics lookups | V10, V13 | Done | Refactored `InteractionSystem` (no any-cast constructors); architecture guard asserts absence. |
| T6  | Scene Reset Infra Polish (7) | Guarantee infra retention & idempotent ensure | V15 | In Progress | Core reset tests green; need infra retention assertion & idempotency edge cases. |
| T7  | Remove Undocumented casts (8) | Replace or document `as any` | V6, V13 | Pending | Global scan & targeted interface additions next; will introduce architecture test for zero stray casts. |
| T8  | Parameter Schema Typing (9) | Ensure all plugins return `IParameterSchema | null` | V14 | Partial | Rigid-body plugin updated; add architecture test enforcing return type & update mock plugins. |
| T9  | Negative Path Coverage (10) | Additional failure scenarios logged/thrown | V4, V5, V16 | Pending | Add tests: invalid manifest path, missing module, malformed serialized component. |
| T10 | Docs Updates (11) | New plugin loading & serialization docs | All | Pending | Draft after unskipping browser loader behavior test; include migration notes for plugin authors. |
| T11 | Final Pattern & Coverage (12) | Pattern scans + coverage gate | All | Pending | Will run cast scan + Node API scan + coverage threshold before merge. |

Last Updated: (auto) Interaction system refactor & progress sync – ensure revisit before starting T7.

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
