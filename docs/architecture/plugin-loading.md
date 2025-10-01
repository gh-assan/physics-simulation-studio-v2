# Plugin Loading Architecture

## Overview
The plugin system allows simulation extensions (plugins) to register new components, systems, and entity creation services without modifying core code. Phase 10 remediation introduced stricter contracts and a browser-compatible pathway via dependency injection (DI) for dynamic imports.

## Goals
- Frontend-only compatibility: no `fs` or `path` usage in runtime bundle.
- Deterministic plugin entry selection: explicit `exportName` in manifest.
- Clear error surfacing: invalid manifests or missing modules throw (not silently ignored).
- Testability: dynamic import logic is injectable and fully mockable in unit tests.

## Key Components
- `PluginRegistry`: orchestrates discovery + activation; now receives an injected `dynamicImporter(spec: string) => Promise<any>` with default implementation `spec => import(spec)`.
- `IPluginManifestLoader`: abstraction for producing an ordered set of plugin manifests. Two implementations envisioned:
  - `BrowserPluginManifestLoader`: Accepts in-memory manifest descriptors / module map (already implemented) and returns validated manifests.
  - `NodePluginManifestLoader`: (Dev / tooling) May use filesystem for local plugin discovery (not bundled in browser build).
- Manifest Contract:
  ```ts
  ````markdown
  # Plugin Loading Architecture

  ## Overview
  The plugin system allows simulation extensions (plugins) to register new components, systems, and entity creation services without modifying core code. Phase 10 remediation introduced stricter contracts and a browser-compatible pathway via dependency injection (DI) for dynamic imports.

  ## Goals
  - Frontend-only compatibility: no `fs` or `path` usage in runtime bundle.
  - Deterministic plugin entry selection: explicit `exportName` in manifest.
  - Clear error surfacing: invalid manifests or missing modules throw (not silently ignored).
  - Testability: dynamic import logic is injectable and fully mockable in unit tests.

  ## Key Components
  - `PluginRegistry`: orchestrates discovery + activation; now receives an injected `dynamicImporter(spec: string) => Promise<any>` with default implementation `spec => import(spec)`.
  - `IPluginManifestLoader`: abstraction for producing an ordered set of plugin manifests. Two implementations envisioned:
    - `BrowserPluginManifestLoader`: Accepts in-memory manifest descriptors / module map (already implemented) and returns validated manifests.
    - `NodePluginManifestLoader`: (Dev / tooling) May use filesystem for local plugin discovery (not bundled in browser build).
  - Manifest Contract:
    ```ts
    interface IPluginManifest {
      name: string;              // unique plugin name
      module: string;            // module spec passed to dynamicImporter
      exportName: string;        // named export expected from the module
      kind?: 'simulation' | 'other-future';
    }
    ```

  ## Load Sequence
  1. Registry asks manifest loader for manifests.
  2. For each manifest, registry invokes `dynamicImporter(manifest.module)`.
  3. It retrieves `mod[manifest.exportName]`. If missing, throws explicit error including plugin name & expected export.
  4. Plugin class is instantiated (constructor receives `(studio, physicsWorld)` when conforming to `ISimulationPlugin`).
  5. Plugin `register()` or equivalent lifecycle attaches systems/services.

  ## Error Handling Principles
  - Missing module mapping → throw Error("Plugin module not found: <spec>").
  - Missing export → throw Error("Expected export <exportName> in module <spec> for plugin <name>").
  - Plugin instantiation or registration error → allow throw (surfaced to caller) OR log via `ILogger` then continue if configured (future policy switch). Currently we favor fail-fast for deterministic test coverage.

  ## Browser Compatibility Strategy
  Instead of filesystem scanning, a build step (or manual configuration) supplies:
  ```ts
  const manifests: IPluginManifest[] = [
    { name: 'rigid-body', module: '/plugins/rigid-body/index.js', exportName: 'RigidBodyPlugin' }
  ];
  const moduleMap: Record<string, any> = {
    '/plugins/rigid-body/index.js': () => import('/plugins/rigid-body/index.js'),
  };
  ```
  `BrowserPluginManifestLoader` wires these into the registry. During tests, the moduleMap functions can resolve to jest mocks.

  ## Testing Patterns
  - Behavior Test (success path): inject importer returning a mock plugin class; assert registration side-effects.
  - Failure: importer rejects or returns object missing export; test asserts thrown message substring.
  - Manifest Validation: ensure each manifest has name/module/exportName; invalid fields trigger error before import attempt.

  ## Future Enhancements
  - Vite `import.meta.glob` integration: generate `moduleMap` automatically at build time.
  - Hot reload: watch plugin modules during development & re-register on change.
  - Plugin lifecycle events: `onLoad`, `onUnload`, `onActivate`, `onDeactivate` to enable plugin switching.
  - Version compatibility metadata (engine version handshake) to guard incompatible plugins.

  ## Migration Notes for Plugin Authors
  - Ensure default export patterns are replaced with named export matching `exportName` in manifest.
  - Provide `getParameterSchema(): IParameterSchema | null` for UI integration.
  - Avoid side-effects in top-level plugin module; perform initialization inside class methods.

  ## Open Items
  - Enforce schema of manifests via runtime guard + TypeScript type.
  - Provide CLI or build script to generate manifest list from source tree (optional for manual config).

  ---
  Document Status: Initial draft (Phase 10). Update once negative path tests (loader failures) are implemented.

  ### NullPhysicsEngine (Task 25 – Runtime Boundary Hardening)

  `NullPhysicsEngine` provides an inert `IPhysicsEngine` implementation so `Studio` can expose a stable physics interface while remaining runtime-agnostic. Key properties:

  - Immediate no-op `init()` and `isInitialized()` returns `true`.
  - Deterministic defaults: gravity `{ x:0, y:-9.81, z:0 }`, timestep `1/60`.
  - Stable world handle stub whose `gravity` object retains reference identity; updating gravity mutates the existing object so observers holding the handle see changes.
  - No-op `step()` avoids accidental reliance on simulation side-effects.

  This avoids leaking a concrete physics library into `Studio` during Task 25 hardening. Real physics adapters (e.g., rigid-body plugin) can replace or wrap it without modifying `Studio` code. Plugins should treat it like any other engine via interface, not by identity checks.

  Rationale: Enables early UI/control panel bootstrap, scheduler wiring, and test harness stability before physics adapter readiness, reducing churn during multi-runtime abstraction work.

  ## Runtime Abstraction (Task 25)

  Studio is now runtime-agnostic and can coordinate any simulation type (physics, cellular automata, fluid, AI swarm) without internal code changes.

  ### Creating a New Runtime Plugin

  1. **Create plugin structure**:
     ```
     src/plugins/my-runtime/
       ├── index.ts          # Main plugin class
       ├── systems/          # ECS systems
       └── components/       # ECS components
     ```

  2. **Implement runtime loop**:
     ```ts
     // In registerWithServices(bag)
     bag.scheduler?.register({
       id: 'my-runtime',
       priority: 50,
       tick(dt) { /* runtime logic */ }
     });
     ```

  3. **Add control panels** (optional):
     ```ts
     getControlPanelProvider() {
       return {
         id: 'my-runtime',
         getParameterGroups: () => [/* UI panels */]
       };
     }
     ```

  4. **Register plugin**: Run `npm run gen:plugins` to update descriptors.

  ### Key Interfaces
  - `IRuntimeLoopV2`: Runtime execution loop with priority-based scheduling
  - `IControlPanelProvider`: UI panel contribution
  - `CoreServiceBag`: Plugin services (logger, eventBus, world, scheduler)

  Studio bootstrap sequence: plugin discovery → runtime registration → `initAll()` → render loop.

  ````
