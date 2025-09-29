# Task 25 – Studio Layer Boundary Hardening & Runtime Abstraction

Date: 2025-09-29  
Branch: impl-task-24 (will branch off to impl-task-25 once implementation begins)  
Status: Draft (Generated)

## Objective
Transform `Studio` from a physics-centric application shell into a **runtime-agnostic host layer** that can coordinate *any* simulation/runtime set (rigid body, cellular automata, fluid, AI swarm, graph evolution) **without internal code changes**. All domain specifics (physics stepping, gravity controls, shape spawning, plugin parameter schema sourcing) must be pushed downward into plugins and runtime adapters.

## Current Studio Surface (Files)
| File | Role | Leakage Observed | Severity |
|------|------|------------------|----------|
| `src/studio/Studio.ts` | App shell + loop + wiring | Direct construction & lifecycle of `PhysicsEngine`, gravity/timestep UI, passing Rapier world into render orchestrator, fallback direct physics stepping, first-plugin parameter schema assumption | ❌❌ |
| `src/studio/main.ts` | Entry point | Brand string "Physics Simulation" (physics-biased) | ⚠ |

## Leakage Categories & Evidence
1. **Physics Engine Embedding** – `new PhysicsEngine(logger)` and inline `await physics.init()` prevent swapping non-physics runtimes.
2. **Loop Coupling** – Inline conditional stepping: calls `physics.step()` if `PhysicsSystem` absent.
3. **Render Coupling** – `renderOrchestrator.update(physics.getWorld(), dt)` exports Rapier world each frame.
4. **UI Coupling** – `setupPhysicsSettings(...)` binds gravity & timestep directly; parameter change events named `physics-settings-changed`.
5. **Plugin Registration Coupling** – Studio builds `PluginRegistry` with concrete physics world, executes static registration and immediate schema extraction from the first plugin only.
6. **Spawn/Entity Creation Assumptions** – Composite entity creation is only wired after physics plugin registration; no concept of non-physics entity factories.
7. **Branding / Terminology** – Entry logging suggests physics-only context.

## Target Architecture (Studio After Hardening)
```
Studio
 ├─ RuntimeScheduler (new) ───┐
 │                            │  (multiple IRuntimeLoop implementations)
 │   tick(dt): orchestrates ->│  physicsRuntime, automataRuntime, etc.
 │                            │
 ├─ PluginBootstrapper (replaces direct PluginRegistry wiring)
 │     - Discovers plugins via generated descriptors
 │     - Injects CoreServiceBag into each plugin
 │
 ├─ UIHost (existing UIManager adaptation)
 │     - Consumes descriptors from IControlPanelProvider(s)
 │
 ├─ RenderingHost (existing GraphicsManager subset / already planned in Task 24)
 │     - No knowledge of physics world
 │
 └─ EventBus / Logger / World / InteractionSystem (generic infra)
```

## New / Adjusted Interfaces (Preview)
- `IRuntimeLoop`: `{ id: string; priority?: number; init?(services: CoreServiceBag): Promise<void>|void; tick(dt: number): void; shutdown?(): Promise<void>|void }`
- `IRuntimeScheduler`: manages ordered runtime loops; `register(loop)`, `tick(dt)`.
- `IControlPanelProvider`: `{ id: string; getPanels(): ControlPanelDescriptor[] }`
- `ControlPanelDescriptor`: `{ id: string; title: string; schema?: IParameterSchema; actions?: Array<{ id: string; label: string; run(state: any): void }>; group?: string }`
- `CoreServiceBag`: `{ logger, eventBus, world, renderingHost, uiHost, addRuntimeLoop, addControlPanels }` *(no physics engine)*.
- `IRenderContextAccessor` (optional): plugin-defined interface a renderer can use to obtain simulation state.

## Hard Constraints (Studio Layer)
MUST:
1. `Studio.ts` must not import `PhysicsEngine` or any concrete simulation engine module.
2. Main loop must call only `runtimeScheduler.tick(dt)` (no inline stepping logic or direct engine references).
3. Render orchestrator invocation must not pass a physics world (signature updated in Task 24 parallel effort).
4. Gravity / timestep controls are contributed exclusively via plugin `IControlPanelProvider` instances.
5. First-plugin schema assumption removed; instead, all active plugin control panel providers are aggregated.
6. Event names emitted by Studio must be generic (`runtime-config-changed`, `runtime-tick`, `runtime-paused/resumed`).
7. Studio start sequence: `bootstrapPlugins()` -> register runtimes/control panels -> `await init()` each runtime (in priority order) -> enter render loop.
8. Architecture guard tests: no forbidden tokens (`physics`, `gravity`, `timestep`, `Rapier`, shape names) inside `src/studio` except within comments allowed via whitelist marker `ALLOW_DOMAIN_REF:`.

