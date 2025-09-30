# Task 24 – Core Boundary Hardening & Simulation Plugability

Date: 2025-09-29
Branch: impl-task-24
Status: In Progress
Started: 2025-09-29

## Progress Tracking

### Current Status
**Phase:** Phase 2 - Physics Engine Extraction (Service Bag path landed)
**Last Updated:** 2025-09-30

### Completed Steps
- ✅ Task document analysis and boundary violation identification
- ✅ Detailed implementation roadmap created
- ✅ **Step 1: Foundation Interfaces** - Created core abstraction interfaces
  - ✅ IRuntimeLoop interface for plugin-provided simulation loops
  - ✅ IControlPanelProvider interface for plugin UI controls
  - ✅ IMeshFactory interface for plugin geometry creation
  - ✅ IRenderingHost interface for minimal rendering host
  - ✅ IGenericCreationParams interface replacing physics-specific params
  - ✅ Comprehensive test suite for all interfaces
  - ✅ Fixed biome configuration to exclude auto-generated files
  - ✅ Successfully committed with all quality gates passing

### Current Work
- 🔄 **Step 3 Prep:** Rendering Host extraction pending (physics adapter + service bag path complete)
- ⏸️ Step 3: UI Decoupling - Pending physics extraction
- ⏸️ Step 4: Rendering Separation - Pending UI decoupling
- ⏸️ Step 5: Service Container - Pending rendering separation
- ⏸️ Step 6: Cleanup & Documentation - Pending service container
- ⏸️ Step 7: Boundary Enforcement - Final safety validation

### Next Actions (High-Level Remaining)
1. Introduce minimal `RenderingHost` wrapper and expose via `CoreServiceBag`.
2. Begin UI decoupling (extract spawn action & delegate shape/kind decisions to plugin).
3. Token guard (warn mode) for shape & physics param leakage in core.
4. Geometry creation migration (`IMeshFactory` + deprecations in `GraphicsManager`).
5. Rendering orchestrator decouple from physics world.
6. Boundary enforcement tests & pattern guard escalation.

## Objective
Eliminate domain leakage (physics, specific shapes, simulation algorithms, plugin-specific assumptions) from `src/core` so that **any new simulation type** (alternate physics engine, non-physics simulation, AI/graph sim, fluid, soft-body, etc.) can be added **without modifying core**. Core must become a stable host platform (ECS + orchestration + UI shells + extension points) with zero hard-coded knowledge of:
- Shapes (cube, sphere, cylinder, etc.)
### Current Status
**Phase:** Phase 2 (Physics Engine Extraction) – Interfaces complete, engine relocated; boundary leaks still present in UI & Graphics
**Last Updated:** 2025-09-29 (auto-updated)
- Physics engine implementation (Rapier specifics, gravity schema, step timing)
- Plugin scene-building strategies
### Progress Snapshot (Earlier Partial Extraction)
- (Historic) Partial state recorded prior to service bag implementation retained for audit.
### Current Status
**Phase:** Phase 2 (Physics Engine Extraction) – Interfaces complete, engine relocated; boundary leaks still present in UI & Graphics
**Last Updated:** 2025-09-29 (auto-updated)
### Current Work (2025-09-30 UPDATE)
- ✅ **UI Spawn Delegation Complete:** `UIManager.spawnFromCurrentState` no longer contains shape or physics parameter branching; all interpretation moved to `RigidBodyCreationService.createFromUIState`.
- ✅ Composite creation service (`CompositeEntityCreationService`) now fans out `createFromUIState` enabling multi-plugin compatibility.
- ✅ Integration test `PluginParametersSpawn.test.ts` updated & green without fallback path (delegation verified end-to-end).
- ✅ Removed transitional any-cast; architecture test `NoAnyCastsCoreStudio.test.ts` passing.
- ✅ Removed temporary test fallback logic after successful delegation.
- ⏳ Geometry creation still in `GraphicsManager` (pending Rendering Separation phase).
- ⏳ Pattern guard for shape/physics tokens in core not yet enforced (planned when geometry moves).
- ⏳ Parameter panel still built from rigid-body schema directly (control panel provider abstraction not yet introduced).

- ⏸️ Step 3 (Remaining UI Decoupling Items): Control panel provider interface + physics settings migration.
- ⏸️ Step 4: Rendering Separation – Not started (geometry/material creation still centralized).
- ⏸️ Step 5: Service Container – Partially realized (service bag + renderingHost present; panel providers pending).
- ⏸️ Step 6: Cleanup & Documentation – Ongoing (this document updated).
- ⏸️ Step 7: Boundary Enforcement – Pending pattern guard & token tests.

