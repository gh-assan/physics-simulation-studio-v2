# Simulation Wiring: Rigid Body vs Solar System

> I have read and will follow the mandatory TDD protocol. (Documentation change only — no runtime logic modified.)

## Purpose
Concise visual overview of how the two physics-oriented plugins integrate with the shared core (world, event bus, rendering, scheduler) and where systems, renderers, adapters, and UI control surfaces sit in the data flow.

## Shared Lifecycle (BaseSimulationPlugin)
Both plugins extend `BaseSimulationPlugin` which performs:
1. Service wiring from `CoreServiceBag` → `world`, `eventBus`, `renderingContext`, `logger`, `scheduler`, `studio`.
2. Calls `createSystems()` then registers each `System` with `world`.
3. Calls `createRenderers()` then registers each renderer with `renderOrchestrator` (if present).
4. Executes `onSetupComplete(bag)` for plugin-specific post wiring.
5. `setActive(false)` triggers renderer cleanup + `onCleanup()`.

### Generic Activation Sequence (Mermaid)
```mermaid
sequenceDiagram
  participant Studio
  participant Plugin as Plugin(Subclass)
  participant Core as BaseSimulationPlugin
  participant World
  participant Scheduler
  participant RenderOrchestrator

  Studio->>Plugin: registerWithServices(bag)
  Plugin->>Core: super.registerWithServices(bag)
  Core->>World: addSystem(s)*
  Core->>RenderOrchestrator: registerRenderer(r)*
  Core->>Plugin: onSetupComplete(bag)
  loop Frame Loop
    Scheduler->>World: tick()
    World->>Systems: execute(delta)
    Systems->>EventBus: publish (metrics/debug/collisions)
    RenderOrchestrator->>Renderers: render(scene)
  end
```

## Solar System Plugin Wiring
Key classes:
- `SolarSystemPlugin` (index) orchestrates adapters, systems, renderers, UI panel provider.
- Systems: `SolarSystemPhysicsSystem`, `CelestialDebugSystem`, `SolarSystemMetricsSystem`.
- Renderers: `SolarSystemRenderer`, optional `DynamicLightingRenderer` (gated by `dynamicLightingEnabled`).
- Adapter: `SolarSystemPhysicsAdapter` (manages celestial bodies, energy, periods, sync).
- Creation: `SolarSystemCreationService` + internal scene builder context (`__setSolarSystemSceneBuilderContext`).
- Control Panel: produced by `createSolarSystemControlPanelProvider` (time scale, presets, lighting, mutual gravity).

```mermaid
flowchart LR
  subgraph Core Services
    W[World] -- entities/components --> SSPPhysics
    EB[EventBus] <-- events --> Metrics & Debug
    RC[RenderingContext] --> SSR[SolarSystemRenderer]
  end

  SSPlugin[SolarSystemPlugin]
  Adapter[SolarSystemPhysicsAdapter]
  Metrics[SolarSystemMetricsSystem]
  Debug[CelestialDebugSystem]
  SSPPhysics[SolarSystemPhysicsSystem]
  DynLight[DynamicLightingRenderer]
  Creation[SolarSystemCreationService]
  Panel[ControlPanelProvider]

  SSPlugin --> SSPPhysics
  SSPlugin --> Metrics
  SSPlugin --> Debug
  SSPlugin --> SSR
  SSPlugin --> DynLight
  SSPlugin --> Adapter
  SSPlugin --> Creation
  SSPlugin --> Panel

  SSPPhysics <-- init/reinit --> Adapter
  SSPPhysics --> EB
  Metrics --> EB
  Debug --> EB
  Panel --> SSPlugin
  Creation --> W
  SSR --> RC
  DynLight --> RC
```

### Data Flow Highlights
- Time scaling applied inside `SolarSystemPhysicsSystem.execute` via `getTimeScale()`.
- Entity count changes force adapter reinitialization (`ensureAdapterInitialized`).
- Metrics system enriches `EVT_RUNTIME_PERF_STATS` payload with celestial + physics metrics.
- Debug system tracks overlay count and exposes structured per-body info.

## Rigid Body Plugin Wiring
Key classes:
- `RigidBodyPlugin` orchestrates physics engine, query adapter, systems, renderers, control panel.
- Systems: `ForceApplicationSystem`, `PhysicsSystem`, `RigidBodyDebugSystem`, `MetricsSamplerSystem`, `InputSystem`.
- Renderers: `RigidBodyRenderer`, `VelocityVectorRenderer`.
- Adapter: `PhysicsQueryAdapter` (active bodies snapshot + collisions).
- Physics Engine: `PhysicsEngineAdapter` (if none injected); runtime stepping registered with scheduler (id: `physics-core`).
- Creation: `RigidBodyCreationService`.
- Scene builder context: `__setRigidBodySceneBuilderContext` for tower building, etc.
- Control panel provider groups: physics settings, spawn, tower builder, visualization (mass coloring).

