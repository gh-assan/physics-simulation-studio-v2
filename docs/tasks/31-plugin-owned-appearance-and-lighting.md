# Task 31 – Plugin-owned Appearance and Lighting

Status: In P## Current State (as of Oc## Pain Points (**Phase 31.A Progress**)
- Dual ownership: both core and plugin writing to materials. (**31.B will address**)
- ~~No explicit "ownership" flags/policy interpreted by core.~~ ✅ **RESOLVED**: Appearance policy API added.
- Implicit lights always injected by core can fight with plugin-managed lighting. (**31.C will address**)
- ~~API gap: light management is not formally in `IGraphicsManager`.~~ ✅ **RESOLVED**: Full light management API implemented.
- ~~Headless: plugins need to guard many cases due to non-uniform core behavior.~~ ✅ **RESOLVED**: All APIs headless-safe.025)
- Core ✅ **Enhanced with Phase 31.A APIs**
  - `GraphicsManager.addMesh()` creates geometry + `MeshLambertMaterial` and sets a color derived from id. Stores `userData.__assignedColor`.
  - `createPhysicsObject()` uses a random color.
  - `setupLighting()` and `ensureInfrastructure()` inject ambient/hemi/directional lights and grid by default.
  - Selection highlight replaces the material and caches the original material in `originalMaterialCache`.
  - ✅ **NEW**: Formal light API in `IGraphicsManager` (`addLight`, `updateLight`, `removeLight`) with full implementation.
  - ✅ **NEW**: Appearance policy API (`setAppearancePolicy`, `getAppearancePolicy`) - defaults to `core-default`.
  - ✅ **NEW**: Infrastructure mode API (`setInfrastructureMode`, `getInfrastructureMode`) - defaults to `studio-default`.
  - ✅ **NEW**: Mesh observer API (`registerMeshObserver`) for plugin lifecycle hooks.
  - ✅ **NEW**: Centralized light configuration interfaces (`DirectionalLightConfig`, `AmbientLightConfig`, `PointLightConfig`).
- Solar System plugin ✅ **Refactored for Phase 31.A**
  - `MaterialManager` enhances materials post-creation; array-safe; headless-safe; records `userData.enhanced` and `materialConfig`.
  - `SolarSystemRenderer` re-applies enhancement if drift detected.
  - ✅ **UPDATED**: `LightingManager` now uses centralized light config interfaces and formal APIs.hase 31.A ✅ Complete, Phase 31.B In Progress
Owner: GitHub Copilot
Target branch: impl-task-31 (implementing)

## Objective
Shift responsibility for visual appearance (materials/colors) and runtime lighting from core to plugins when desired. Provide clear, opt-in mechanisms and stable APIs so a plugin can own the look-and-feel for its entities without core overrides, race conditions, or implicit behavior.

## Why (Problem Statement)
Today, core makes visual decisions intended for generic scenes:
- `GraphicsManager.addMesh()` assigns a material and a palette-derived color.
- `GraphicsManager.setupLighting()` and `ensureInfrastructure()` add ambient/hemi/directional lights and a grid by default.
- Physics utilities create materials with random colors.

Plugins (e.g., Solar System) then try to apply their own materials and lighting:
- `MaterialManager` updates existing materials on meshes after creation.
- `LightingManager` wants to add/update lights following simulation dynamics.

This layering causes conflicts:
- Initial colors depend on creation order/time and can briefly show before plugin enhancement.
- Selection highlight swaps material and may not always restore the plugin’s desired material immediately.
- Lighting: plugin uses `addLight/updateLight/removeLight` against a graphics manager that doesn’t formally declare these APIs; core also injects its own lights and grid.
- Tests must mock various implicit behaviors; headless-safety needs defensive coding across layers.

Bottom line: there’s no single source of truth or ownership policy for 
- Appearance (materials/colors), and 
- Lighting (ambient/hemi/directional),
so the final visuals can drift, flicker, or be non-deterministic.

## Goals
- Let a plugin explicitly own appearance and lighting for its entities (opt-in), with core stepping back.
- Provide formal, typed APIs for plugin-driven lighting (add/update/remove) in the core interface.
- Allow disabling or minimizing core infrastructure (lights/grid) per scene/session to avoid conflicts.
- Keep headless tests safe and deterministic.
- Preserve backward compatibility by defaulting to current core behavior unless opted out.

## Non-goals
- Overhaul the entire rendering stack or migrate to a new renderer.
- Force all plugins to own visuals; core defaults remain available.
- Introduce texture loading/extraneous resource management in core (plugins keep control).

## Progress Update

