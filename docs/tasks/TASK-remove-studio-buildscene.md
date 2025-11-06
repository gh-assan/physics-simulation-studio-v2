# Task: Remove Studio.buildScene() Method - Deep Analysis

**Branch:** `task/remove-studio-buildscene`  
**Status:** Planning/Analysis  
**Priority:** Medium  
**Created:** 2025-11-05  
**Related:** Task 18 (Scene Builder Refactor), Task 37 (Test Suite Refactoring)

---

## Executive Summary

The `Studio.buildScene()` method is a convenience wrapper around plugin-provided scene builders. It was introduced in Task 18 as part of the scene building API abstraction but is **not part of the public IStudio interface**. This analysis examines whether the method should be removed, converted to a test helper, or retained.

**Key Finding:** `buildScene()` is extensively used (20+ test files) but serves primarily as a thin delegation layer. It provides event publishing consistency but could be replaced with a test helper utility.

---

## Current Implementation

### Location
`src/studio/Studio.ts` (lines 342-368)

### Code
```typescript
public async buildScene(scene: SceneType | string, params: SceneBuildParams): Promise<SceneBuildResult> {
  // Guard: ensure plugin registry initialized
  if (!this._pluginRegistry) {
    return {
      success: false,
      entityCount: 0,
      error: "PluginRegistry not initialized",
    };
  }
  const builder = this._pluginRegistry.getActiveSceneBuilder?.();
  if (!builder || !builder.canBuildScene(scene)) {
    return {
      success: false,
      entityCount: 0,
      message: "Unsupported scene type",
    };
  }
  try {
    const result = await builder.buildScene(scene, params);
    if (result.success) {
      this.eventBus.publish(EVT_RUNTIME_SCENE_BUILT, { total: result.entityCount });
    }
    return result;
  } catch (e) {
    this.logger.error?.("Studio: buildScene failed", e);
    return { success: false, entityCount: 0, error: (e as Error).message };
  }
}
```

### What It Does
1. **Validates** plugin registry is initialized
2. **Retrieves** active scene builder from plugin registry
3. **Delegates** to builder's `buildScene()` method
4. **Publishes** `EVT_RUNTIME_SCENE_BUILT` event on success
5. **Handles** errors with graceful fallback

---

## Architecture Analysis

### Interface Status
- ❌ **NOT in IStudio interface** (`src/interfaces/IStudio.ts`)
- IStudio only exposes: `eventBus`, `rendering`, `physics?`, `ui`, `logger`, `world`
- This makes `buildScene()` an **implementation detail**, not public API

### Plugin Architecture
Plugins have **direct access** to scene builders:
```typescript
// From rigid-body plugin (src/plugins/rigid-body/index.ts:219)
const builder = this._registry.getActiveSceneBuilder?.();
const result = await builder.buildScene("tower", { ... });
```

**Observation:** Plugins bypass Studio's wrapper and call builders directly, indicating Studio.buildScene() is not essential to plugin architecture.

### Event Publishing
The method ensures `EVT_RUNTIME_SCENE_BUILT` is published consistently. However:
- Event is only used for UI updates and metrics
- Could be published by scene builders directly
- Or by a test helper utility

---

## Usage Analysis

### Test Files Using `buildScene()` (20+ files)

#### Integration Tests (7 files)
1. `test/integration/RigidBodyRuntime.integration.test.ts` - Physics runtime testing
2. `test/integration/PauseResumeBehavior.test.ts` - Simulation control
3. `test/integration/SimulationStart.e2e.test.ts` - End-to-end startup
4. `test/helpers/integrationHelpers.ts` - **Helper wrapper** (`createTowerTestScene`)
5. `src/plugins/rigid-body/__tests__/integration/GroundCollisionAlignment.integration.test.ts`
6. `src/plugins/rigid-body/__tests__/integration/TransformSync.integration.test.ts`
7. `src/plugins/rigid-body/__tests__/integration/RapierGravityRuntime.integration.test.ts`

#### Studio Tests (5 files)
1. `test/studio/Studio.buildScene.event.test.ts` - **Dedicated test** for event emission
2. `test/studio/RuntimeEvents.runtime-only.test.ts` - Runtime event verification
3. `test/studio/FallbackPluginRegistration.test.ts` - Plugin fallback behavior
4. `test/studio/DemoScene.test.ts` - Demo scene creation
5. `test/studio/CollisionHighlight.test.ts` - Collision visualization