### 2025-09-30 Progress (Evening Update)
**Scope:** Any-cast elimination + legacy panel test retirement + provider typing hardening

Completed in this slice:
1. Removed final `(provider as any)` from `UIManager.setupControlPanels` using a structural resolver function (no suppression needed). Architecture any-cast guard now passes for this path.
2. Deleted legacy parameter panel tests (`UIManagerParameters.test.ts`, `UIManagerDelegatedSpawn.test.ts`) that referenced removed APIs post Task24 migration; replaced coverage with provider-driven spawn test `PluginParametersSpawn.test.ts` already green.
3. Updated `Studio` provider discovery block to use structural type detection without any-casts and addressed biome formatting + unused variable (retained `_providerRegistered` placeholder for future conditional logic if fallback logic is reintroduced).
4. Ensured safety gates (lint, biome, pattern guard, tests, coverage) all pass; committed via safe commit pipeline.

Resulting deltas:
- Core any-cast count in guarded files: 0 (per `AnyCastUsage` test) for updated regions.
- Test suite: -2 legacy tests (removed), total adjusted to 152 suites / 397 tests with no loss of functional coverage for spawn behavior.
- Removed `NoBuildTowerReferences.guard.test.ts` (obsolete boundary pattern) as part of cleanup; to be replaced by forthcoming token guard tests in boundary enforcement phase.

Next micro-step candidates:
1. Move physics settings panel (gravity/timestep) into a control panel provider contributed by rigid-body plugin.
2. Introduce initial forbidden token guard for shape & physics property leakage (warn mode) before larger rendering host extraction.
3. Begin carving out `RenderingHost` wrapper to shrink `GraphicsManager` surface.

All changes validated through `npm run safety-check` prior to commit.

1. **src/core/PhysicsEngine.ts**:
   - Direct import: `import RAPIER, { World as RapierWorld } from "@dimforge/rapier3d-compat"`
   - Physics-specific logic embedded in core

### Immediate Next Slice (Planned 2025-09-30)
1. Implement `RenderingHost` (scene accessor + add/remove) – inject into `CoreServiceBag`.
2. Update `PluginRegistry.getServiceBag()` to populate `renderingHost` once available.
3. Add minimal unit test for `RenderingHost` creation (smoke) and adjust any renderer registration to prefer host if trivial.
4. Safe commit and update document (then proceed to UI spawn action delegation).
2. **src/core/UIManager.ts** (PRIOR VIOLATION – RESOLVED for spawn logic)
   - Shape branching & physics param handling removed (delegated to plugin service). Remaining leakage: physics settings panel (gravity, timestep) still defined directly.
### Next Actions (Updated)
1. Refactor `IStudio` / `IPluginDescriptor` usage to treat physics engine as plugin capability (remove implicit always-present assumption)
2. Introduce `CoreServiceBag` & update `PluginRegistry` (or new bootstrapper) to pass dependencies instead of a physics world
4. Replace shape & physics param tokens in `UIManager` with interim delegated calls (prepare for full control panel provider integration)
5. Start splitting `GraphicsManager`: introduce thin `RenderingHost` wrapper exposing only scene graph operations; leave old methods deprecated
6. Add pattern guard rules (initially allow legacy tokens behind TODO annotation) & architecture test toggled to warn mode
7. Commit in small slices using safe commit protocol; update this document after each sub-step
   - Hard-coded shapes: `"cube"`, `"sphere"`, `"cylinder"`
| `GraphicsManager.ts` | Rendering | Hard-coded physics object & shapes (cube/sphere/cylinder) + random colors for "physics objects" | ❌❌ (UNTOUCHED) |
| `UIManager.ts` | UI composition | Explicit physics settings (gravity, timestep), shape branching, mass/friction/restitution, spawn logic | ❌❌ (UNTOUCHED) |
| `PhysicsEngine.ts` | Physics impl | Entirely physics (belongs in plugin layer, not core) | ✅ (MOVED) |
4. **src/core/PluginRegistry.ts** (line 1):
   - Direct Rapier dependency: `import { World } from "@dimforge/rapier3d-compat"`

