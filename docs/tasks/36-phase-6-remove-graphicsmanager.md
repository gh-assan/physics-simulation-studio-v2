# Phase 6: Remove GraphicsManager - Complete Architecture Modernization

**Status**: � IN PROGRESS  
**Branch**: `phase-6`  
**Priority**: HIGH  
**Estimated Effort (Revised)**: 2-3 hours refactor (≈0.5h planning/governance completed)  
**Risk Level**: LOW  
**Progress Approx**: 20% (analysis, governance artifacts, dependency audit done)

---

## 🔄 Progress Update (2025-11-03 - Latest)

| Area | Status | Notes |
|------|--------|-------|
| Governance artifacts (scorecard, exit checklist, watchlist) | ✅ Done | Committed prior safe commit |
| Deep analysis extension (R7–R10) | ✅ Done | Added instrumentation & risk recommendations |
| Dependency enumeration (Studio, orchestrators, PluginRegistry) | ✅ Done | All remaining touch points mapped |
| Deterministic color hashing baseline | ✅ Verified | Guard test passes; will re-point after wrapper removal |
| Task document refinement | ✅ Done | Clarifying actionable micro-plan |
| Failing test for new `Studio.rendering` API | ✅ Done | Test created and passing! |
| Interface migration (`IStudio`) | ✅ Done | Now uses `rendering: RenderingContext` |
| Source refactors (Studio / orchestrators / PluginRegistry) | ✅ Done | All core files migrated |
| Test migrations (≈15 updates, 5 deletions) | 🔄 In Progress | Most tests passing, some cleanup needed |
| Obsolete file deletions | ❌ Pending | RenderingHost.ts and IRenderingHost.ts still exist |
| Documentation updates | ❌ Pending | Final phase |
| AI self-review & safety commit | ❌ Pending | Wrap-up |

**Current Test Status**: ✅ 1116 passed, 19 skipped, 3 todo - All tests passing!

### ✅ Completed Migrations:
- ✅ `IStudio.ts` - Uses `rendering: RenderingContext`
- ✅ `Studio.ts` - Direct RenderingContext instantiation
- ✅ `RenderOrchestrator.ts` - Accepts RenderingContext
- ✅ `VisibilityOrchestrator.ts` - Accepts RenderingContext
- ✅ `PluginRegistry.ts` - Gets RenderingContext from studio.rendering
- ✅ `Studio.rendering-api-migration.test.ts` - Migration test passing
- ✅ GraphicsManager.ts - DELETED
- ✅ createGraphicsManager.ts - DELETED
- ✅ IGraphicsManager.ts - DELETED
- ✅ All GraphicsManager test files - DELETED

### 🧹 Cleanup Needed:
1. Delete `src/core/RenderingHost.ts` (obsolete wrapper)
2. Delete `src/interfaces/IRenderingHost.ts` (obsolete interface)
3. Delete `test/core/RenderingHost.test.ts` (obsolete test)
4. Update comments in source files referencing GraphicsManager
5. Update solar-system plugin LightingManager (still has graphicsManager params)

Immediate next steps:
1. Delete obsolete RenderingHost files
2. Clean up stale comments in source files
3. Update solar-system LightingManager to use RenderingContext directly
4. Update documentation

## 🎯 Objective

Remove the `GraphicsManager` class entirely, completing the architectural modernization to a pure service-based rendering system with `RenderingContext` as the single source of truth.

### Why Remove GraphicsManager?

After Phase 5 cleanup, `GraphicsManager` has become a **redundant compatibility wrapper** that adds no value:

1. **Pure Pass-Through**: All methods just delegate to `RenderingContext` services
2. **Architectural Confusion**: Two APIs (GraphicsManager vs RenderingContext) when only one is needed
3. **Maintenance Burden**: 765+ lines of forwarding code with no business logic
4. **Single Production Use**: Only `Studio.ts` uses it; tests already prefer RenderingContext
5. **Missed Opportunities**: Direct RenderingContext access is cleaner, faster, and more type-safe

