# Current Architecture (2025-11-07)

Source of truth: `docs/PROJECT_V2_BLUEPRINT.md` + actual code in `src/`. This document captures the concrete, implemented state (ignore older deep-dive drafts).

## High-Level Shape
Frontend-only TypeScript application. Four pillars:
1. **Studio bootstrap** (`src/studio/`) – wiring, health checks, performance tracking, UI management.
2. **Core runtime & orchestration** (`src/core/`) – ECS, render coordination, event bus, scheduling, plugin infrastructure.
3. **Rendering service stack** (`src/rendering/`) – `RenderingContext` and its composed services for scene/objects.
4. **Plugins** (`src/plugins/`) – self-contained simulation modules (e.g. `rigid-body/`, `solar-system/`).

## Execution Flow (Startup)
`main.ts` → `bootstrap.ts` creates `Studio` → initializes `RenderingContext`, `FrameLoopManager`, `PerformanceTracker`, `UIManager`, plugin discovery (via `PluginRegistry`) → registers plugin systems and control panel providers → enters frame loop (RAF via `FrameLoopManager`). Health & error guards: `StartupHealthCheck`, `StartupErrorHandler`.

## Core Runtime (ECS)
Files: `World.ts`, `Entity.ts`, `Component.ts`, `System.ts`, `BaseSimulationPlugin.ts`.
- **Entities**: ID + component map.
- **Components**: plain data objects.
- **Systems**: operate each frame, pure logic (simulation or UI adaptation). Plugins now use `BaseSystem` for standardized structure.
- **Plugins**: extend `BaseSimulationPlugin` abstract class, providing self-contained systems, components, and parameter panels.

Scheduling: `RuntimeScheduler` + `FrameLoopManager` coordinate system execution order.

## Rendering Orchestration
`RenderOrchestrator.ts` centralizes renderer registration and scene resets (with `SafeSceneResetService`). Each renderer implements a consistent contract (update / dispose / clear). Supports persistent infrastructure objects (lights, grids).

## RenderingContext Service Composition
Implemented services (files in `src/rendering/`):
- `ObjectRegistry` – O(1) lifecycle & lookup; exposes handle pattern (create/get/update/dispose).
- `MaterialPolicyManager` – policy-based material creation + caching.
- `GeometryPoolManager` – pooling & reuse; reduces allocations for repeated shapes.
- `InfrastructureService` – ambient/environment lighting setup.
- `SelectionService` – interaction state, selected object tracking.
- `CameraControlsService` – pluggable camera control strategy.
- `InstancingService` – batching identical objects for performance.
- `DisposalCoordinator` – unified cleanup pipeline.
- `VisualEffectsBus` – publish/subscribe for transient visual effects.

Factory: `createRenderingContext.ts` wires services + Three.js objects.

## Object Lifecycle (Concrete Pattern)
```
const handle = registry.create({ id, object });
handle.update({ position, quaternion });
const obj = registry.get(id); // O(1)
handle.dispose(); // deregister + scene removal
```
Avoid direct `scene.children` scans; all mesh-level code goes through registry handles.

## Frame Loop & Performance
`FrameLoopManager` drives per-frame ticks; integrates with `PerformanceTracker` for metrics. Systems and renderers are ordered explicitly—no implicit side effects. Reset logic uses `SafeSceneResetService` to avoid orphaned objects.

## Eventing & Logging
- `ApplicationEventBus.ts` – decoupled pub/sub for cross-system events.
- `runtimeEvents.ts` – centralized event name constants with generic runtime naming (`EVT_RUNTIME_*`, `EVT_PHYSICS_*`).
- `Logger.ts` / `SharedLogger.ts` – structured logging; tests (`Logger.test.ts`) guard noise regressions.

## UI Management
- `UIManager.ts` – manages Tweakpane UI, plugin selection, simulation controls, and dynamic control panels.
- `SimulationStatusBadge.ts` – visual status indicator for simulation state (paused/running), extracted for clean separation.
- `CompositeEntityCreationService.ts` – aggregates plugin-provided entity creation services, allowing UI to create entities without direct plugin coupling.
- Control Panel Providers: plugins implement `IControlPanelProvider` to expose parameter UI (e.g., `DeveloperStatsProvider`).

## Plugin Model
`BaseSimulationPlugin.ts` defines base behavior; concrete plugins under `src/plugins/` implement:
- Registration with `PluginRegistry.ts`.
- Contribution of components + systems (using `BaseSystem` for standardization).
- Parameter schema ownership via `IControlPanelProvider` (UI inspector derives dynamically).
- Physics engine ownership (plugins provide their own `IPhysicsEngine` implementation).
- Entity creation services via `IEntityCreationService` (aggregated by `CompositeEntityCreationService`).