5. **src/interfaces/IPhysicsEngine.ts**:
   - Exposes Rapier type: `getWorld(): World` instead of generic interface

### Existing Safety Infrastructure
- ✅ Pattern guard system in `scripts/pattern-guard.js` (96 checks passing)
- ✅ 96 architecture tests in `test/architecture/`
- ❌ No core boundary enforcement rules (yet)
- ❌ Interface contract test expects wrong pattern (`unknown` vs `World`)

## Current Core File Inventory & Leakage Assessment
| File | Role | Leakage Observed | Severity |
| `System.ts` | ECS base | None | ✅ |
| `Logger.ts` / `SharedLogger.ts` | Infra | None | ✅ |
| `ApplicationEventBus.ts` | Event infra | None | ✅ |
| `InteractionSystem.ts` | Selection UX | Uses mesh.userData.entityId: neutral | ✅ |
| `PropertyInspectorSystem.ts` | UI/Inspector | Relies on static `schema` on components: acceptable | ✅ |
| `VisibilityOrchestrator.ts` | UI toggling | Three.js coupling (acceptable as rendering infra) | ⚠ (render infra) |
| `VisualEffectsSystem.ts` | Transient visuals | Three.js mesh userData coupling (render infra) | ⚠ |
| `SafeSceneResetService.ts` | Scene mgmt | List of infra object type strings (lighting names) | ⚠ (could externalize) |
| `RenderOrchestrator.ts` | Render pass orchestrator | Depends on physics `World` type and passes it to renderers | ❌ (physics knowledge) |
| `GraphicsManager.ts` | Rendering | Hard-coded physics object & shapes (cube/sphere/cylinder) + random colors for "physics objects" | ❌❌ |
| `UIManager.ts` | UI composition | Explicit physics settings (gravity, timestep), shape branching, mass/friction/restitution, spawn logic | ❌❌ |
| `CompositeEntityCreationService.ts` | Delegation | Tied to `PhysicsCreationParamsBase` shape property | ❌ (should be generic kind) |
| `PluginRegistry.ts` | Plugin lifecycle | Direct Rapier `World` dependency & `register(world, studio)` signature; also scene builder selection heuristics | ❌ |
| `PhysicsEngine.ts` | Physics impl | Entirely physics (belongs in plugin layer, not core) | ❌ (misplaced) |
| `createGraphicsManager.ts` | Factory | Fine except returns concrete class | ⚠ (could expose interface only) |
| `createSceneResetService.ts` | Factory | Fine | ✅ |

## Leakage Categories
1. Physics Engine Coupling:
   - `PhysicsEngine.ts` lives inside core (should be a plugin-provided adapter implementing `IPhysicsEngine`).
   - `PluginRegistry` stores concrete Rapier `World` and passes it directly into plugin `register`.
   - `RenderOrchestrator.update(world, dt)` forces all renderers to know about Rapier world.
2. Shape & Object Creation Coupling:
   - `UIManager.spawnFromCurrentState()` branches on `shape === "sphere"|"cylinder"|"cube"` and injects physics params (mass, friction...).
   - `GraphicsManager.createPhysicsObject()` and `addMesh()` treat geometry types explicitly and include physics semantics in naming.
   - `CompositeEntityCreationService` delegates using `params.shape`; naming & schema tied to physics.
3. Parameter Schema Leakage:
   - Core defines/consumes mass, friction, restitution, timestep, gravity UI controls.
4. Rendering/Infra Mix:
   - `GraphicsManager` merges responsibilities: scene infra + domain object geometry factory + material semantics ("physics-appropriate appearance").
5. Scene Reset Domain Strings:
   - `SafeSceneResetService` embeds infrastructure type names (OK short-term, could externalize to a registry of infra markers).

