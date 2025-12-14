# Flag Simulation Not Moving — Analysis (2025-12-12)

## Scope
Requested:
- Analyze why **flag simulation** is “not working / not moving”.
- Explain why it *seems* other sims stopped working too.
- Compare flag plugin structure vs the two existing sims (Rigid Body + Solar System).
- Do **not** change code.

## Executive summary (most likely causes)
Based on the current wiring and plugin patterns, the symptoms "flag not moving" + "other sims stopped" are most consistent with one (or a combination) of:

1) **Global pause** is enabled
- When paused, `Studio.pause()` stops the frame loop, so *everything* freezes.
- This is easy to misdiagnose as “all sims broken”.

2) **World entities are cleared on plugin switch** (Rigid Body policy)
- `RigidBodyPlugin.setActive(false)` removes *all* entities from `world`.
- After switching away from rigid-body and back, the world may be empty until the user spawns/creates again.
- The Solar System sim also requires an explicit “Create Solar System” (or scenario) action; if entities were cleared, it will appear dead until recreated.

3) Flag simulation does run, but its “Start Simulation” action is effectively a no-op
- Flag systems are registered immediately at startup and do not require activation.
- `Start Simulation` in the flag control panel calls `createFlagSimulation()`, which only logs “Flag simulation ready”.
- If the user expects this button to *start the engine* (or unpause), it will feel like it does nothing.

## What actually drives motion in this app
### The frame loop
- `src/studio/frameLoop.ts` runs every frame and calls:
  - `runtimeScheduler.tick(dtSeconds)`
  - `world.run(dtMs)`
  - `renderOrchestrator.update(dtSeconds)`

If the app is paused (UI “Paused” toggle), none of the above executes.

### Flag simulation uses ECS systems, not a scheduler loop
- `FlagSimulationPlugin.createSystems()` registers:
  - `FlagWindSystem`
  - `FlagForceApplicationSystem`
  - `FlagConstraintSolverSystem`
  - `FlagConstraintAdaptationSystem`
  - `FlagIntegrationSystem`
  - `FlagMetricsSystem`
  - `FlagRendererUpdateSystem`

So, for the flag to move, **`world.run(dtMs)` must be advancing**.

## Concrete structural differences vs Rigid + Solar
### 1) Activation / switching behavior
- Studio activates/deactivates plugins only if they implement `setActive()` (`src/studio/eventWiring.ts`).

Rigid Body:
- Implements `setActive(false)` and clears entities (strong reset).

Solar System:
- Does not obviously implement `setActive()`.
- Will not be hidden/paused by plugin switching; it relies on explicit user actions to create bodies.

Flag:
- Implements `setActive(active)` but only:
  - shows mesh + debug cube on activation
  - calls `super.setActive(false)` on deactivation (which calls `renderer.clear()`)
- Flag simulation work (systems) continues regardless because systems aren’t removed or gated.

### 2) Scene builder parity
- Rigid Body provides `getSceneBuilder()`; the activation bridge tries to switch scene builders.
- Solar + Flag do not appear to provide `getSceneBuilder()`, so they do not follow the same pattern.

### 3) RuntimeScheduler usage
- Rigid Body uses scheduler loop (`physics-core`) for engine stepping.
- Solar + Flag do not register scheduler loops.

This means:
- If `world.run(dtMs)` is not running (paused), Solar + Flag will be fully static.
- Rigid Body may also appear static because its ECS systems (transform sync, etc.) run via `world.run(dtMs)`.

### 4) Flag wind logic mismatch (pattern inconsistency)
- `FlagWindSystem` generates a time-varying wind pattern and stores it on `meta.__windPattern`.
- `FlagForceApplicationSystem` does **not** consume this pattern; it delegates to `FlagClothPhysicsAdapter.applyForces()`, which uses its own seeded per-vertex wind.

Net effect:
- The “wind pattern system” is currently telemetry-only unless another system reads `meta.__windPattern`.
- This is not necessarily the root cause of “not moving”, but it’s a clear pattern mismatch vs the intention of having a wind system drive forces.

## Quick “what to check” checklist (no code changes)
### A) Confirm the app is not paused
- In the UI’s Simulation Controls, ensure `Paused` is **off**.
- If you’re unsure, in the browser console run:
  - `window.__studio?.isPaused()` (should be `false`).
  - If `true`, run: `window.__studio?.resume()`.

### B) Confirm the frame loop is advancing
In browser console:
- `window.__studio?.getPerformanceMetrics()`
  - Look at `totalFrames` and refresh it; it should increase over time when running.

### C) Confirm plugin registration happened
Flag should have logged (or can be probed):
- `window.__studio?.pluginRegistry?.getPlugins?.()?.map(p => p.getName())`

### D) If rigid/solar appear “stopped”, check whether entities were cleared
- Rigid’s deactivation clears `world` entities. After switching back:
  - Use the rigid-body UI to spawn objects again.
- Solar system also requires explicitly creating entities:
  - click “Create Solar System” or apply a scenario.

### E) Confirm flag is visible and has geometry
There is an existing integration test focused on visibility hypotheses:
- `test/integration/FlagVisibilityDiagnostics.integration.test.ts`

If the flag is visible but static, the likely issue is upstream (pause / world.run not executing) rather than renderer construction.

## Bottom line
- The **most plausible reason all sims "stopped"** is that the global simulation is paused (frame loop stopped), or that plugin switching cleared entities so other sims appear empty.
- The **flag plugin’s Start Simulation action** does not start/resume anything; it only logs, so it can feel broken if the user expects it to kick off motion.
- Flag also diverges from the “shared patterns” (scene builder, activation semantics, wind system actually driving forces).

## Follow-up (optional, still no code changes)
If you want, I can run a quick local check (no code edits) to confirm whether `world.run()` is being skipped due to pause by:
- launching `npm run dev` and inspecting `window.__studio` state, and/or
- running the existing integration tests related to flag visibility and the frame loop.