```mermaid
flowchart LR
  subgraph Core Services
    W[World] --> PhysicsSys
    EB[EventBus] <-- events --> Force & Debug & Metrics & Input
    RC[RenderingContext] --> RBRenderer & VelRenderer
    Sched[RuntimeScheduler] --> PhysicsEngine
  end

  RBPlugin[RigidBodyPlugin]
  PhysicsEngine[PhysicsEngineAdapter/IPhysicsEngine]
  QueryAdapter[PhysicsQueryAdapter]
  PhysicsSys[PhysicsSystem]
  Force[ForceApplicationSystem]
  Debug[RigidBodyDebugSystem]
  Metrics[MetricsSamplerSystem]
  Input[InputSystem]
  RBRenderer[RigidBodyRenderer]
  VelRenderer[VelocityVectorRenderer]
  Creation[RigidBodyCreationService]
  Panel[ControlPanelProvider]

  RBPlugin --> PhysicsSys
  RBPlugin --> Force
  RBPlugin --> Debug
  RBPlugin --> Metrics
  RBPlugin --> Input
  RBPlugin --> RBRenderer
  RBPlugin --> VelRenderer
  RBPlugin --> PhysicsEngine
  RBPlugin --> QueryAdapter
  RBPlugin --> Creation
  RBPlugin --> Panel

  PhysicsSys --> QueryAdapter
  PhysicsSys --> EB
  Force --> EB
  Debug --> EB
  Metrics --> EB
  Input --> EB
  Creation --> W
  Panel --> RBPlugin
  Sched --> PhysicsEngine
```

### Data Flow Highlights
- Physics stepping occurs in scheduler loop (`physics-core`), not inside `PhysicsSystem.execute` (which now only synchronizes state & gravity fallback).
- `PhysicsSystem` syncs Rapier bodies → ECS components + publishes collision events (`runtime-collision`).
- `ForceApplicationSystem` aggregates impulses and publishes `EVT_PHYSICS_FORCE_APPLIED`.
- `MetricsSamplerSystem` enriches next `EVT_RUNTIME_PERF_STATS` emission.
- `RigidBodyDebugSystem` counts overlays; activation/deactivation managed per-frame.
- `InputSystem` event-driven (`EVT_RUNTIME_INPUT_COMMAND`).
- Mass-coloring toggle propagates renderer state via control panel provider.

## Comparative Notes
| Aspect | Solar System | Rigid Body |
| ------ | ------------- | ---------- |
| Physics stepping | Inside `SolarSystemPhysicsSystem.execute` | External scheduler loop (`physics-core`) |
| Adapter focus | Orbital mechanics, energy, periods | Active body snapshots, collisions |
| Metrics enrichment | Celestial counts + energy / periods | Body count + step timing placeholder |
| Debug overlay basis | Celestial components (position/velocity) | Velocity flag + position + physics body |
| Time scaling | Applied via `getTimeScale()` | Not directly used (timestep adjustable via control panel) |
| Control panel | Time scale, mutual gravity, lighting, scenario creation | Gravity vector, timestep, spawn, tower build, visualization |

## Test References (Wiring Validation)
Solar System:
- `SolarSystemPlugin.activation.test.ts` – lifecycle activation.
- `SolarSystemPlugin.integration.test.ts` – end-to-end behavior.
- `SolarSystemPlugin.mutualGravity.test.ts` – adapter reinit + gravity mode.
- `SolarSystemMetricsSystem` related tests in metrics system directory.

Rigid Body:
- `RigidBodyPlugin.registerWithServices.test.ts` – service bag wiring.
- `RigidBodySceneBuilder.test.ts` – scene builder context binding.
- `RigidBodyRenderer.service-mode.test.ts` – renderer registration headless conditions.
- `systems/RigidBodyDebugSystem.test.ts` – debug overlay activation.
- `integration/RigidBodyEndToEnd.test.ts` – full pipeline.

## Edge Considerations
- Headless mode: `renderOrchestrator` may be absent; both plugins log a warning but continue.
- Adapter reinitialization triggers when entity counts change (Solar System) vs continuous snapshot rebuild (Rigid Body).
- Event bus resilience: publish calls wrapped in try/catch for fault tolerance.

## Quick Mental Model
```
[World] ← systems mutate & read components → adapters translate physics domain
   ↓ events
[EventBus] ← systems publish domain + perf/debug telemetry
   ↓ visual
[Renderers] ← read world state each frame (via orchestrator) → draw scene
```

## Future Improvement Hooks
- Strongly typed event bus interface (remove `any`).
- Energy conservation baseline tracking (Solar System).
- Collision energy metrics (Rigid Body).
- Unified perf event enrichment strategy between metrics systems.

---
Documentation complete. No runtime code modified.