## Hard Architectural Constraints (Proposed)
MUST:
1. Core MUST NOT import concrete physics engine modules (e.g., `@dimforge/rapier3d-compat`) – only interfaces.
2. Core MUST expose extension points via pure TypeScript interfaces: `ISimulationRuntime`, `IEntityFactory`, `IRenderIntegration`, `IParameterPanelProvider`.
3. No file in `src/core` may contain string literals identifying simulation shapes ("cube", "sphere", etc.) – shape taxonomy belongs to plugins.
4. No file in `src/core` may contain simulation object physical property names (mass, friction, restitution, damping, etc.) except inside interface definitions.
5. UI spawning logic MUST be delegated to a plugin-provided `ISpawnController` – core UI only renders generic control groups produced by plugin descriptors.
6. Rendering geometry creation MUST be fully delegated: `GraphicsManager` only manages scene graph operations (add/remove/update) given externally created `THREE.Object3D` instances.
7. `PhysicsEngine.ts` MUST be moved out of core into a plugin (e.g., `plugins/rigid-body/PhysicsEngineAdapter.ts`). Core keeps only `IPhysicsEngine` interface.
8. `RenderOrchestrator` MUST NOT accept a physics-specific world; it requests each registered renderer to supply any per-frame update via a generic context object (opaque bag) or has a generic `tick(dt)`; physics stepping occurs in plugin runtime prior to render orchestrator.
9. `PluginRegistry` MUST treat plugin registration with a capability descriptor (no direct world injection); plugins pull required services from a dependency bag (inversion).
10. Core test suite MUST fail if forbidden tokens are reintroduced (static grep enforcement + pattern guard rule).

SHOULD:
1. Replace `shape` with `kind` (generic) in creation params inside core; plugins interpret taxonomy.
2. Introduce `IParameterSchemaGroup` emitted by plugins so UI can build nested panels without domain logic.
3. Extract infrastructure object type identifiers to `core/constants/sceneInfra.ts` for central governance.
4. Add semantic boundary tests validating no modules in `core` import from `three` except `GraphicsManager` (or future `RenderingHost`).
5. Provide `IVisualEffect` interface so `VisualEffectsSystem` can be replaced by plugin-specific visual layers.

NICE TO HAVE:
- Provide plugin sandboxing (capabilities enumeration) to guard against future leakage.
- Add architecture snapshot script verifying dependency graph (madge) remains acyclic & respects layering.

## Remediation Plan (Phased)
### Phase 1 – Immediate Extraction & Interfaces
- Move `PhysicsEngine.ts` -> `src/plugins/rigid-body/PhysicsEngineAdapter.ts` (implements `IPhysicsEngine`).
- Introduce `IRuntimeLoop` (methods: `preTick(dt)`, `step(dt)`, `postTick(dt)`); physics plugin registers one.
- Change `RenderOrchestrator.update(delta)` signature (drop world param). Renderers fetch needed state from their registered runtime/service.
- Add forbidden token guard (mass|friction|restitution|cube|sphere|cylinder) in core via existing `pattern-guard.js` configuration.

### Phase 2 – UI Decoupling
- Introduce `IControlPanelProvider` interface: returns an array of control group descriptors { id, title, schema, actions }.
- Refactor `UIManager.setupPluginParameters` to consume descriptors instead of schema + hard-coded Spawn button.
- Remove `spawnFromCurrentState()` shape branching; replace with plugin-provided action handler closures.
- Gravity/timestep moved out: physics plugin contributes a settings panel group.

### Phase 3 – Rendering Responsibility Split
- Introduce `RenderingHost` (current minimal subset of `GraphicsManager`: scene, camera, lights, add/remove object, setTransform, ensureInfra).
- Extract geometry/material creation to plugin-level `IMeshFactory`.
- Deprecate `createPhysicsObject` & `addMesh(geometryType)` in core; plugin calls `host.addObject(id, object3D)`.

### Phase 4 – Service Composition & Registry Simplification
- Replace `PluginRegistry` direct world injection with `registerPlugin(plugin, deps: CoreServiceBag)`.
- `CoreServiceBag` contains { logger, eventBus, world(ECS), renderingHost, uiManager, runtimeScheduler } – NO physics world.
- Plugins register capabilities (creationService, sceneBuilder, runtimeLoop, meshFactory, parameterPanels).
- Composite entity creation service becomes `CompositeEntitySpawner` using `kind`.

### Phase 5 – Guardrails & Tests
- Add architecture test: ensure no `@dimforge` import under `src/core`.
- Add token-based unit tests asserting absence of shape tokens in core.
- Snapshot-based test for `CoreServiceBag` public surface.
- Update baseline coverage gates for moved files.

## Risk & Impact
| Risk | Mitigation |
|------|------------|
| Break existing plugins relying on old signatures | Provide transitional adapter interfaces with deprecation warnings | 
| Increased indirection complexity | Document extension contracts in `docs/architecture/plugin-loading.md` | 
| Temporary duplication while moving logic | Phased cleanup with TODO markers & follow-up tasks |