### Phase 31.A ✅ COMPLETED (Oct 6, 2025)
**Commit**: 3e75b1f - feat: implement Phase 31.A - Plugin-owned Appearance and Lighting APIs

**What was delivered**:
- Complete light management API in `IGraphicsManager` (addLight, updateLight, removeLight)
- Appearance policy control (core-default/neutral) with 100% backward compatibility
- Infrastructure mode control (studio-default/minimal/none) for core lights/grid
- Mesh observer system for plugin lifecycle hooks
- Centralized light configuration interfaces (`DirectionalLightConfig`, `AmbientLightConfig`, `PointLightConfig`)
- Full implementation in `GraphicsManager` with headless safety and proper error handling
- Refactored `LightingManager` to use centralized interfaces (eliminated code duplication)
- 16 new comprehensive tests covering all APIs, light types, and edge cases
- All quality gates passed: build ✓, tests ✓, architecture ✓, duplication ✓

### Phase 31.B ✅ COMPLETED (Oct 6, 2025)
**Commit**: 32259a0 - feat: implement Phase 31.B - Neutral Appearance Policy Behavior

**What was delivered**:
- Neutral appearance behavior in `addMesh()` and `createPhysicsObject()` - uses neutral gray (0x808080) when `appearancePolicy='neutral'`
- UserData tracking system with `__coreNeutral` and `__appearancePolicy` markers to distinguish core vs plugin materials
- Smart highlight restore logic that preserves plugin-applied materials while restoring core materials correctly
- Dynamic policy change support that updates existing meshes when appearance policy is switched
- Comprehensive test suite with 7 test cases covering all neutral appearance scenarios
- Maintained deterministic behavior and full backward compatibility (core-default policy unchanged)
- Test-driven development approach with failing tests first, then minimal implementation

### Phase 31.C ✅ COMPLETED (Oct 6, 2025)
**Commit**: 68885ae - feat: implement Phase 31.C - Infrastructure Mode Behavior

**What was delivered**:
- Infrastructure mode switching logic in `ensureInfrastructure()` method
- Complete support for all three modes:
  - `studio-default`: All lights + grid (original behavior, backward compatible)
  - `minimal`: Grid helper only (plugins handle lighting)  
  - `none`: No infrastructure (plugins must add everything)
- Modified constructor to defer infrastructure setup for proper mode control
- Reset `infrastructureEnsured` flag when mode changes to enable re-evaluation
- Comprehensive test suite with 12 test cases covering all infrastructure modes and edge cases
- Maintained idempotency and accurate object counting per mode
- Test-driven development approach with failing tests driving implementation

### Phase 31.D ✅ COMPLETED (Oct 6, 2025)
**Commits**: 
- 6738110 - feat(task-31): Phase 31.D - Plugin adoption with integration tests
- 32ec268 - fix(solar-system): resolve registerMeshObserver runtime error

**What was delivered**:
- Solar System plugin configured with neutral appearance (`setAppearancePolicy('neutral')`) and no-infrastructure mode (`setInfrastructureMode('none')`)
- Mesh observer registered for immediate material enhancement bypassing render-loop delays
- LightingManager updated to use formal `IGraphicsManager` interface, removed all conditional API checks
- Fixed service bag resolution to prioritize `studio.graphics` over `renderingHost` for full API access
- Defensive programming with safe API availability checks and graceful fallbacks
- Comprehensive integration test suite with 14 test cases validating plugin-owned appearance and lighting
- Real-world validation: Solar system planets now render correctly with plugin-controlled materials and lighting
- All 631 tests passing (651 total with skipped/todo) - no regressions from plugin adoption

**Key Technical Achievements**:
- ✅ Plugins can completely control visual appearance - no palette colors appear
- ✅ Plugins can manage all scene lighting - full lighting infrastructure control  
- ✅ Immediate material enhancement - no visible pre-enhancement colors
- ✅ Production runtime stability - resolved `registerMeshObserver` availability issues
- ✅ Backward compatibility maintained - existing functionality preserved

---

## Current State (as of Oct 6, 2025)
- Core
  - `GraphicsManager.addMesh()` creates geometry + `MeshLambertMaterial` and sets a color derived from id. Stores `userData.__assignedColor`.
  - `createPhysicsObject()` uses a random color.
  - `setupLighting()` and `ensureInfrastructure()` inject ambient/hemi/directional lights and grid by default.
  - Selection highlight replaces the material and caches the original material in `originalMaterialCache`.
  - No formal light API in `IGraphicsManager`, but plugins use `(graphicsManager as any).addLight/updateLight/removeLight`.