#### Plugin Tests (8+ files)
1. `src/plugins/rigid-body/__tests__/RigidBodySceneBuilder.test.ts` - **Direct builder test** (doesn't use Studio wrapper)
2. `src/plugins/rigid-body/__tests__/improvements/GroundPlanePersistence.test.ts`
3. `src/plugins/rigid-body/__tests__/integration/GroundRecreationAfterClear.integration.test.ts`
4. `src/plugins/solar-system/__tests__/SolarSystemSceneBuilder.test.ts` - **Direct builder test**

### Usage Patterns

**Pattern 1: Direct Studio Call (Most Common)**
```typescript
const result = await studio.buildScene(SceneType.TOWER, { rows: 2, blocksPerRow: 3 });
```

**Pattern 2: Type Cast for Internal Method**
```typescript
await (studio as any).buildScene("tower", { rows: 1, blocksPerRow: 1 });
```
*Note: Type cast indicates test is accessing non-public API*

**Pattern 3: Helper Wrapper**
```typescript
// test/helpers/integrationHelpers.ts
export async function createTowerTestScene(studio: Studio, config: TowerConfig) {
  await studio.buildScene("tower", config);
  // ... entity retrieval logic
}
```

**Pattern 4: Direct Builder Call (Plugin Tests)**
```typescript
const builder = registry.getActiveSceneBuilder();
const result = await builder.buildScene(SceneType.TOWER, {});
```

---

## Pros and Cons of Removal

### ✅ **Arguments FOR Removal**

1. **Not Public API** - Not in IStudio interface, so not breaking contract
2. **Redundant Layer** - Thin wrapper that mostly delegates
3. **Plugins Don't Use It** - Plugins call builders directly, showing it's not essential
4. **Type Cast Usage** - Many tests use `(studio as any).buildScene()`, indicating awareness it's internal
5. **Test Isolation** - Tests should ideally test scene builders directly, not through Studio
6. **Clarity** - Removing ambiguity about whether method is public or internal

### ❌ **Arguments AGAINST Removal**

1. **Test Convenience** - Provides simple API for 20+ test files
2. **Event Consistency** - Ensures `EVT_RUNTIME_SCENE_BUILT` is published uniformly
3. **Error Handling** - Centralizes error handling and logging
4. **Abstraction** - Hides plugin registry details from test code
5. **Working Code** - "If it ain't broke, don't fix it" - no functional issues
6. **Migration Effort** - Would require updating 20+ test files

---

## Impact Assessment

### If Removed, Would Need To:

1. **Create Test Helper** (Recommended):
   ```typescript
   // test/helpers/sceneBuilderHelpers.ts
   export async function buildTestScene(
     studio: Studio,
     scene: SceneType | string,
     params: SceneBuildParams
   ): Promise<SceneBuildResult> {
     const builder = studio.pluginRegistry.getActiveSceneBuilder();
     if (!builder || !builder.canBuildScene(scene)) {
       return { success: false, entityCount: 0, message: "Unsupported scene" };
     }
     const result = await builder.buildScene(scene, params);
     if (result.success) {
       studio.eventBus.publish(EVT_RUNTIME_SCENE_BUILT, { total: result.entityCount });
     }
     return result;
   }
   ```

2. **Update All Test Files** - Replace `studio.buildScene()` with `buildTestScene(studio, ...)`

3. **Update Integration Helpers** - `createTowerTestScene()` already wraps the call, minimal change

4. **Remove Dedicated Test** - `Studio.buildScene.event.test.ts` would be obsolete

5. **Documentation** - Update any references in task docs

### Estimated Effort
- **Create helper:** 30 minutes
- **Update tests:** 2-3 hours (20+ files, mostly find/replace)
- **Verify tests pass:** 15 minutes
- **Documentation:** 30 minutes
- **Total:** ~3-4 hours

---

## Alternative: Add to IStudio Interface

Instead of removing, could **formalize** as public API:

```typescript
// src/interfaces/IStudio.ts
export interface IStudio {
  readonly eventBus: IApplicationEventBus<IStudioEventMap>;
  readonly rendering: RenderingContext;
  readonly physics?: IPhysicsEngine;
  readonly ui: IUIManager;
  readonly logger: ILogger;
  readonly world: ECSWorld;
  
  // Add scene building to public API
  buildScene(scene: SceneType | string, params: SceneBuildParams): Promise<SceneBuildResult>;
}
```

**Pros:**
- Legitimizes current usage
- No test migration needed
- Provides official Studio API for scene building

**Cons:**
- Expands public API surface
- Creates coupling between Studio and scene builders
- Plugins already have direct builder access, so adds redundancy

---

## Event Publishing Alternative

If removed from Studio, event publishing could happen in:

1. **Scene Builders Directly** (Not Recommended)
   - Violates separation of concerns
   - Builders shouldn't know about Studio event bus

2. **Test Helper** (Recommended)
   - Centralizes test-specific logic
   - Maintains event consistency for tests

3. **PluginRegistry** (Alternative)
   - Could wrap builder calls to ensure events
   - Makes registry more than just registration

---

## Historical Context

### Task 18: Scene Builder Refactor
- Original motivation: Abstract scene building from hardcoded `buildTower()`
- Introduced `ISceneBuilder` interface for plugin-provided builders
- `Studio.buildScene()` was transition API to migrate from legacy `buildTower()`

### Task 37: Test Suite Refactoring
From `docs/tasks/37-test-suite-refactoring.md`:
> "⏭️ **Migrate direct `buildScene("tower")` calls** - Deferred (low priority, direct calls acceptable for test clarity)"

Decision was made to **keep direct calls** for test clarity, suggesting method is valuable for testing.

### Evolution
```
Phase 1 (Pre-Task 18): studio.buildTower()     [Legacy - Removed]
Phase 2 (Task 18):      studio.buildScene()     [Current State]
Phase 3 (Proposed):     buildTestScene(studio) [Test Helper] OR keep as-is
```

---

## Recommendation

### **Option A: Keep Method, Add to IStudio (Recommended)**

**Rationale:**
1. Extensively used by tests (20+ files)
2. Provides valuable abstraction and error handling
3. Event publishing ensures consistency
4. No migration cost
5. Formalizing as public API makes usage legitimate

**Actions:**
- ✅ Add `buildScene()` to IStudio interface
- ✅ Add JSDoc documentation explaining purpose
- ✅ Remove `(studio as any)` type casts in tests
- ✅ Update architecture docs to note Studio provides scene building API

**Effort:** ~1 hour

---

### **Option B: Remove and Create Test Helper**

**Rationale:**
1. Not essential to Studio's core responsibilities
2. Plugins don't use it (call builders directly)
3. Reduces Studio's public surface area
4. Tests should test scene builders, not Studio wrapper

**Actions:**
- ✅ Create `test/helpers/sceneBuilderHelpers.ts` with `buildTestScene()`
- ✅ Update 20+ test files to use helper
- ✅ Remove `Studio.buildScene()` method
- ✅ Remove `Studio.buildScene.event.test.ts`
- ✅ Update `createTowerTestScene()` in integrationHelpers.ts
- ✅ Update documentation

**Effort:** ~3-4 hours

---

### **Option C: Keep As-Is (Status Quo)**

**Rationale:**
1. Working fine, no issues
2. Tests are passing
3. Not worth the migration effort
4. Can revisit if problems arise

**Actions:**
- ⏭️ Defer decision
- ✅ Document as internal API (not in IStudio)

**Effort:** None

---

## Decision Criteria

Choose **Option A** if:
- Studio should provide high-level scene building API
- Tests should use Studio as primary interface
- Want to minimize migration effort

Choose **Option B** if:
- Studio should be minimal, focused on orchestration
- Tests should access scene builders directly
- Want cleaner separation between core and plugins

Choose **Option C** if:
- Risk/effort of change outweighs benefits
- Current solution is "good enough"

---

## Implementation Plan (If Proceeding with Removal)

### Phase 1: Preparation (RED)
1. Create `test/helpers/sceneBuilderHelpers.ts`
2. Add `buildTestScene()` helper function
3. Add tests for helper
4. Ensure helper publishes `EVT_RUNTIME_SCENE_BUILT`

### Phase 2: Migration (GREEN)
5. Update `test/helpers/integrationHelpers.ts` to use new helper
6. Migrate integration tests (7 files)
7. Migrate studio tests (5 files)
8. Migrate plugin tests (8+ files)
9. Run full test suite after each batch
10. Verify all 1300+ tests still pass

### Phase 3: Cleanup (REFACTOR)
11. Remove `Studio.buildScene()` method
12. Remove `Studio.buildScene.event.test.ts`
13. Update type coverage baseline
14. Update documentation
15. Final test run

### Phase 4: Verification
16. Run `npm run safety-check`
17. Check coverage hasn't dropped
18. Verify no new duplication
19. Manual smoke test

---

## Testing Strategy

### Before Removal
- ✅ 1300+ tests passing
- ✅ Coverage: 83.27% statements, 68.39% branches
- ✅ `Studio.ts`: 91.11% statements, 79.41% branches

### After Removal (Expected)
- ✅ Same test count (1300+)
- ✅ Coverage maintained or improved (helper adds focused tests)
- ✅ Studio coverage slightly lower (fewer lines)
- ✅ Test helper coverage ~95%+

---

## Risk Assessment

### Low Risk
- All usage is in tests, not production code
- Changes isolated to test infrastructure
- Can roll back easily if issues arise

### Moderate Risk
- 20+ files to update (potential for typos/mistakes)
- Event publishing logic must be preserved exactly
- Existing tests may have implicit dependencies

### Mitigation
- Migrate in small batches (integration → studio → plugins)
- Run full test suite after each batch
- Keep helper API identical to Studio method signature
- Add explicit test for event publishing in helper

---

## Future Considerations

### If Scene Building Becomes More Complex
- Multi-scene composition
- Scene transitions
- Scene state persistence

Then **Option A** (add to IStudio) makes more sense - Studio would orchestrate scene lifecycle.

### If Plugin Architecture Evolves
- Multiple active builders
- Builder middleware/interceptors
- Scene building hooks

Then **Option B** (remove) makes more sense - tests should target builders directly.

---

## Conclusion

**Status Quo Assessment:** The current implementation is **not broken** but is **architecturally ambiguous** - it's widely used but not formally public.

**Recommended Path:** **Option A - Formalize as Public API** by adding to IStudio interface. This legitimizes current usage, requires minimal effort, and provides a clean API for scene building in both tests and production code.

**Alternative Path:** **Option B - Extract to Test Helper** if the goal is to reduce Studio's responsibilities and make scene builders the primary interface. This is more architecturally pure but requires significant migration effort.

**Quick Win:** If removal is desired, start with Phase 1 (create helper) first. This allows gradual migration of tests to the new API before removing the Studio method, reducing risk.

---

## Appendix: Full File List

### Test Files Using `buildScene()`
```
Integration Tests:
- test/integration/RigidBodyRuntime.integration.test.ts
- test/integration/PauseResumeBehavior.test.ts
- test/integration/SimulationStart.e2e.test.ts
- test/integration/SingleStepDeterminism.test.ts
- test/integration/SimulationStartFalling.integration.test.ts
- test/helpers/integrationHelpers.ts (wrapper)

Studio Tests:
- test/studio/Studio.buildScene.event.test.ts
- test/studio/RuntimeEvents.runtime-only.test.ts
- test/studio/FallbackPluginRegistration.test.ts
- test/studio/DemoScene.test.ts
- test/studio/CollisionHighlight.test.ts
- test/studio/SelectionHighlight.test.ts

Rigid-Body Plugin Tests:
- src/plugins/rigid-body/__tests__/integration/GroundCollisionAlignment.integration.test.ts
- src/plugins/rigid-body/__tests__/integration/TransformSync.integration.test.ts
- src/plugins/rigid-body/__tests__/integration/RapierGravityRuntime.integration.test.ts
- src/plugins/rigid-body/__tests__/integration/GroundRecreationAfterClear.integration.test.ts
- src/plugins/rigid-body/__tests__/improvements/GroundPlanePersistence.test.ts
- src/plugins/rigid-body/__tests__/RigidBodySceneBuilder.test.ts
- src/plugins/rigid-body/index.ts (plugin implementation - uses builder directly)

Solar System Plugin Tests:
- src/plugins/solar-system/__tests__/SolarSystemSceneBuilder.test.ts
```

**Total: 20+ files would need updates if method is removed.**

---

**Document Version:** 1.0  
**Last Updated:** 2025-11-05  
**Author:** AI Assistant (GitHub Copilot)  
**Review Status:** Pending