---

## 📊 Current State Analysis

### Production Usage
```typescript
// Studio.ts (ONLY production usage)
constructor() {
  this.graphics = createGraphicsManagerWithServices(this.logger);
  // GraphicsManager wraps RenderingContext created by above factory
}
```

### What GraphicsManager Does Now
```typescript
class GraphicsManager {
  constructor({ renderingContext }) {
    this.scene = renderingContext.scene;        // Just stores reference
    this.camera = renderingContext.camera;      // Just stores reference
    this.renderer = renderingContext.renderer;  // Just stores reference
  }
  
  getScene() { return this.scene; }             // Getter wrapper
  getCamera() { return this.camera; }           // Getter wrapper
  createPhysicsObject(...) {                    // Delegates to registry
    return this._renderingContext.registry.create(...);
  }
  addLight(...) {                               // Delegates to infrastructure
    this._renderingContext.infrastructure.addLight(...);
  }
  // ... more forwarding methods
}
```

**This is pure indirection with zero added value!**

---

## 🗺️ Migration Path

### Before (Current)
```typescript
// Studio.ts
export class Studio {
  public readonly graphics: IGraphicsManager;
  
  constructor() {
    this.graphics = createGraphicsManagerWithServices(this.logger);
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
  }
  
  someMethod() {
    const scene = this.graphics.getScene();
    const camera = this.graphics.getCamera();
  }
}
```

### After (Phase 6)
```typescript
// Studio.ts
export class Studio {
  public readonly rendering: RenderingContext;
  
  constructor() {
    this.rendering = createRenderingContext({ logger: this.logger });
    this.renderOrchestrator = new RenderOrchestrator(this.rendering);
  }
  
  someMethod() {
    const scene = this.rendering.scene;
    const camera = this.rendering.camera;
  }
}
```

**Cleaner, clearer, more direct!**

---

## 📋 Implementation Checklist (Updated)

### Phase 6.1: Update Core Infrastructure

#### Task 6.1.1: Add Failing Test (NEW)
Create `test/studio/Studio.rendering-api-migration.test.ts`:
```typescript
import { Studio } from "@studio/Studio";

describe("Studio Rendering API Migration", () => {
  it("exposes rendering context directly and removes legacy graphics wrapper", () => {
    const studio = new Studio();
    expect(studio.rendering).toBeDefined();
    expect((studio as any).graphics).toBeUndefined();
  });
});
```
Expected: FAIL initially (drives interface & constructor changes).

#### Task 6.1.2: Update IStudio Interface
**File**: `src/interfaces/IStudio.ts`

**Before**:
```typescript
export interface IStudio {
  readonly graphics: IGraphicsManager;
  readonly eventBus: ApplicationEventBus;
  readonly world: World;
  // ...
}
```

**After**:
```typescript
export interface IStudio {
  readonly rendering: RenderingContext;
  readonly eventBus: ApplicationEventBus;
  readonly world: World;
  // ...
}
```

**Changes**:
- Rename `graphics` → `rendering`
- Change type from `IGraphicsManager` → `RenderingContext`
- Remove import of `IGraphicsManager`
- Add import of `RenderingContext`

---

#### Task 6.1.3: Update Studio.ts Constructor
**File**: `src/studio/Studio.ts`

**Changes**:
1. Replace `IGraphicsManager` with `RenderingContext`
2. Remove `createGraphicsManagerWithServices` import
3. Add `createRenderingContext` import
4. Update property declaration: `graphics` → `rendering`
5. Update constructor parameter (optional for DI)
6. Update all internal usage

