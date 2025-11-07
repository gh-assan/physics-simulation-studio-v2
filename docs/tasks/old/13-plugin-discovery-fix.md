# Task: Plugin Discovery & Registration Reliability Fix

> Post-Task-18 Note (2025-09-27): References to `Studio.buildTower` remain here for historical context. As of Task 18 completion, that API has been fully removed and replaced by `Studio.buildScene('tower', ...)` with plugin-provided scene builders. Any future readiness gating or lifecycle work should reference the generic scene build pathway, not the legacy method.

Status: 🔄 **PARTIALLY IMPLEMENTED - REVIEW & ADJUSTED SCOPE**  
> Update (Fallback Removal – Minimal Change Implemented): The rigid-body hard-coded fallback path in `PluginRegistry.autoRegisterPlugins()` has been removed. `Studio.start()` now wires `PluginDiscovery` + `BrowserPluginManifestLoader` directly. A minimal readiness guard prevents `buildTower` from throwing when no plugins are discovered. Full lifecycle events and richer readiness handling remain scheduled for Phase 2.

> Supersedence Notice (Pivot to Static Generation): Remaining dynamic lifecycle/event scope defined here will be replaced by a new task introducing a build-time generated static plugin index (Task 14). This shifts discovery from runtime (`import.meta.glob` + manifest loader) to a deterministic generated descriptor list, eliminating the need for dynamic loading and simplifying readiness guarantees. Do not extend dynamic discovery further—refer to Task 14 for future implementation work.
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

## 1.1 Current Implementation Snapshot (2025-09-25 Review)
Implemented elements:
- `PluginDiscovery` class (Vite‑compatible path → manifest transformation, deterministic sorting, injectable test path)
- `BrowserPluginManifestLoader` and `NodePluginManifestLoader` abstractions
- Manifest validation tests (exportName required, invalid export cases, basic success)
- Fallback path in `PluginRegistry.autoRegisterPlugins()` that directly imports `@plugins/rigid-body` when no manifest loader is supplied (prevents previous runtime crash)
- Composite entity creation service wiring in `Studio.start()` (only if services exist)

Not yet implemented (per original design):
- Readiness lifecycle (`ready` flag, `isReady()`, `getRegistrationErrors()`)
- Event emissions: `plugin-registered`, `plugin-registration-failed`, `plugins-ready`
- Aggregated error collection & structured failure reporting
- Explicit gating of `Studio.buildTower()` (currently still throws if no creation service and fallback fails)
- Replacement of legacy dynamic resolving in `src/plugins/index.ts` with `PluginDiscovery` output in `Studio.start()`
- Removal / deprecation banner for legacy resolver (no `@deprecated` comment yet)
- Partial failure resilience test (good + bad plugin) – not present
- Coverage target verification (no explicit coverage assertion for discovery/registry modules)
- Single WARN on zero services (no code path presently enforcing this)

Constraint violation observed:
- Hard Constraint #13 (“No direct imports of plugin concrete classes from core”) is currently violated by fallback direct dynamic import of `@plugins/rigid-body` inside `PluginRegistry` (core layer). Although dynamic, it is a hard-coded knowledge of a specific plugin.

Risk posture: System now “works” for Rigid Body because of a shortcut path; robustness, observability, and extensibility goals remain unmet.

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

Implementation status (Review):
- Constructor signature: PARTIAL – accepts optional manifest loader & dynamic importer but not enforced; design intent was to require loader.
- Readiness state: NOT IMPLEMENTED.
- Error aggregation: NOT IMPLEMENTED (fail-fast throw semantics remain).
- Event emissions: NOT IMPLEMENTED.
- Fallback path: ADDED (not in original plan) – hard-coded plugin knowledge; trades determinism for immediate availability.

### 5.3 Studio Startup (`Studio.start()`)
Sequence:
1. Init physics.
2. Build discovery (browser or injected).
3. Create manifest loader from discovery results.
4. Instantiate `PluginRegistry` with loader + importer.
5. Await `autoRegisterPlugins()`.
6. Wire composite creation service (if any) into `UIManager` BEFORE building demo controls.
7. Publish readiness & enable Build Tower UI.