- Solar System plugin
  - `MaterialManager` enhances materials post-creation; array-safe; headless-safe; records `userData.enhanced` and `materialConfig`.
  - `SolarSystemRenderer` re-applies enhancement if drift detected.
  - `LightingManager` synthesizes config and calls `addLight/updateLight` (which aren’t in the interface) and uses a dynamic renderer to reposition lights.

## Pain Points
- Dual ownership: both core and plugin writing to materials.
- No explicit “ownership” flags/policy interpreted by core.
- Implicit lights always injected by core can fight with plugin-managed lighting.
- API gap: light management is not formally in `IGraphicsManager`.
- Headless: plugins need to guard many cases due to non-uniform core behavior.

## Proposal (High-level)
Introduce an explicit ownership/policy model and formalize missing APIs.

1) Appearance Policy (opt-in)
- Add a configurable appearance policy to `GraphicsManager`:
  - `core-default` (current behavior): core assigns a visible material/color.
  - `neutral` (plugin-owned): core creates a basic, neutral material (e.g., mid-gray, zero emissive) with a `userData.__coreNeutral = true` marker and does not attempt to “style” meshes afterward.
- Expose runtime setter:
  - `setAppearancePolicy(policy: 'core-default' | 'neutral'): void` (default: `core-default`)
- Behavior under `neutral`:
  - `addMesh()` still creates a valid material (no nulls for headless safety), but uses a neutral color and does not write plugin-facing color metadata.
  - Core highlight should preserve/restore materials safely; when in plugin-owned mode, highlight restores to whatever the plugin set last (no core recoloring).

2) Formalize Light Management in `IGraphicsManager`
- Add methods to the interface and implement them in core:
  - `addLight(id: string, cfg: Directional|Ambient|Point config): void`
  - `updateLight(id: string, cfg: Directional|Ambient|Point config): void`
  - `removeLight(id: string): void`
  - Minimal internal storage map and translation from configs to THREE lights.
- Keep these headless-safe (don’t throw if THREE is mocked; no-op with recorded intent if needed).

3) Infrastructure Modes
- Allow plugins to opt out of core infrastructure injection:
  - `setInfrastructureMode(mode: 'studio-default' | 'minimal' | 'none'): void` (default: `studio-default`)
  - `studio-default`: ambient + hemi + directional + grid (current behavior)
  - `minimal`: optional grid only (or just ambient)
  - `none`: no auto lights or grid; plugins must add what they need
- Ensure `ensureInfrastructure()` respects the configured mode and stays idempotent.

4) Mesh Observers (optional but valuable)
- Provide a light-touch observer registration:
  - `registerMeshObserver({ onAdded?(id, mesh), onRemoved?(id) }): () => void`
- Purpose: allow plugins to hook mesh creation exactly once per entity without races, and apply appearance immediately.
- Backward-compatible and optional: plugins can continue calling `enhanceMesh()` during their update loops.

5) Selection Highlight Compatibility
- Highlight already caches and restores prior materials. In plugin-owned mode, no extra work is needed—but codify that core won’t recolor on restore.
- Add `userData.__appearanceOwner?: string` and `userData.__appearancePolicy?: 'core-default' | 'neutral'` for introspection and debugging.

## Proposed API (Type shape)
- GraphicsManager
  - `setAppearancePolicy(policy: 'core-default' | 'neutral'): void`
  - `getAppearancePolicy(): 'core-default' | 'neutral'`
  - `setInfrastructureMode(mode: 'studio-default' | 'minimal' | 'none'): void`
  - `getInfrastructureMode(): 'studio-default' | 'minimal' | 'none'`
  - `addLight(id: string, cfg: Directional|Ambient|Point): void`
  - `updateLight(id: string, cfg: Directional|Ambient|Point): void`
  - `removeLight(id: string): void`
  - `registerMeshObserver(observer: { onAdded?(id: string, mesh: THREE.Mesh): void; onRemoved?(id: string): void }): () => void`

- Light config interfaces (reused by plugins):
  - Directional: `{ type: 'directional'; color: number; intensity: number; position: vec3; target: vec3; castShadow?: boolean; shadow?: { mapSize: {w,h}, camera: {left,right,top,bottom,near,far} } }`
  - Ambient: `{ type: 'ambient'; color: number; intensity: number }`
  - Point: `{ type: 'point'; color: number; intensity: number; position: vec3; distance?: number; decay?: number }`

## Behavior Matrix (ownership)
- `appearancePolicy = core-default`
  - Core sets initial material/color.
  - Plugins may still enhance; brief pre-enhancement color may be visible.
  - Highlight restore uses the core’s original unless plugin overwrote afterward.

- `appearancePolicy = neutral`
  - Core sets a neutral material only and never recolors after add.
  - Plugins are expected to style meshes on `onAdded` or first update.
  - Highlight restore returns to the last plugin-applied material.