**Before**:
```typescript
import { createGraphicsManagerWithServices } from "@core/createGraphicsManager";
import { IGraphicsManager } from "@interfaces/IGraphicsManager";

export class Studio implements IStudio {
  public readonly graphics: IGraphicsManager;
  
  constructor(
    physicsEngine?: IPhysicsEngine,
    sceneResetService: ISceneResetService = createDefaultSceneResetService(),
    graphicsManager?: IGraphicsManager,
    options: StudioOptions = {}
  ) {
    this.graphics = graphicsManager ?? createGraphicsManagerWithServices(this.logger);
    this.renderOrchestrator = new RenderOrchestrator(this.graphics);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.graphics, this.ui);
  }
  
  // ... methods using this.graphics.getScene(), etc.
}
```

**After**:
```typescript
import { createRenderingContext } from "@rendering/createRenderingContext";
import type { RenderingContext } from "@rendering/RenderingContext";

export class Studio implements IStudio {
  public readonly rendering: RenderingContext;
  
  constructor(
    physicsEngine?: IPhysicsEngine,
    sceneResetService: ISceneResetService = createDefaultSceneResetService(),
    renderingContext?: RenderingContext,
    options: StudioOptions = {}
  ) {
    this.rendering = renderingContext ?? createRenderingContext({ logger: this.logger });
    this.renderOrchestrator = new RenderOrchestrator(this.rendering);
    this.visibilityOrchestrator = new VisibilityOrchestrator(this.rendering, this.ui);
  }
  
  // ... methods using this.rendering.scene, this.rendering.camera, etc.
}
```

**Find & Replace Patterns**:
- `this.graphics.getScene()` → `this.rendering.scene`
- `this.graphics.getCamera()` → `this.rendering.camera`
- `this.graphics.getRenderer()` → `this.rendering.renderer`
- `this.graphics.getRenderingContext()` → `this.rendering`
- `this.graphics.createPhysicsObject(...)` → `this.rendering.registry.create(...)`

---

#### Task 6.1.4: Update RenderOrchestrator
**File**: `src/core/RenderOrchestrator.ts`

**Changes**:
1. Accept `RenderingContext` instead of `IGraphicsManager`
2. Update internal property type
3. Update all method implementations

**Before**:
```typescript
import type { IGraphicsManager } from "@interfaces/IGraphicsManager";

export class RenderOrchestrator {
  private graphics: IGraphicsManager;
  
  constructor(graphics: IGraphicsManager) {
    this.graphics = graphics;
  }
  
  render(): void {
    const scene = this.graphics.getScene();
    const camera = this.graphics.getCamera();
    const renderer = this.graphics.getRenderer();
    renderer.render(scene, camera);
  }
}
```

**After**:
```typescript
import type { RenderingContext } from "@rendering/RenderingContext";

export class RenderOrchestrator {
  private rendering: RenderingContext;
  
  constructor(rendering: RenderingContext) {
    this.rendering = rendering;
  }
  
  render(): void {
    this.rendering.renderer.render(this.rendering.scene, this.rendering.camera);
  }
}
```

---

#### Task 6.1.5: Update VisibilityOrchestrator
**File**: `src/core/VisibilityOrchestrator.ts`

**Changes**: Similar to RenderOrchestrator
- Accept `RenderingContext` instead of `IGraphicsManager`
- Update all `graphics.getScene()` → `rendering.scene`
- Update internal references

---

#### Task 6.1.6: Update InteractionSystem (if needed)
**File**: `src/core/InteractionSystem.ts`

Check if this class uses `IGraphicsManager` and update accordingly.

---

### Phase 6.2: Update Plugin System

#### Task 6.2.1: Update PluginRegistry
**File**: `src/core/PluginRegistry.ts`

**Current State**:
```typescript
// Phase 5: Get RenderingContext from GraphicsManager - REQUIRED
const renderingContext = graphicsManager.getRenderingContext();
if (!renderingContext) {
  throw new Error("RenderingContext is required but not available from GraphicsManager");
}
```