Implementation status (Review):
- Steps 1 & 2: Physics initialization present; discovery integration NOT wired (Studio constructs `PluginRegistry` without a manifest loader).
- Steps 3–5: NOT implemented (no discovery → no manifest loader → fallback branch executes instead).
- Step 6: Service wiring occurs IF fallback provides a service (works for rigid body).
- Step 7: No readiness publication; UI always enabled immediately.

### 5.4 Readiness Gating
- `Studio.buildTower()` early guard:
  ```ts
  if (!this.pluginRegistry.isReady()) {
    this.logger.error('BuildTower invoked before plugins ready');
    return; // graceful no-op
  }
  ```
- UI: Disable / grey out Build Tower button until `plugins-ready` event.

Implementation status (Review):
- Guard code: NOT PRESENT.
- UI disabling: NOT IMPLEMENTED.
- Current behavior: If fallback ever fails or additional plugins misconfigure, `UIManager.createPhysicsObject()` will throw (original failure mode still latent).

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

Implementation status (Review):
- Logging enhancements not added; only basic info logs + one warn on fallback failure.
- No structured payload events.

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

Status Summary:
| Step | Planned | Actual | Notes |
|------|---------|--------|-------|
| 1 | Failing guarded buildTower test | NOT DONE | Guard omitted; fallback masks issue |
| 2 | Discovery mock wiring test | PARTIAL | Discovery success test exists |
| 3 | Implement PluginDiscovery | DONE | Matches design |
| 4 | Refactor PluginRegistry (readiness/errors/events) | PARTIAL | Only manifest enforcement + fallback; no readiness/events |
| 5 | Integrate into Studio.start | PARTIAL | Registry created but without loader; fallback used |
| 6 | Event emission tests | NOT DONE | No events implemented |
| 7 | Partial failure test | NOT DONE | Missing |
| 8 | Coverage threshold assertion | NOT DONE | No explicit guard |
| 9 | Docs update (sequence diagram) | IN PROGRESS | This review updating docs; diagram still missing |
| 10 | Deprecate legacy resolver | NOT DONE | `src/plugins/index.ts` still active without notice |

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

Implemented Tests Snapshot:
- Present: `PluginDiscovery.success.test.ts`, several `PluginRegistry.*.test.ts` (manifest validation, export name requirement, loading basic path), `FallbackPluginRegistration.test.ts`.
- Missing: readiness gating, events, partial failure, explicit determinism for registry order (only discovery ordering is covered), WARN-on-zero-services behavior.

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

### 9.1 Hard Constraint Compliance Review
| # | Requirement | Status | Evidence / Notes | Recommendation |
|---|-------------|--------|------------------|----------------|
| 1 | No physics regression | UNKNOWN | Not explicitly re‑tested in this task | Add basic smoke test referencing existing physics behavior |
| 2 | Browser discovery no fs | COMPLIANT | `PluginDiscovery` avoids fs | Keep |
| 3 | Failures surfaced via events & error list | NON-COMPLIANT | No events; throws directly | Implement event + error collection layer |
| 4 | Deterministic order | PARTIAL | Discovery sorted; registry does not enforce / test | Add registry order test & explicit sort before load |
| 5 | Build Tower graceful when no service | NON-COMPLIANT | Still throws (guard absent) | Add guard + log degradation |
| 6 | isReady() contract | NON-COMPLIANT | Not implemented | Add readiness tracking |
| 7 | ≥90% coverage on new modules | UNKNOWN | No enforced threshold | Add coverage check or jest threshold config update |
| 8 | No unwanted global side effects | PROBABLE | No globals added beyond fallback import | Accept |
| 9 | Error messages with remediation | PARTIAL | Some manifest errors generic | Expand messages with hints |
|10 | Only 3 new event names | NON-COMPLIANT | No events emitted | Implement events as specified |
|11 | Single revert rollback | PARTIAL | Fallback path increases diff surface | Localize changes when adding readiness to ease revert |
|12 | Single composite wiring | COMPLIANT | Occurs once in `Studio.start()` | Keep |
|13 | No direct plugin imports from core | VIOLATED | Fallback direct import of rigid-body | Replace fallback with discovery-driven mandatory manifest loader |
|14 | TDD adherence | PARTIAL | Some tests added after code (fallback) | For remaining features, restore red→green cycle |
|15 | Lint/build clean | ASSUMED | Not verified in this review | Run safety/check pipeline to confirm |

