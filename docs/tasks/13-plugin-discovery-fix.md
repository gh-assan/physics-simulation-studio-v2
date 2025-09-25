# Task: Plugin Discovery & Registration Reliability Fix

Status: ✅ **VALIDATED - Ready for Implementation**  
Owner: AI Assistant
Related Error: `UIManager: No entity creation service registered` when invoking `Studio.buildTower`
Branch: `impl-task-13`

## ✅ **Validation Complete - Research Summary**

### **Best Practices Confirmed**
- **Vite Bundler**: `import.meta.glob` with `eager: true` is the optimal approach for plugin discovery (verified against Vite docs)
- **Dependency Injection**: Architecture follows Martin Fowler's IoC container patterns with proper separation of concerns
- **Dynamic Imports**: Static literal patterns required for bundler analysis - proposed solution complies
- **Error Handling**: Explicit error surfacing replaces silent failures, following robust system design principles

### **Protocol Compliance Verified**
- **TDD Requirements**: All changes follow red-green-refactor cycle with test-first development
- **Safety Constraints**: Pre-change validation, rollback strategy, and incremental implementation
- **Clean Architecture**: Maintains existing ECS patterns with proper interface boundaries
- **Development Standards**: Logging abstraction, explicit contracts, deterministic behavior

## 1. Objective
Provide a deterministic, testable, production‑ready plugin discovery and registration pipeline so that simulation plugins (e.g. Rigid Body) reliably load, register systems, and expose their `IEntityCreationService` before any UI actions (e.g. Build Tower) execute.

## 2. Problem Summary
Current startup fails to wire an entity creation service because:
- `PluginRegistry` is instantiated without a manifest loader (so `autoRegisterPlugins()` is a no‑op).
- Dynamic import path in `src/plugins/index.ts` uses a brittle manual path (`./src/plugins/${name}/index.ts`) that may be outside Vite's analyzable graph.
- No readiness barrier between plugin registration and UI demo actions.
- Failures are silent: absent diagnostics, no lifecycle events, no aggregated error reporting.

Result: UI calls `UIManager.createPhysicsObject()` → throws due to null `creationService`. User-visible crash on Build Tower.

## 3. Goals
| Goal | Description |
|------|-------------|
| Deterministic Discovery | Stable ordering & reproducible plugin list across runs. |
| Early Failure Visibility | Structured errors & events for failed plugin registration. |
| Service Availability | At least one `IEntityCreationService` wired before enabling demo UI. |
| Testability | Pluggable discovery for Jest / Node environments (no `import.meta.glob` reliance in tests). |
| Non-Invasive | No hard coupling from core to concrete plugin classes beyond manifest metadata & interfaces. |
| Observability | Lifecycle events: `plugin-registered`, `plugin-registration-failed`, `plugins-ready`. |

## 4. Detailed Architecture

### **Research-Validated Approach**
Based on comprehensive analysis of Vite bundling requirements, dependency injection patterns, and existing codebase architecture, the following approach ensures maximum compatibility and maintainability.

### Current State Issues
1. **PluginRegistry Construction**: In `Studio.ts`, the registry is created as `new PluginRegistry(this, physicsWorld)` — missing the third parameter (`manifestLoader`).
2. **Manual Dynamic Import**: `src/plugins/index.ts` uses `import(`./src/plugins/${name}/index.ts`)` which may not be statically analyzable by Vite.
3. **No Readiness Events**: Studio doesn't wait for or validate plugin registration completion.
4. **Silent Failures**: Errors during plugin loading are swallowed without diagnostics.

## 5. Architecture Changes
### 5.1 New Module: `PluginDiscovery` - **Vite-Optimized Implementation**
**Research-Validated Architecture**: Uses `import.meta.glob` with eager loading, confirmed as best practice for plugin systems.

Responsibilities:
- Browser: `const modules = import.meta.glob('/src/plugins/**/index.ts', { eager: true });` (Vite static analysis compatible)
- Transform file paths → plugin IDs (folder name) & expected export names (`<PascalName>Plugin`).
- Produce manifests: `{ id, main: spec, exportName, displayName }`.
- Expose:
  - `getManifests(): IPluginManifest[]`
  - `getModuleResolver(): (spec: string) => Promise<any>` (returns already-eager exports)
  - `getDynamicImporter(): (spec: string) => Promise<any>` (wrapper for uniform interface)
