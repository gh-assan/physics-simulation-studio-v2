# Plugin Structure Reference (Rigid + Solar)

This document captures the *actual* working patterns used by the existing simulation plugins in this repo (Rigid Body + Solar System), and the core wiring that makes plugins tick.

## 1) Core Runtime: what makes “things move”

### Frame loop → Scheduler → World → Render
The main loop is wired in:
- `src/studio/frameLoop.ts`

Per frame:
1. Compute $dt$ (seconds) and apply `Studio.timeScale`
2. Tick runtime loops: `runtimeScheduler.tick(dtSeconds)`
3. Run ECS systems: `world.run(dtMs)` where `dtMs = dtSeconds * 1000`
4. Render: `renderOrchestrator.update(dtSeconds)`

Key implications:
- **Two update channels exist**:
  - **RuntimeScheduler** loops get $dt$ in **seconds**.
  - **World systems** get $dt$ in **milliseconds**.
- A simulation can be driven by either or both.

### Global pause behavior
- `Studio.pause()` stops the frame loop (`frameLoop.stop()`), so **nothing advances**.
- `Studio.resume()` restarts the frame loop.
- UI exposes a global `Paused` toggle in `UIManager.setupSimulationControls()`.

## 2) Plugin loading and lifecycle

### Static plugin registration
- Plugins are statically listed in `src/plugins/__generated__/plugin-descriptors.ts`.
- `bootstrapCore()` calls `PluginRegistry.registerGenerated(GENERATED_PLUGINS)`.

### BaseSimulationPlugin wiring
Most plugins extend `BaseSimulationPlugin` (`src/core/BaseSimulationPlugin.ts`), which does:
1. Wire services (`world`, `renderingContext`, `eventBus`, `logger`, `scheduler`, `studio`)
2. `createSystems()` then `world.addSystem(system)` for each
3. `createRenderers()` then register them via `RenderOrchestrator.registerRenderer(renderer)`
4. Call `onSetupComplete(bag)`

Important: **systems and renderers are created and registered at startup** for *all* plugins.

### “Activation” is UI-only unless the plugin participates
Plugin switching is event-driven:
- UI publishes `plugin-changed`
- `setupStudioEventBridges()` listens and calls `plugin.setActive(true/false)` **only if implemented**.

Implications:
- If a plugin **does not** implement `setActive`, it is effectively always-active (its systems still run; its renderers are still registered).
- `BaseSimulationPlugin.setActive(false)` does *not* unregister systems or renderers; it only calls `renderer.clear()` (if present) and `onCleanup()`.

## 3) Reference plugin shapes

### A) Rigid Body plugin (ECS + Scheduler)
Primary file:
- `src/plugins/rigid-body/index.ts`

Key traits:
- Uses ECS systems for input/forces/transform sync/metrics (`createSystems()`).
- Registers a scheduler loop in `onSetupComplete()`:
  - loop id `physics-core`, always active, calls `physicsEngine.step()`.
- Implements `getSceneBuilder()` (scene builder integration).
- Implements `setActive(active)` and on deactivate clears *all* ECS entities from the world.

Notes:
- Clearing entities on deactivate is a strong policy; it can make other simulations appear “empty” after switching.

### B) Solar System plugin (ECS-only)
Primary file:
- `src/plugins/solar-system/index.ts`

Key traits:
- Uses ECS systems only: `SolarSystemPhysicsSystem`, debug, metrics.
- Does **not** register a runtime scheduler loop (it relies on `world.run(dtMs)` for stepping).
- Exposes an entity creation service and a control panel provider.
- Does not appear to implement `setActive()` or `getSceneBuilder()` (so switching won’t hide it, and scene builder switching won’t engage).

## 4) “Correct” baseline expectations for a new plugin (derived from the above)

A plugin that behaves predictably under switching should typically:
- Extend `BaseSimulationPlugin`.
- Drive simulation via one of:
  - **World systems** (ECS) using `world.run(dtMs)` *or*
  - **Scheduler loop** using `runtimeScheduler.tick(dtSeconds)`
  - (mixing is ok but must be explicit about dt units).
- Provide `getControlPanelProvider()` for UI controls.
- Optionally implement:
  - `setActive(active)` to hide/show visuals and/or stop work
  - `getSceneBuilder()` if the studio expects scene builders to switch with plugins

If a plugin has a “Start Simulation” button, it should be clear whether it:
- only spawns entities, or
- also resumes the global frame loop (if paused), or
- is a pure no-op.