**After**:
```typescript
// Phase 6: RenderingContext passed directly - no wrapper needed
if (!renderingContext) {
  throw new Error("RenderingContext is required for plugin activation");
}
```

**Changes**:
- Update constructor to accept `RenderingContext` directly (no GraphicsManager)
- Remove `graphicsManager.getRenderingContext()` indirection
- Update service bag construction

---

#### Task 6.2.2: Verify Plugin Compatibility
**Files**: 
- `src/plugins/rigid-body/index.ts`
- `src/plugins/solar-system/index.ts`

**Check**: Plugins already use `CoreServiceBag.renderingContext` directly (Phase 4.2), so no changes needed!

```typescript
// Plugins already do this (no change needed):
activate(bag: CoreServiceBag) {
  const { renderingContext } = bag;
  // Direct use of RenderingContext - already correct!
}
```

---

### Phase 6.3: Update Test Files

#### Test Migration Strategy

**Pattern 1: Factory Function Replacement**
```typescript
// Before
import { createGraphicsManagerWithServices } from "@core/createGraphicsManager";
const gm = createGraphicsManagerWithServices(mockLogger);
const renderingContext = gm.getRenderingContext()!;

// After
import { createRenderingContext } from "@rendering/createRenderingContext";
const renderingContext = createRenderingContext({ logger: mockLogger, headless: true });
```

**Pattern 2: Direct Property Access**
```typescript
// Before
const scene = graphics.getScene();
const camera = graphics.getCamera();

// After
const scene = rendering.scene;
const camera = rendering.camera;
```

**Pattern 3: Service Access**
```typescript
// Before
graphics.createPhysicsObject(id, position, rotation, 'sphere');

// After
const handle = rendering.registry.create(id, 'sphere', { position, rotation });
rendering.scene.add(handle.object);
```

#### Test Files to Update

**Core Tests**:
- ✅ `test/core/GraphicsManager.test.ts` → DELETE or convert to RenderingContext test
- ✅ `test/core/GraphicsManager.rendering-context.test.ts` → DELETE (testing wrapper)
- ✅ `test/core/GraphicsManager.color-determinism.test.ts` → Migrate to ObjectRegistry test
- ✅ `test/core/GraphicsManager.method-delegation.test.ts` → DELETE (testing delegation)
- ✅ `test/core/createGraphicsManager.test.ts` → DELETE
- ✅ `test/core/RenderOrchestrator.test.ts` → Update to use RenderingContext
- ✅ `test/core/RenderingHost.test.ts` → DELETE (RenderingHost removed)
- ✅ `test/architecture/CoreBoundaryInterfaces.test.ts` → Update mocks

**Studio Tests**:
- ✅ `test/studio/Studio.test.ts` → Update to use `rendering` property
- ✅ `test/studio/DemoScene.test.ts` → Update assertions

**Plugin Tests**:
- ✅ `src/plugins/rigid-body/__tests__/RigidBodyRenderer.test.ts` → Already uses RenderingContext!
- ✅ `src/plugins/rigid-body/__tests__/RigidBodyRenderer.sync.test.ts` → Remove GraphicsManager wrapper
- ✅ `src/plugins/solar-system/__tests__/SolarSystemRenderer.test.ts` → Already uses RenderingContext!
- ✅ `src/plugins/solar-system/__tests__/rendering/LightingManager.test.ts` → Update mocks

**Integration Tests**:
- ✅ `test/integration/RigidBodyLightingFix.test.ts` → Update to use RenderingContext

**Estimated Test Files**: ~15 files to update, ~5 files to delete

---

### Phase 6.4: Delete Obsolete Files

#### Files to Delete (~1000+ lines total)

1. **`src/core/GraphicsManager.ts`** (765 lines)
   - Main wrapper class - no longer needed

2. **`src/core/createGraphicsManager.ts`** (26 lines)
   - Factory functions - replaced by `createRenderingContext`