SHOULD:
1. Support multiple simultaneous runtimes (executed sorted by `priority` ascending).
2. Provide a runtime pause mask allowing individual runtime suspension.
3. Provide `Studio.registerExternalRenderer(renderer)` to allow late binding renderers from plugins post-init.
4. Provide diagnostics snapshot: active runtimes, panels, frame timing.
5. Decouple plugin descriptor loading from immediate instantiation (lazy create on demand).

NICE TO HAVE:
- Hot plugin reload scaffold (dev mode only).
- Plugin capability introspection panel.
- Telemetry hook for runtime durations.

## Remediation Plan (Phased)
### Phase 0 (Scaffolding / Non-breaking)
- Introduce `interfaces/runtime/IRuntimeLoop.ts`, `IRuntimeScheduler.ts`, and a simple `RuntimeScheduler` implementation in core or studio-neutral location.
- Add placeholder `IControlPanelProvider` interface.
- Add architecture/test guards (failing initially) behind `--experimental` flag.

### Phase 1 (Decouple Physics Construction)
- Move physics engine creation to rigid-body plugin (already planned in Task 24 for core extraction).
- Replace member `physics: PhysicsEngine` with `physics?: IPhysicsEngine` optional reference looked up from plugin capability registration.
- Replace direct gravity/timestep UI with provider-driven panels.

### Phase 2 (Rewire Main Loop)
- Replace inline stepping logic with `runtimeScheduler.tick(scaledDelta)`.
- Provide a physics runtime loop adapter plugin that does engine stepping + world sync + publishes collision events.

### Phase 3 (Render Orchestrator Update)
- Update call sites to new `renderOrchestrator.update(delta)` signature (Task 24 dependency).
- Provide plugin renderers registering through a new `registerRenderer()` helper exposed on `Studio`.

### Phase 4 (Control Panel Aggregation)
- Collect all panels from providers; rebuild UI sections dynamically.
- Remove `setupPhysicsSettings` invocation from Studio.

### Phase 5 (Guards + Tests Enforcement)
- Turn on strict guard: pattern scanning & jest test ensuring no banned tokens.
- Add snapshot test of `Studio` public shape.
- Add integration test starting Studio with a mock runtime (no physics) validating loop operation and panel registration.

### Phase 6 (Cleanup & Deprecations)
- Remove transitional fields / deprecated event names.
- Update documentation (`docs/architecture/plugin-loading.md`, new section "Runtime Abstraction").

## Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Plugin ordering issues | Incorrect init sequence | Priority field + deterministic sort |
| Missing physics-dependent tests | Flaky CI after decouple | Introduce mock runtime in tests before removal |
| UI regressions (panels appear late) | Confusing startup | Show skeleton panel until providers registered |
| Complexity overhead | Learning curve | Add concise README section summarizing runtime APIs |

## Acceptance Criteria
1. Studio starts with zero physics plugin loaded (mock runtime) and render loop runs (emits `performance-stats`).
2. Adding physics plugin dynamically provides gravity/timestep panel without modifying Studio code.
3. `grep -i "physics" src/studio` returns zero matches excluding comments with `ALLOW_DOMAIN_REF:` tag.
4. Render orchestrator called without physics world argument (verified by test spy).
5. A test plugin providing a custom runtime + panel appears concurrently with physics panel when both loaded.
6. All existing integration tests updated to use new event names or compatibility shim (temporary adapter allowed for one phase).

## Implementation Task Breakdown (Actionable)
1. Add new interfaces (`IRuntimeLoop`, `IRuntimeScheduler`, `IControlPanelProvider`, `ControlPanelDescriptor`).
2. Implement `RuntimeScheduler` (array + priority sort + tick pass).
3. Refactor Studio constructor to remove direct `PhysicsEngine` instantiation (leave optional placeholder until plugin extraction merged from Task 24).
4. Introduce `bootstrapPlugins(coreBag)` function (moves plugin registration logic out of Studio class). Return registrants (runtimes, panels, creation services, renderers).
5. Update loop: remove direct `physics.step()` fallback.
6. Add guard test & pattern configuration for banned tokens in `src/studio`.
7. Update docs.

## Follow-Up Tasks
- Task 26: Runtime capability discovery & dynamic enable/disable at runtime.
- Task 27: Hot reload pipeline for plugin replacements.

## Open Questions
- Do we need per-runtime fixed timestep reconciliation (accumulator) vs. simple variable dt for non-physics? (Recommend deferring; provide runtime-local accumulator strategy in physics plugin.)
- Should `World` be per runtime or shared? (Currently shared; defer multi-world partitioning unless conflict arises.)

---
Generated by AI Assistant – pending human review.