Plugins never touch rendering internals directly—interact via ECS + events. Helper utilities in `src/core/plugin-helpers/` provide:
- Base renderer classes (`BaseRenderer`) for consistent lifecycle.
- Base system classes (`BaseSystem`) for standardized patterns.
- Testing utilities (`PluginTestHarness`, `EntityBuilder`) for plugin validation.

## Studio Layer (`src/studio/`)
`Studio.ts` facade surfaces high-level operations (starting simulation, selection, global settings). Key components:
- `UIManager` – Tweakpane integration, plugin selection, control panels.
- `PerformanceTracker` – FPS and performance metrics.
- `CompositeEntityCreationService` – aggregated entity creation.
- Utility modules (`frameLoop.ts`, `eventWiring.ts`) isolate orchestration glue.
- Providers (`providers/DeveloperStatsProvider.ts`) contribute specialized control panels.
- `StartupErrorHandler.ts` hardens early failure paths.

## Key Conventions
- All rendering mutations route through services (no ad-hoc Three.js usage outside `src/rendering/`).
- ECS systems are pure; side effects (render, events) isolated via orchestrators or services.
- Plugins self-describe their parameter schema via `IControlPanelProvider` (enforced pattern).
- Plugin physics: each plugin owns its `IPhysicsEngine` instance; no central physics registry.
- O(1) data access preferred (maps) over scene traversal.
- Event naming follows `runtime-*` or `physics-*` prefixes (see `runtimeEvents.ts`).
- Tests live in `test/`; plugin testing uses standardized harnesses (`PluginTestHarness`, `EntityBuilder`).
- Systems extend `BaseSystem` for consistent lifecycle; renderers extend `BaseRenderer`.

## Testing Infrastructure
Robust testing utilities in `src/core/plugin-helpers/testing/`:
- **PluginTestHarness**: Standardized setup for plugin integration tests with World, RenderingContext, EventBus.
- **EntityBuilder**: Fluent API for constructing test entities with components, reducing boilerplate.
- **Instance preservation**: Test utilities maintain entity instances across multiple tests for efficiency.

Test organization (`test/`):
- Unit tests alongside implementation files (e.g., `Logger.test.ts`).
- Integration tests in `test/integration/`.
- Plugin validation tests in plugin-specific folders (e.g., `src/plugins/rigid-body/__tests__/`).
- Test coverage baselines enforced via `coverage-baseline.json`.

## Performance Principles (Implemented)
- Registry lookups replace scene scans (10–100x faster expected).
- Geometry pooling & instancing reduce allocation + draw calls.
- Explicit disposal prevents GPU memory leaks.

## Extensibility Points
- Add new rendering service: implement interface pattern and wire in `RenderingContext` factory.
- New plugin: drop folder under `src/plugins/<name>`, extend `BaseSimulationPlugin`, provide systems (via `BaseSystem`), control panel provider, and optional physics engine.
- New renderer: extend `BaseRenderer`; let `RenderOrchestrator` manage lifecycle.
- New control panel: implement `IControlPanelProvider`, register with plugin.
- New event: add constant to `runtimeEvents.ts` following naming convention.

## What Is NOT Present Yet (Guardrails)
- Advanced serialization (placeholder removed; World serialization methods deprecated).
- Drag/drop interaction (InteractionSystem removed in recent cleanup).
- Property inspector (PropertyInspectorSystem removed; plugins now use control panels directly).

## Recent Major Changes (Nov 2025)
- **Plugin-owned physics**: Each plugin provides its own `IPhysicsEngine` instance; no central physics coordination.
- **BaseSimulationPlugin pattern**: All plugins now extend abstract base class for consistency.
- **BaseSystem/BaseRenderer**: Standardized base classes for systems and renderers across plugins.
- **Control panel providers**: Dynamic UI generation via `IControlPanelProvider` fully operational.
- **Entity creation service composition**: `CompositeEntityCreationService` aggregates plugin creation capabilities.
- **Runtime event naming**: Standardized constants in `runtimeEvents.ts` with `runtime-*` / `physics-*` prefixes.
- **Cleanup passes**: Removed unused systems (InteractionSystem, PropertyInspectorSystem, VisualEffectsSystem, VisibilityOrchestrator), deprecated serialization, legacy LightingManager methods.

Keep additions consistent: service single responsibility, pure systems, registry-based object lifecycle, plugin self-containment.