Summary: Critical gaps (#3, #5, #6, #10, #13) prevent declaring task complete per original definition.

### 9.2 Prioritized Remediation (Essential vs Optional)
Essential (blockers for production-grade readiness): Readiness state & guard (#5/#6), lifecycle events & error aggregation (#3/#10), removal of hard-coded fallback (#13), deterministic registry ordering enforcement (#4), graceful degradation path (#5), updated error messaging (#9 partial), tests for partial failure and events.

Optional (can defer): Coverage threshold automation (#7) if general project thresholds already high; sequence diagram (#9 Step 9) for a later doc enhancement; WARN-on-zero-services throttling (low complexity but not blocking core function); deprecation banner removal scheduling.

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

### 10.1 Adjusted Acceptance Criteria (Proposed for Completion Phase 2)
To close the task fully, the system MUST after remediation:
1. Emit all three lifecycle events with documented payloads; tests assert payload correctness.
2. Provide `pluginRegistry.isReady()` and `getRegistrationErrors()`; `Studio.buildTower()` returns early (logging ERROR) if not ready or no service.
3. Replace fallback rigid-body import with discovery + manifest loader path; if zero manifests, emit `plugins-ready` with counts (0,0) and WARN once.
4. Achieve ≥90% statement coverage for `PluginDiscovery` + updated `PluginRegistry` confirmed in coverage report (add per-file threshold or jest config update).
5. Add tests: partial failure continues loading remaining plugins; events emission; readiness gating; deterministic order; WARN-on-zero-services.
6. Update doc sequence diagram & add troubleshooting subsection (missing exportName, no creation services).
7. Error messages include remediation hints (e.g., "Check that exportName matches actual class export in plugin index").

### 10.2 Interim Status Against Original Criteria
| Criterion | Met? | Notes |
|----------|------|-------|
| plugins-ready event emitted | NO | Not implemented |
| Build Tower after readiness spawns entities | PARTIAL | Works only via fallback path |
| Pre-readiness Build Tower no-op | NO | Still throws if fallback absent |
| Partial failure resilience | NO | Missing test & logic |
| Coverage ≥90% (discovery/registry) | UNKNOWN | Not enforced |
| Single WARN zero services | NO | No logic |
| Deterministic order proven via registry test | NO | Only discovery ordering tested |
| Documentation updated | IN PROGRESS | This review adds status; remaining diagrams pending |
| No raw console usage | YES | Current new code uses logger or none |
| CI green | UNKNOWN | Pending run |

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

### 16.1 Phase 2 (Completion) Action Plan
1. Implement readiness + events + error aggregation in `PluginRegistry`.
2. Integrate `PluginDiscovery` + `BrowserPluginManifestLoader` into `Studio.start()`; remove rigid-body fallback; add deprecation note then delete in same commit (documented in changelog section inside PR description).
3. Add guard to `Studio.buildTower()`.
4. Add new tests (events, partial failure, readiness guard, determinism, zero services WARN) – write first (RED) then implement.
5. Expand error messages with remediation hints.
6. Add coverage assertion (jest config threshold or per-file expectation in a meta test).
7. Update documentation with sequence diagram & troubleshooting section.
8. Re-run safety / TDD compliance scripts; ensure no direct plugin imports remain in core.

### 16.2 De-scope Considerations (If Time-Constrained)
If immediate delivery prioritized over full observability, minimally required for stability: remove hard-coded fallback, add readiness guard, ensure discovery-driven loading, and add partial failure resilience. Events/metrics could then be a follow-up task, but this would diverge from original goals; explicit product owner approval needed before de-scoping.

---
Prepared: 2025-09-25