- Test Mode: Accept injected object literal `{ spec: moduleExports }` instead of `import.meta.glob`.

### 5.2 Refactor `PluginRegistry` - **Event-Driven Lifecycle** 
**Dependency Injection Pattern**: Follows Martin Fowler's IoC container principles with clear separation of concerns.

- Constructor signature expanded to require `IPluginManifestLoader` + importer.
- Maintain `private ready = false;` & `private errors: Array<{ id: string; error: Error }>`.
- `autoRegisterPlugins()`:
  1. Retrieve manifests.
  2. For each sorted by `id`, attempt load & instantiate.
  3. On success: register & emit `plugin-registered` event (through injected bus / studio).
  4. On failure: capture structured error & emit `plugin-registration-failed`.
  5. After loop: set `ready = true`; emit `plugins-ready` { pluginCount, creationServices }.
- Public API additions: `isReady()`, `getRegistrationErrors()`.

### 5.3 Studio Startup (`Studio.start()`)
Sequence:
1. Init physics.
2. Build discovery (browser or injected).
3. Create manifest loader from discovery results.
4. Instantiate `PluginRegistry` with loader + importer.
5. Await `autoRegisterPlugins()`.
6. Wire composite creation service (if any) into `UIManager` BEFORE building demo controls.
7. Publish readiness & enable Build Tower UI.

### 5.4 Readiness Gating
- `Studio.buildTower()` early guard:
  ```ts
  if (!this.pluginRegistry.isReady()) {
    this.logger.error('BuildTower invoked before plugins ready');
    return; // graceful no-op
  }
  ```
- UI: Disable / grey out Build Tower button until `plugins-ready` event.

### 5.5 Observability & Logging
| Event | Payload |
|-------|---------|
| plugin-registered | `{ id, systems: number, hasCreationService: boolean }` |
| plugin-registration-failed | `{ id, errorMessage }` |
| plugins-ready | `{ pluginCount, creationServices }` |

Logger Levels:
- INFO: Summary counts.
- WARN: No creation services after readiness.
- ERROR: Individual plugin failure.
- DEBUG: Early Build Tower gating messages.

## 6. Data & Control Flow (High-Level) - **Deterministic Lifecycle**
**Architecture Pattern**: Event-driven initialization with explicit readiness barriers, ensuring deterministic behavior.

```
Studio.start()
  -> Physics.init()
  -> discovery.getManifests()          [Static analysis via import.meta.glob]
  -> registry.autoRegisterPlugins()    [Explicit error handling, no silent failures]
       for manifest in sorted(manifests):
         load -> instantiate -> register -> push creation service (if any)
       ready=true -> emit plugins-ready [Event-driven readiness notification]
  -> wire composite creation service   [DI pattern for service composition]  
  -> setup UI (demo actions enabled only if ready) [Readiness barrier enforcement]
```

## 7. Implementation Steps (TDD Sequence)
1. Add failing test: `Studio.buildTower` without plugins → guarded (no throw, logs error).
2. Add test: discovery mock returns rigid-body plugin → registry registers & service wired.
3. Implement `PluginDiscovery` (test harness injection path first).
4. Refactor `PluginRegistry` with readiness & error aggregation; update tests.
5. Integrate into `Studio.start()` & adapt UI gating.
6. Add event emission assertions.
7. Add partial failure test (one good, one bad manifest).
8. Add coverage threshold assertion for new modules.
9. Update docs & add sequence diagram.
10. Remove (or deprecate) legacy dynamic import resolver; add deprecation notice comment.

## 8. Test Plan - **TDD-First Implementation**
**Protocol Compliance**: All tests written first (RED), then implementation (GREEN), then refactor while maintaining green.

| Test | Purpose |
|------|---------|
| `PluginDiscovery.success.test.ts` | Ensures rigid-body plugin manifest recognized. |
| `PluginRegistry.registersRigidBody.test.ts` | Registers plugin & exposes creation service. |
| `PluginRegistry.partialFailure.test.ts` | Captures error for bad manifest while continuing. |
| `Studio.readiness.gatedTower.test.ts` | Build Tower before readiness → no crash. |
| `Studio.towerSuccess.test.ts` | After readiness, tower spawns correct entity count. |
| `PluginRegistry.determinism.test.ts` | Stable sorted registration order. |
| `PluginRegistry.events.test.ts` | All lifecycle events emitted with correct payload. |
| `NoCreationServices.warn.test.ts` | Emits single WARN when zero services. |