## Acceptance Criteria
1. A new simulation plugin (e.g., `cellular-automata`) can:
   - Provide panels (e.g., grid size, ruleset) with no core changes.
   - Spawn entities via its own creation service (`kind: "cell"`).
   - Drive a per-frame update loop (no physics world involved) while render orchestrator remains unchanged.
2. Running pattern guard passes with zero forbidden token violations.
3. Core dependency graph shows no imports of Rapier library.
4. All current simulations function post-refactor without modifying `src/core`.

## Tasks Breakdown (Executable)

**IMPORTANT DEVELOPMENT NOTES:**
- Use `npm run safe-commit -- -m "commit message"` for all commits
- Remove duplicate content found in implementation sections
- Work in small incremental steps with frequent commits
- Do NOT use git MCP server - use standard git commands

### Phase 1: Interface Foundation (Small Commits)
1. **Create new core interfaces** (commit: "Add core boundary interfaces")
   - Add `IRuntimeLoop`, `IControlPanelProvider`, `IMeshFactory`, `IRenderingHost` interfaces
   - Add `IGenericCreationParams` to replace `PhysicsCreationParamsBase`

### Phase 2: Physics Engine Extraction (Small Commits)
2. **Move PhysicsEngine out of core** (commit: "Move PhysicsEngine to rigid-body plugin")
   - Create `src/plugins/rigid-body/PhysicsEngineAdapter.ts`
   - Update `IPhysicsEngine` to be generic (no Rapier types)
   - Update import paths in existing code

3. **Update PluginRegistry interfaces** (commit: "Decouple PluginRegistry from physics world")
   - Change `registerPlugin(plugin, deps: CoreServiceBag)` signature
   - Remove direct World injection, use service locator pattern

### Phase 3: UI Decoupling (Small Commits)  
4. **Extract shape logic from UIManager** (commit: "Remove shape hardcoding from UIManager")
   - Replace shape branching with plugin-provided action handlers
   - Use `kind` instead of `shape` in creation parameters
   
5. **Add plugin parameter system** (commit: "Add plugin-provided parameter panels")
   - Implement `IControlPanelProvider` in rigid-body plugin
   - Update UI to consume panel descriptors instead of hardcoded controls

### Phase 4: Rendering Separation (Small Commits)
6. **Extract GraphicsManager geometry logic** (commit: "Move geometry creation to plugins")  
   - Create `IRenderingHost` implementation
   - Move shape-specific geometry creation to plugin `IMeshFactory`
   - Deprecate `createPhysicsObject` and `addMesh(geometryType)` methods

7. **Update RenderOrchestrator** (commit: "Decouple RenderOrchestrator from physics world")
   - Change signature to `update(dt)` (remove world parameter)
   - Update renderers to fetch state from registered services

### Phase 5: Cleanup & Documentation (Small Commits)
8. **Update documentation** (commit: "Update plugin architecture docs")
   - Update `docs/architecture/plugin-loading.md`
   - Add runtime separation examples

9. **Extract infrastructure constants** (commit: "Centralize scene infrastructure types")
   - Create `core/constants/sceneInfra.ts`
   - Update `SafeSceneResetService` to use constants

### Phase 6: Boundary Enforcement (Final Safety Net)
10. **Add pattern guard rules** (commit: "Add core boundary pattern guards")
    - Extend `scripts/pattern-guard.js` with forbidden tokens: `(cube|sphere|cylinder|mass|friction|restitution|Rapier|World\s+as\s+RapierWorld)` in `/src/core/`
    - Fix existing interface contract test expectations

11. **Add architecture tests** (commit: "Add boundary enforcement tests")
    - Test for forbidden imports and tokens in core
    - Add dependency graph validation
    - Fix TDD compliance script test counting bug

## Follow-Up / Future
- Consider dynamic capability negotiation (plugins request optional services). 
- Add hot-reload safe re-registration for development.
- Explore wasm worker off-thread physics step interface.

---
Generated by AI Assistant – pending human review.

## Safe Commit Protocol

**CRITICAL**: Always use the safe commit command for this project:
```bash
npm run safe-commit -- -m "your commit message"
```
This command runs:
- TDD compliance checks
- Build validation  
- Test execution
- Safety validations

Never use direct `git commit` - always go through the safe commit process.

## Implementation Constraints

### Current Violations Detected
Based on codebase analysis, these specific violations need immediate attention:

1. **src/core/PhysicsEngine.ts**: 
   - Imports `@dimforge/rapier3d-compat` directly
   - Contains physics-specific logic (gravity, timestep)
   - Should be moved to `src/plugins/rigid-body/`

2. **src/core/UIManager.ts lines 182, 211, 218**:
   - Hard-coded shape branching: `"cube"`, `"sphere"`, `"cylinder"`
   - Physics parameter handling: `mass`, `friction`, `restitution`
   - Should delegate to plugin-provided action handlers

3. **src/core/GraphicsManager.ts lines 238, 241**:
   - Geometry type coupling: `"cube" | "sphere"`  
   - Should use generic `IMeshFactory` interface

4. **src/core/PluginRegistry.ts line 1**:
   - Direct Rapier World import: `import { World } from "@dimforge/rapier3d-compat"`
   - Should use generic service container

### Migration Strategy
- **Remove duplicates**: Eliminate redundant interface definitions
- **Small incremental steps**: Each commit should be < 100 lines changed
- **Regular commits**: Commit after each interface addition or small refactor
- **No git MCP**: Use standard command line git operations only

## Detailed Implementation Roadmap

### Step-by-Step Execution Plan

Each step should be a separate commit using `npm run safe-commit -- -m "message"`:

#### Step 1: Foundation Interfaces (1 commit)
```bash
# Commit 1: Add core abstraction interfaces
touch src/interfaces/IRuntimeLoop.ts
touch src/interfaces/IControlPanelProvider.ts  
touch src/interfaces/IMeshFactory.ts
touch src/interfaces/IRenderingHost.ts
touch src/interfaces/IGenericCreationParams.ts
```

#### Step 2: Physics Engine Extraction (2-3 commits)
```bash
# Commit 2: Prepare plugin directory
mkdir -p src/plugins/rigid-body
touch src/plugins/rigid-body/PhysicsEngineAdapter.ts

# Commit 3: Update IPhysicsEngine to be generic
# Remove Rapier type exports from interface

# Commit 4: Move PhysicsEngine implementation  
# mv src/core/PhysicsEngine.ts src/plugins/rigid-body/PhysicsEngineAdapter.ts
# Update all import paths
```

#### Step 3: UI Decoupling (3-4 commits)  
```bash
# Commit 5: Add generic creation parameters
# Replace PhysicsCreationParamsBase with IGenericCreationParams using 'kind'

# Commit 6: Extract UIManager shape logic 
# Remove hard-coded "cube"|"sphere"|"cylinder" branching
# Add plugin parameter delegation

# Commit 7: Add plugin control panel system
# Implement IControlPanelProvider in rigid-body plugin

# Commit 8: Update UIManager to consume panel descriptors
# Remove physics-specific controls (gravity, timestep, mass, etc.)
```

#### Step 4: Rendering Separation (2-3 commits)
```bash
# Commit 9: Extract IRenderingHost from GraphicsManager
# Create minimal rendering interface

# Commit 10: Move geometry creation to plugin IMeshFactory  
# Remove geometryType parameter from core methods

# Commit 11: Update RenderOrchestrator signature
# Remove physics world dependency, use generic tick(dt)
```

#### Step 5: Service Container (1-2 commits)
```bash  
# Commit 12: Add CoreServiceBag
# Replace direct World injection in PluginRegistry

# Commit 13: Update plugin registration
# Change signature to registerPlugin(plugin, serviceBag)
```

#### Step 6: Cleanup & Documentation (2 commits)
```bash
# Commit 14: Update documentation and extract constants
# Update docs/architecture/plugin-loading.md
# Create core/constants/sceneInfra.ts

# Commit 15: Add deprecation warnings
# @deprecated tags and console warnings for old APIs
```

#### Step 7: Boundary Enforcement (2 commits - FINAL)
```bash
# Commit 16: Add pattern guard rules and fix tests
# Extend scripts/pattern-guard.js with core boundary tokens
# Fix test/architecture/InterfaceContracts.test.ts expectations
# Fix TDD compliance script test counting

# Commit 17: Add comprehensive boundary tests
# Add test/architecture/CoreBoundaryEnforcement.test.ts
# Test for forbidden Rapier imports in core
# Validate no domain tokens in core files
```

### Success Validation

After each phase, run:
```bash
npm run safety-check    # Full validation
npm run pattern-guard   # Check boundary violations  
npm test               # Ensure no regressions
```

---

Generated by AI Assistant – reviewed and enhanced for implementation.