- `infrastructureMode`
  - `studio-default`: current lights/grid
  - `minimal`: grid-only or grid+ambient (configurable choice; recommend grid-only)
  - `none`: nothing added; plugin must add lights via `addLight`.

## Migration Plan (Phased)
- 31.A: Interface and scaffolding ✅ COMPLETED (Oct 6, 2025)
  - ✅ Add light APIs to `IGraphicsManager` and full implementations in `GraphicsManager` with headless safety.
  - ✅ Add `setInfrastructureMode()` with default `studio-default` (no behavioral change).
  - ✅ Add `setAppearancePolicy()` with default `core-default` (no behavioral change).
  - ✅ Add `registerMeshObserver()` hook with full observer pattern implementation.
  - ✅ Add comprehensive unit tests for new APIs (16 new tests, all light types, error handling).
  - ✅ Centralized light configuration interfaces in `LightConfig.ts`.
  - ✅ Refactored existing `LightingManager` to eliminate code duplication.
  - ✅ All safety checks passing (599 tests, architecture compliance, zero linting errors).

- 31.B: Implement neutral appearance path ✅ COMPLETED (Oct 6, 2025)
  - ✅ In `addMesh()`, if policy is `neutral`, use a neutral gray material and mark `userData.__coreNeutral = true` and `userData.__appearancePolicy = 'neutral'`.
  - ✅ Ensure highlight restore preserves plugin-applied materials.
  - ✅ Tests: verify no palette color is applied and plugin can set materials deterministically.
  - **Commit**: 32259a0 - feat: implement Phase 31.B - Neutral Appearance Policy Behavior

- 31.C: Infrastructure modes ✅ COMPLETED (Oct 6, 2025)
  - ✅ Respect mode in `ensureInfrastructure()`; no lights/grid when `none`.
  - ✅ Tests: verify idempotency and correct object counts per mode.
  - **Commit**: 68885ae - feat: implement Phase 31.C - Infrastructure Mode Behavior

- 31.D: Plugin adoption (Solar System)
  - Set `appearancePolicy = 'neutral'` and `infrastructureMode = 'none'` at scene setup.
  - Register a mesh observer to immediately call `MaterialManager.enhanceMesh()` on mesh creation.
  - Use `LightingManager` with formal light APIs instead of `(any)` casts.
  - Integration tests verifying no visible pre-enhancement color and stable lighting follow behavior.

- 31.E: Studio compatibility and docs
  - Default Studio flow unchanged (`studio-default` + `core-default`).
  - Add a Developer Docs page describing policies and when to use each.

## Acceptance Criteria
- API additions exist and are typed in `IGraphicsManager`; core implements them with headless safety.
- With `appearancePolicy = neutral`, solar-system colors are fully controlled by the plugin with no flicker or order dependence.
- With `infrastructureMode = none`, no core lights or grid are added; plugin-added lights render and update correctly via the new APIs.
- Selection highlight does not permanently override plugin-owned materials; materials are restored as expected.
- Tests: unit + integration cover happy paths and headless behavior.

## Risks and Mitigations
- Risk: Breaking existing plugins relying on implicit lights.
  - Mitigation: default modes keep current behavior; require explicit opt-in to change.
- Risk: Complexity creep.
  - Mitigation: phase work; start with APIs and neutral policy; adopt in one plugin first.
- Risk: Headless differences.
  - Mitigation: maintain try/catch guards, no-ops with recorded flags; assert userData markers in tests.

## Test Plan (minimal set)
- New unit tests for `IGraphicsManager` light APIs: add/update/remove behaviors; idempotency on duplicate adds.
- Mesh observer tests: called exactly once per add; removed on dispose; order guarantees (add before first update).
- Appearance policy tests: `core-default` vs `neutral` path material/flag differences.
- Infrastructure mode tests: object counts for `studio-default`, `minimal`, `none`.
- Solar System integration tests (fast): ensure no palette color appears when neutral; lighting updated only via plugin APIs.

## Open Questions
- Should `minimal` include ambient or be grid-only? (Recommend grid-only to reduce lighting conflicts.)
- Do we need a core helper `applyMaterialConfig(mesh, config)` to abstract THREE shape mutations for plugins that want zero THREE exposure? (Optional utility.)
- Should selection highlight be disabled entirely in plugin-owned appearance mode for certain plugins? (Probably not; keep behavior but ensure restoration is correct.)

## Rollback Strategy
- APIs are additive; default behavior unchanged. If adoption causes issues, set `appearancePolicy = 'core-default'` and `infrastructureMode = 'studio-default'` to return to current visuals.