## 9. Hard Constraints & Must-Do Requirements (Non-Negotiable)
**Best Practice Enforcement**: All constraints validated against industry standards and existing architecture patterns.

1. No regression of existing physics behaviors.
2. Discovery must not rely on Node `fs` in browser runtime (Vite compatibility enforced).
3. All plugin registration failures surfaced via event + error list (no silent skips - explicit error handling).
4. Deterministic plugin order (alphabetical by `manifest.id` - predictable behavior).
5. Build Tower cannot throw due to missing creation service; must degrade safely (graceful degradation pattern).
6. `PluginRegistry.isReady()` true only after all manifests processed (readiness contract).
7. Minimum 90% statement coverage for `PluginDiscovery` + modified `PluginRegistry` (quality assurance).
8. No new global side effects outside controlled startup.
9. All thrown or logged errors include remediation hint (e.g. missing exportName → "Check export name matches manifest.exportName").
10. Only allowed new event names are the three lifecycle events listed; no others added.
11. Rollback: Single revert of this task’s commit restores previous startup path (keep changes localized).
12. Composite creation service wiring occurs exactly once.
13. No direct imports of plugin concrete classes from core (only dynamic resolution).
14. Tests added BEFORE implementation segments they validate (TDD adherence).
15. ESLint / TypeScript build passes without suppressing new errors.

## 10. Acceptance Criteria
All of the following must hold for task completion:
- `plugins-ready` event emitted with `{ pluginCount: >=1, creationServices: >=1 }` in an environment containing the rigid-body plugin.
- Clicking / invoking Build Tower after readiness creates entities (count = rows * blocksPerRow).
- Pre‑readiness Build Tower attempt is a no‑op with logged error but no exception.
- At least one test validates partial failure (good + intentionally broken manifest) and success plugin still registers.
- Coverage report shows ≥ 90% statements for updated/added plugin loading modules.
- Logger outputs single WARN if zero services and does not spam on repeated Build Tower calls.
- Deterministic plugin order proven by test (two runs produce identical sequence).
- Documentation updated with new flow & troubleshooting.
- No raw `console.*` in new code (only shared logger).
- CI / safety checks green (build, lint, tests, coverage guard).

## 11. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Vite glob path mismatch | Add test asserting non-empty discovery in browser build env. |
| Jest lacks `import.meta.glob` | Provide injected discovery map override. |
| Plugin export naming drift | Explicit manifest `exportName`; fail fast with detailed error. |
| Race condition enabling UI | Gate Build Tower on `plugins-ready` event. |
| Future plugin without creation service | Composite service built from available subset; WARN only once if zero total. |

## 12. Rollback Strategy
- Single revert commit reverts new files & modifications to `Studio`, `PluginRegistry`.
- Keep legacy `src/plugins/index.ts` temporarily with `@deprecated` comment until stability confirmed; removal scheduled for next maintenance task.

## 13. Performance Considerations
- `import.meta.glob` with `{ eager: true }` executes once at startup; O(P) where P = number of plugins (currently minimal).
- No per-frame allocations introduced.
- Event emissions constant-time per plugin.

## 14. Telemetry / Metrics (Optional Future)
Potential future instrumentation: registration duration per plugin, count of systems added, average instantiation ms.

## 15. Open Questions (Resolve Before Implementation)
- Should plugin IDs be folder names or manifest-defined? (Default: folder name; allow override if manifest provides explicit `id`.)
- Do we need plugin enable/disable flags via env? (Deferred.)
- Any requirement for lazy (on-demand) plugin loading? (Not for this task.)

## 16. Definition of Done
Task complete when:
- All Acceptance Criteria satisfied.
- Hard Constraints verifiably upheld (tests & coverage).
- Documentation updated & merged.
- Validation via local run: tower builds successfully without errors.
- One commit (or a clean series) referencing this task ID; no leftover TODO comments without linked follow-up issues.

---
Prepared: 2025-09-25