3. **`src/interfaces/IGraphicsManager.ts`** (~50 lines)
   - Interface - replaced by `RenderingContext` type

4. **`src/core/RenderingHost.ts`** (~150 lines)
   - Wrapper class - no longer needed in service-based architecture

5. **`src/interfaces/IRenderingHost.ts`** (~60 lines)
   - Interface - no longer needed

6. **Test files** (~200 lines):
   - `test/core/GraphicsManager.test.ts`
   - `test/core/GraphicsManager.rendering-context.test.ts`
   - `test/core/GraphicsManager.method-delegation.test.ts`
   - `test/core/createGraphicsManager.test.ts`
   - `test/core/RenderingHost.test.ts`

**Total Deletion**: ~1,250 lines of redundant wrapper code

---

### Phase 6.5: Update Documentation

#### Task 6.5.1: Update README.md
**File**: `README.md`

Update architecture diagram to show RenderingContext as primary API.

---

#### Task 6.5.2: Update PROJECT_V2_BLUEPRINT.md
**File**: `docs/PROJECT_V2_BLUEPRINT.md`

Remove all references to GraphicsManager deprecation (it's gone now!).

---

#### Task 6.5.3: Create Migration Guide
**File**: `docs/migration/phase-6-graphicsmanager-removal.md`

Document the removal for any external consumers (though unlikely given internal API).

---

#### Task 6.5.4: Update Architecture Docs
**File**: `docs/architecture/three-exposure-migration.md`

Update to reflect completed migration (GraphicsManager removed).

---

## 🧪 Testing Strategy

### Test Plan Phases

#### Phase 1: Incremental Testing During Migration
```bash
# After each component update
npm run build
npm test -- --testPathPattern="Updated.test.ts"
```

#### Phase 2: Full Test Suite
```bash
npm test
# Expect: All 1194+ tests passing
```

#### Phase 3: Integration Testing
- Run dev server: `npm run dev`
- Load rigid-body simulation
- Load solar-system simulation
- Verify rendering, interaction, performance

#### Phase 4: Safety Validation
```bash
npm run safety-check
# Full validation: build + tests + lint + coverage
```

---

## 📊 Success Criteria

### ✅ Build & Tests
- [ ] TypeScript compilation: CLEAN (no errors)
- [ ] All test suites passing: 1194+ tests
- [ ] No new lint errors
- [ ] Coverage thresholds maintained

### ✅ Runtime Verification
- [ ] Dev server starts successfully
- [ ] Rigid-body plugin loads and renders
- [ ] Solar-system plugin loads and renders
- [ ] Camera controls functional
- [ ] Object selection working
- [ ] Performance metrics unchanged

### ✅ Code Quality
- [ ] ~1,250 lines deleted
- [ ] Zero references to `GraphicsManager` in src/
- [ ] Zero references to `IGraphicsManager` in src/
- [ ] Zero references to `RenderingHost` in src/
- [ ] All TODOs/FIXMEs addressed

### ✅ Documentation
- [ ] README.md updated
- [ ] Architecture docs updated
- [ ] Migration guide created
- [ ] AI self-review completed

---

## 🎯 Implementation Order (Live Tracking)

### Completed Tasks ✅

```
[✅] 1. Create phase-6 branch
[✅] 2. Add RED failing test for new Studio API
[✅] 3. Update IStudio interface (add rendering, remove graphics)
[✅] 4. Refactor Studio.ts to use RenderingContext directly
[✅] 5. Run targeted studio tests & fix compile errors
[✅] 6. Refactor RenderOrchestrator (accept RenderingContext)
[✅] 7. Refactor VisibilityOrchestrator (accept RenderingContext)
[✅] 8. Refactor InteractionSystem if referencing graphics (N/A - was already compatible)
[✅] 9. Refactor PluginRegistry (remove wrapper indirection)
[✅] 10. Run targeted orchestrator + plugin tests - ALL PASSING
[✅] 11. Migrate remaining tests (replace graphics usage)
[✅] 12. Delete obsolete GraphicsManager files (GraphicsManager.ts, createGraphicsManager.ts, IGraphicsManager.ts, all test files)
```

### Remaining Tasks 🔄

```
[ ] 13. Delete obsolete RenderingHost files (RenderingHost.ts, IRenderingHost.ts, test file)
[ ] 14. Clean up stale comments referencing GraphicsManager
[ ] 15. Update solar-system LightingManager to remove graphicsManager params
[ ] 16. Full test suite validation (currently passing: 1116 tests)
[ ] 17. Documentation updates & migration guide
[ ] 18. AI self-review artifact
[ ] 19. Safety validation (npm run safety-check)
[ ] 20. Safe commit with comprehensive message
```

### Current Focus: Cleanup Phase
The core migration is **COMPLETE** and all tests are passing! Now focusing on:
1. Removing obsolete RenderingHost wrapper files
2. Cleaning up stale documentation/comments
3. Final polish and documentation

---

## 🔍 Risk Assessment

### Risk Level: **LOW** ✅

#### Why Low Risk?

1. **Single Production Use**: Only Studio.ts uses GraphicsManager
2. **Well-Defined API**: RenderingContext is stable and tested
3. **Incremental Migration**: Can test after each component update
4. **Plugin Isolation**: Plugins already use RenderingContext directly
5. **Test Coverage**: 1194+ tests will catch any regressions
6. **Reversible**: Git branch allows easy rollback if needed

#### Potential Issues & Mitigations

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| Breaking change in Studio.ts | Low | Comprehensive testing before commit |
| Test migration errors | Medium | Update tests incrementally, one file at a time |
| Performance regression | Very Low | RenderingContext removes indirection (faster!) |
| Plugin compatibility | Very Low | Plugins already use RenderingContext |
| Documentation gaps | Low | AI self-review ensures completeness |

---

## 📈 Expected Benefits

### Immediate Benefits
1. **-1,250 lines** of redundant wrapper code removed
2. **Faster rendering**: One less indirection layer
3. **Clearer API**: Single source of truth (RenderingContext)
4. **Better types**: Direct TypeScript support for all services
5. **Easier debugging**: No wrapper layer to step through

### Long-Term Benefits
1. **Reduced maintenance**: Fewer files to update for new features
2. **Better onboarding**: New developers see clean service architecture
3. **Enhanced flexibility**: Direct service access enables advanced patterns
4. **Future-proof**: Pure service composition is modern best practice
5. **Plugin ecosystem**: Clearer API for external plugin authors

---

## 📝 Commit Strategy

### Commit Message Template

```
Phase 6: Remove GraphicsManager wrapper - Complete service migration

Remove GraphicsManager, IGraphicsManager, and RenderingHost classes
entirely, completing the architectural modernization to pure service-based
rendering with RenderingContext as the single API.

GraphicsManager has become a redundant compatibility wrapper that adds
no value - all methods just delegate to RenderingContext services. Direct
RenderingContext usage is cleaner, faster, and more maintainable.

Changes:
- Update Studio.ts to use RenderingContext directly
- Update IStudio interface (graphics → rendering)
- Update RenderOrchestrator to accept RenderingContext
- Update VisibilityOrchestrator to accept RenderingContext
- Update PluginRegistry (remove GraphicsManager indirection)
- Migrate 15 test files to use RenderingContext
- Delete GraphicsManager.ts (765 lines)
- Delete createGraphicsManager.ts (26 lines)
- Delete IGraphicsManager.ts (~50 lines)
- Delete RenderingHost.ts (150 lines)
- Delete IRenderingHost.ts (60 lines)
- Delete 5 obsolete test files (~200 lines)

Total: ~1,250 lines of wrapper code removed

Benefits:
- Cleaner architecture (single API, no indirection)
- Better performance (removed wrapper layer)
- Improved developer experience (obvious service access)
- Reduced maintenance burden

Validation:
✅ Build: Clean TypeScript compilation
✅ Tests: 1194+ passing (all updated to RenderingContext)
✅ Runtime: All plugins functional
✅ Safety: Full safety-check passed
✅ Documentation: Updated with migration guide

Related:
- Phase 4: Service layer introduction (RenderingContext)
- Phase 5: Dual-mode elimination & deprecated method removal
- Phase 6: Complete GraphicsManager removal (this commit)
```

---

## 🚀 Getting Started

### Step 1: Verify Current State
```bash
# Ensure we're on phase-6 branch
git branch --show-current
# Should show: phase-6

# Verify clean working directory
git status

# Run current test suite (baseline)
npm test 2>&1 | grep -E "(Test Suites|Tests:)"
# Expected: Test Suites: 4 skipped, 221 passed
#          Tests: 17 skipped, 3 todo, 1194 passed
```

### Step 2: Read the Analysis
Review the current GraphicsManager implementation:
```bash
# See wrapper methods
cat src/core/GraphicsManager.ts | grep "public.*{" | head -20

# See factory function
cat src/core/createGraphicsManager.ts
```

### Step 3: Begin Migration
Start with IStudio interface, then Studio.ts constructor.

---

## 📚 Reference Materials

### Key Files to Review

1. **Current Implementation**:
   - `src/core/GraphicsManager.ts` - See what we're removing
   - `src/core/createGraphicsManager.ts` - Factory pattern
   - `src/studio/Studio.ts` - Main consumer

2. **Target Architecture**:
   - `src/rendering/RenderingContext.ts` - New single API
   - `src/rendering/createRenderingContext.ts` - Clean factory
   - `docs/architecture/three-exposure-migration.md` - Architecture goals

3. **Plugin Examples**:
   - `src/plugins/rigid-body/index.ts` - Already uses RenderingContext!
   - `src/plugins/solar-system/index.ts` - Already uses RenderingContext!

---

## 🎓 Lessons from Previous Phases

### What Worked Well (Phase 5)
- ✅ Incremental migration (tests first, then source)
- ✅ Safety checks after each major change
- ✅ Comprehensive AI self-review documentation
- ✅ Clear commit messages with validation evidence

### Apply to Phase 6
- Write failing tests for new Studio API first
- Update one component at a time
- Run tests frequently during migration
- Document decisions as we go
- Create detailed self-review at the end

---

## 📞 Support & Questions

### Common Questions

**Q: What if external code depends on GraphicsManager?**  
A: Very unlikely - this is an internal API. Plugins use CoreServiceBag which already provides RenderingContext directly.

**Q: Can we keep GraphicsManager for backward compatibility?**  
A: No - it's pure technical debt now. The migration path is trivial (find-replace), and we're pre-1.0 so breaking changes are acceptable.

**Q: What about test code that uses GraphicsManager?**  
A: Migrate to RenderingContext. Most tests already create RenderingContext anyway via `createGraphicsManagerWithServices`.

**Q: Will this break the build?**  
A: Temporarily yes, but we'll fix incrementally. TypeScript errors will guide the migration.

---

## ✅ Pre-Flight Checklist

Before starting Phase 6, verify:

- [x] Phase 5 complete and committed
- [x] All tests passing (1194+)
- [x] Branch `phase-6` created
- [x] Clean working directory
- [ ] Task document reviewed and understood
- [ ] Ready to start with IStudio interface update

---

## 🎯 Final Goal

**Complete architectural modernization**: From monolithic GraphicsManager to pure service-based architecture with RenderingContext as the single, clean API.

**Result**: Cleaner codebase, better performance, improved developer experience, and a solid foundation for future enhancements.

**Estimated Timeline**: 2-3 hours of focused work

---

**Ready to begin? Start with Task 6.1.1: Update IStudio Interface** 🚀
