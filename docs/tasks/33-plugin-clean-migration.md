# Task 33 – Plugin Clean Migration to RenderingContext

**Status**: 📋 Ready to Start  
**Owner**: GitHub Copilot  
**Target Branch**: `flexible-design-4`  
**Document Date**: 2025-10-31  
**Breaking Change**: ✅ YES - Clean migration, no backward compatibility  
**Risk Level**: 🟢 LOW (Foundation already proven in Phase 3)

---

## 🎯 Executive Summary

Clean migration of all plugins to use **RenderingContext services directly**. Unlike Phase 3's dual-mode approach, this phase **removes all legacy paths** and establishes a single, clean architecture. GraphicsManager will be fully deprecated and marked for removal in v3.0.0.

**Prerequisites**: 
- ✅ Task 32 Phases 1-3 Complete (RenderingContext + Services + Dual-Mode GraphicsManager)
- ✅ 1,184 tests passing (verified 2025-10-31)

**Key Principle**: **Single Approach** - One clean way to render, no fallbacks, no dual-mode complexity.

---

## 📊 Current State (Phase 3 Complete)

### What We Have
- ✅ **RenderingContext** with 8 services (materials, geometry, registry, instancing, infrastructure, effects, selection, controls)
- ✅ **GraphicsManager** with dual-mode support (can delegate to services)
- ✅ **Studio** integrated with service mode
- ✅ **1,184 passing tests**

### What Needs Migration
- 🔴 **RigidBodyRenderer** - Still uses GraphicsManager directly
- 🔴 **VelocityVectorRenderer** - Still uses GraphicsManager directly  
- 🔴 **Solar System Plugin** - Still uses old material/lighting managers
- 🔴 **Plugins** - Receive GraphicsManager via legacy path

---

## 🎯 Objectives

### Primary Goals
1. **Migrate RigidBodyRenderer** to RenderingContext services (registry, materials, geometry)
2. **Migrate VelocityVectorRenderer** to RenderingContext services (registry + direct Three.js)
3. **Migrate Solar System Plugin** to RenderingContext services (materials, infrastructure)
4. **Update CoreServiceBag** to provide RenderingContext instead of renderingHost
5. **Update PluginRegistry** to pass RenderingContext to all plugins
6. **Remove all GraphicsManager dependencies from plugins**

### Non-Goals (Deferred to Task 34)
- ❌ Remove GraphicsManager entirely (mark deprecated instead)
- ❌ Remove RenderingHost (mark deprecated instead)
- ❌ Break Studio tests (maintain Studio integration)
- ❌ Rewrite GraphicsManager tests (focus on plugin tests only)

---

## 🗺️ Implementation Plan

### **Phase 4.1: Add ObjectRegistry to RenderingContext** 🏗️
**Goal**: Expose ObjectRegistry as primary object management service

**Current Gap**: `RenderingContext` has all services EXCEPT ObjectRegistry

#### Tasks
- [ ] Add `public readonly registry: ObjectRegistry;` to RenderingContext
- [ ] Initialize `this.registry = new ObjectRegistry();` in constructor
- [ ] Register with DisposalCoordinator: `this.disposal.register("registry", this.registry, "rendering")`
- [ ] Export ObjectRegistry types from `@rendering` module
- [ ] Write test: Registry available via RenderingContext
- [ ] Write test: Registry disposed when context disposed

**Files Modified**:
```
src/rendering/RenderingContext.ts (add property + init)
src/rendering/index.ts (export ObjectRegistry + types)
test/rendering/RenderingContext.test.ts (add registry tests)
```

**TDD Checklist**:
```bash
npm run pre-change                    # Safety check
# Write failing test first
npm test -- RenderingContext.test.ts  # See it fail
# Add registry property + init
npm test -- RenderingContext.test.ts  # See it pass
npm run safety-check                  # All gates pass
```

**Success Criteria**:
- ✅ `ctx.registry` is type-safe ObjectRegistry instance
- ✅ Registry disposed with context
- ✅ All 1,184 tests still pass

**Estimated Time**: 30 minutes

---

### **Phase 4.2: Update CoreServiceBag with RenderingContext** 🔗
**Goal**: Provide RenderingContext directly to plugins (replace renderingHost)

#### Current State
```typescript
// src/interfaces/ICoreServiceBag.ts
export interface ICoreServiceBag {
  renderingHost?: IRenderingHost;  // ❌ Old approach
  // ... other services
}
```

#### Target State
```typescript
export interface ICoreServiceBag {
  renderingContext?: RenderingContext;  // ✅ New approach
  renderingHost?: IRenderingHost;       // ⚠️ Deprecated (mark for removal)
  // ... other services
}
```

#### Tasks
- [ ] Add `renderingContext?: RenderingContext` to `ICoreServiceBag`
- [ ] Mark `renderingHost` as `@deprecated` with JSDoc
- [ ] Update PluginRegistry.getServiceBag() to populate renderingContext
- [ ] Update Studio to pass RenderingContext to PluginRegistry
- [ ] Write test: Plugins receive renderingContext in service bag
- [ ] Write test: Both renderingContext and renderingHost coexist (transition period)

**Files Modified**:
```
src/interfaces/ICoreServiceBag.ts (add property + deprecation)
src/core/PluginRegistry.ts (populate renderingContext)
src/studio/Studio.ts (pass context to registry)
test/core/PluginRegistry.test.ts (verify service bag)
test/studio/Studio.test.ts (integration test)
```

**TDD Checklist**:
```bash
npm run pre-change
# Write failing test: plugins receive renderingContext
npm test -- PluginRegistry.test.ts
# Update CoreServiceBag + PluginRegistry
npm test -- PluginRegistry.test.ts
npm run safety-check
```

**Success Criteria**:
- ✅ CoreServiceBag typed with `renderingContext?: RenderingContext`
- ✅ PluginRegistry populates renderingContext from Studio
- ✅ All plugins receive renderingContext
- ✅ All 1,184 tests still pass

**Estimated Time**: 45 minutes

---

### **Phase 4.3: Migrate RigidBodyRenderer** 🎯
**Goal**: Convert from GraphicsManager to RenderingContext services

#### Current Implementation
```typescript
// src/plugins/rigid-body/RigidBodyRenderer.ts (139 lines)
constructor(
  private graphicsManager: GraphicsManager,  // ❌ Direct dependency
  private world: ECSWorld
) {}

update(scene: THREE.Scene, deltaTime: number): void {
  this.graphicsManager.addMesh(...);     // ❌ O(n) internal scan
  this.graphicsManager.updateMesh(...);  // ❌ O(n) lookup
}
```

#### Target Implementation
```typescript
constructor(
  private renderingContext: RenderingContext,  // ✅ Service hub
  private world: ECSWorld
) {}

update(scene: THREE.Scene, deltaTime: number): void {
  const { registry, materials, geometry } = this.renderingContext;
  
  // O(1) lookups, explicit lifecycle
  if (!registry.has(id)) {
    const geom = geometry.acquire('cube');
    const mat = materials.assign(id);
    const mesh = new THREE.Mesh(geom, mat);
    registry.create(id, mesh, { tags: ['rigid-body'] });
    scene.add(mesh);
  }
  
  const handle = registry.get(id);
  handle.update({ position, quaternion });  // ✅ O(1) update
}
```

#### Tasks
- [ ] Update constructor signature: replace `GraphicsManager` with `RenderingContext`
- [ ] Replace `addMesh()` calls with registry.create() + scene.add()
- [ ] Replace `updateMesh()` calls with registry.get() + handle.update()
- [ ] Replace `removeMesh()` calls with registry.remove()
- [ ] Use `geometry.acquire()` for geometry pooling
- [ ] Use `materials.assign()` for material policy
- [ ] Update all RigidBodyRenderer tests (34 tests)
- [ ] Remove GraphicsManager mock from tests

**Files Modified**:
```
src/plugins/rigid-body/RigidBodyRenderer.ts (rewrite, ~139 lines)
src/plugins/rigid-body/index.ts (update constructor call)
test/plugins/rigid-body/RigidBodyRenderer.test.ts (update all 34 tests)
test/plugins/rigid-body/__tests__/*.test.ts (update integration tests)
```

**TDD Checklist**:
```bash
npm run pre-change
# Write failing test: renderer uses RenderingContext
npm test -- RigidBodyRenderer.test.ts  # See failures
# Rewrite renderer implementation
npm test -- RigidBodyRenderer.test.ts  # See passes
npm test -- rigid-body                  # All 34 tests pass
npm run safety-check
```

**Success Criteria**:
- ✅ Zero GraphicsManager references in RigidBodyRenderer
- ✅ Uses registry for O(1) lookups
- ✅ Uses geometry pooling
- ✅ Uses material policy
- ✅ All 34 rigid-body tests pass
- ✅ All 1,184 tests still pass

**Estimated Time**: 2 hours

---

### **Phase 4.4: Migrate VelocityVectorRenderer** 🏹
**Goal**: Convert from GraphicsManager to RenderingContext + direct Three.js

#### Current Implementation
```typescript
// src/plugins/rigid-body/VelocityVectorRenderer.ts (76 lines)
constructor(
  private graphicsManager: GraphicsManager,  // ❌ Dependency
  private world: ECSWorld
) {}

update(): void {
  // Uses GraphicsManager for arrow rendering
}
```

#### Target Implementation
```typescript
constructor(
  private renderingContext: RenderingContext,  // ✅ For registry only
  private world: ECSWorld
) {}

update(): void {
  const { registry } = this.renderingContext;
  
  // Direct Three.js for arrows (no material policy needed)
  if (!registry.has(arrowId)) {
    const arrow = new THREE.ArrowHelper(...);
    registry.create(arrowId, arrow, { tags: ['velocity-arrow'] });
    scene.add(arrow);
  }
  
  const handle = registry.get(arrowId);
  handle.object.setDirection(velocity);
}
```

#### Tasks
- [ ] Update constructor: replace GraphicsManager with RenderingContext
- [ ] Use registry for arrow lifecycle management
- [ ] Use direct Three.js ArrowHelper (no material policy)
- [ ] Update VelocityVectorRenderer tests
- [ ] Remove GraphicsManager mock from tests

**Files Modified**:
```
src/plugins/rigid-body/VelocityVectorRenderer.ts (rewrite, ~76 lines)
src/plugins/rigid-body/index.ts (update constructor call)
test/plugins/rigid-body/VelocityVectorRenderer.test.ts (update tests)
```

**TDD Checklist**:
```bash
npm run pre-change
# Write failing test: renderer uses RenderingContext
npm test -- VelocityVectorRenderer.test.ts
# Rewrite implementation
npm test -- VelocityVectorRenderer.test.ts
npm run safety-check
```

**Success Criteria**:
- ✅ Zero GraphicsManager references
- ✅ Uses registry for object management
- ✅ Direct Three.js for arrows
- ✅ All velocity vector tests pass
- ✅ All 1,184 tests still pass

**Estimated Time**: 1 hour

---

### **Phase 4.5: Migrate Solar System Plugin** 🌟
**Goal**: Convert MaterialManager & LightingManager to RenderingContext services

#### Current Architecture
```
src/plugins/solar-system/
  MaterialManager.ts (226 lines)      // ❌ Duplicates MaterialPolicyManager logic
  LightingManager.ts (~100 lines)     // ❌ Duplicates InfrastructureService logic
  SolarSystemRenderer.ts (~200 lines) // ❌ Uses above managers
```

#### Target Architecture
```typescript
// No separate managers - use RenderingContext directly
class SolarSystemRenderer {
  constructor(
    private renderingContext: RenderingContext,
    private world: ECSWorld
  ) {}
  
  update(): void {
    const { registry, materials, infrastructure } = this.renderingContext;
    
    // Bodies: use material policy
    if (!registry.has(bodyId)) {
      const geom = new THREE.SphereGeometry(radius, 32, 32);
      const mat = materials.assign(bodyId, { metalness: 0.5, roughness: 0.3 });
      const mesh = new THREE.Mesh(geom, mat);
      registry.create(bodyId, mesh, { tags: ['solar-body'] });
    }
    
    // Lighting: use infrastructure service
    infrastructure.setMode('studio-default');
    infrastructure.addLight('sun', { type: 'point', position: [0, 0, 0] });
  }
}
```

#### Tasks
- [ ] **Delete** `src/plugins/solar-system/MaterialManager.ts`
- [ ] **Delete** `src/plugins/solar-system/LightingManager.ts`
- [ ] Rewrite `SolarSystemRenderer.ts` to use RenderingContext
- [ ] Update solar system plugin index.ts
- [ ] Update all solar system tests (~20 tests)
- [ ] Remove old manager mocks from tests

**Files Deleted**:
```
src/plugins/solar-system/MaterialManager.ts (226 lines) ❌
src/plugins/solar-system/LightingManager.ts (~100 lines) ❌
```

**Files Modified**:
```
src/plugins/solar-system/SolarSystemRenderer.ts (rewrite)
src/plugins/solar-system/index.ts (update constructor)
test/plugins/solar-system/*.test.ts (update all tests)
```

**TDD Checklist**:
```bash
npm run pre-change
# Write failing test: renderer uses RenderingContext
npm test -- solar-system
# Rewrite SolarSystemRenderer
npm test -- solar-system
# Delete old managers (after tests pass)
npm run safety-check
```

**Success Criteria**:
- ✅ MaterialManager.ts deleted
- ✅ LightingManager.ts deleted
- ✅ SolarSystemRenderer uses RenderingContext
- ✅ All solar system tests pass (~20 tests)
- ✅ All 1,184 tests still pass

**Estimated Time**: 2.5 hours

---

### **Phase 4.6: Deprecate GraphicsManager** ⚠️
**Goal**: Mark GraphicsManager for removal, prevent new usage

#### Tasks
- [ ] Add `@deprecated` JSDoc to GraphicsManager class
- [ ] Add deprecation notice in GraphicsManager constructor (console.warn in dev mode)
- [ ] Update README.md: document RenderingContext as primary API
- [ ] Update plugin documentation: show RenderingContext examples
- [ ] Create migration guide: `docs/migration/graphicsmanager-to-renderingcontext.md`
- [ ] Update `docs/PROJECT_V2_BLUEPRINT.md` architecture section

**Files Modified**:
```
src/core/GraphicsManager.ts (add deprecation warnings)
README.md (update rendering section)
docs/PROJECT_V2_BLUEPRINT.md (update architecture)
docs/migration/graphicsmanager-to-renderingcontext.md (NEW)
```

**Deprecation Notice**:
```typescript
/**
 * @deprecated Use RenderingContext directly. GraphicsManager will be removed in v3.0.0.
 * Migration guide: docs/migration/graphicsmanager-to-renderingcontext.md
 */
export class GraphicsManager implements IGraphicsManager {
  constructor(options: GraphicsManagerOptions = {}) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        '⚠️ GraphicsManager is deprecated. Use RenderingContext directly.\n' +
        'See: docs/migration/graphicsmanager-to-renderingcontext.md'
      );
    }
    // ... rest of constructor
  }
}
```

**Migration Guide Template**:
```markdown
# Migration Guide: GraphicsManager → RenderingContext

## Overview
GraphicsManager is deprecated and will be removed in v3.0.0.
Use RenderingContext services directly for all rendering operations.

## Old Way (Deprecated)
```typescript
const gm = new GraphicsManager();
gm.addMesh(id, position, rotation, 'cube');
gm.updateMesh(id, newPosition, newRotation);
```

## New Way (Recommended)
```typescript
const ctx = new RenderingContext({ logger });
const { registry, materials, geometry } = ctx;

const geom = geometry.acquire('cube');
const mat = materials.assign(id);
const mesh = new THREE.Mesh(geom, mat);
registry.create(id, mesh);
scene.add(mesh);

// Update
const handle = registry.get(id);
handle.update({ position, quaternion });
```

## Benefits
- O(1) lookups (vs O(n) scene scanning)
- Geometry pooling (memory efficiency)
- Material policies (visual consistency)
- Explicit lifecycle management
```

**Success Criteria**:
- ✅ GraphicsManager marked @deprecated
- ✅ Console warning in development mode
- ✅ Migration guide complete
- ✅ Documentation updated
- ✅ All 1,184 tests still pass

**Estimated Time**: 1 hour

---

## 📝 Protocol Compliance

### Before Starting
```bash
npm run pre-change           # Safety check
git checkout -b flexible-design-4
```

### During Each Phase
```bash
# For each phase 4.1 - 4.6:
npm run pre-change           # Before writing code
# Write failing test (RED)
npm test -- <specific test>  # Verify failure
# Write implementation (GREEN)
npm test -- <specific test>  # Verify pass
npm test                     # All tests pass
npm run safety-check         # All quality gates pass
git add .
npm run safe-commit          # Safe commit with validation
```

### After Each Phase
- [ ] Phase-specific review created: `docs/reviews/phase-33-{phase}-{name}.md`
- [ ] All tests passing (1,184+)
- [ ] Quality gates passing
- [ ] Changes committed

---

## ✅ Success Criteria

### Phase Completion
- ✅ **Phase 4.1**: ObjectRegistry in RenderingContext
- ✅ **Phase 4.2**: CoreServiceBag provides RenderingContext
- ✅ **Phase 4.3**: RigidBodyRenderer migrated (34 tests pass)
- ✅ **Phase 4.4**: VelocityVectorRenderer migrated
- ✅ **Phase 4.5**: Solar System Plugin migrated (~20 tests pass)
- ✅ **Phase 4.6**: GraphicsManager deprecated

### Quality Metrics
- ✅ **All tests pass**: 1,184+ (no regressions)
- ✅ **Test coverage**: ≥ baseline (85%+)
- ✅ **Zero new duplication**: Duplication gate passes
- ✅ **Type coverage**: ≥ baseline
- ✅ **Build success**: `npm run build` succeeds
- ✅ **Lint clean**: No new lint errors

### Code Cleanliness
- ✅ **Zero GraphicsManager usage in plugins**
- ✅ **Zero old manager files** (MaterialManager, LightingManager deleted)
- ✅ **Single approach**: One clean way to render
- ✅ **Clear deprecations**: GraphicsManager marked for removal

---

## 📊 Estimated Timeline

| Phase | Description | Estimated Time |
|-------|-------------|----------------|
| 4.1 | ObjectRegistry → RenderingContext | 30 min |
| 4.2 | CoreServiceBag update | 45 min |
| 4.3 | RigidBodyRenderer migration | 2 hours |
| 4.4 | VelocityVectorRenderer migration | 1 hour |
| 4.5 | Solar System migration | 2.5 hours |
| 4.6 | GraphicsManager deprecation | 1 hour |
| **Total** | | **~8 hours** |

**Target Completion**: 1-2 days (with breaks and testing)

---

## 🚨 Risk Mitigation

### Risk: Breaking Changes
**Likelihood**: Medium  
**Impact**: High (plugin API changes)  
**Mitigation**:
- ✅ TDD approach (tests guide implementation)
- ✅ Incremental phases (rollback points every phase)
- ✅ Comprehensive test suite (1,184 tests catch regressions)

### Risk: Plugin Compatibility
**Likelihood**: Low  
**Impact**: Medium (external plugins need updates)  
**Mitigation**:
- ✅ Clear migration guide
- ✅ Deprecation warnings (developers get notice)
- ✅ v3.0.0 timeline (ample migration time)

### Risk: Performance Regression
**Likelihood**: Very Low  
**Impact**: Medium  
**Mitigation**:
- ✅ O(1) registry lookups (faster than O(n) scanning)
- ✅ Geometry pooling (memory efficiency)
- ✅ Benchmark before/after (optional validation)

---

## 🔄 Rollback Strategy

### Per-Phase Rollback
Each phase is independently committable. If a phase fails:
```bash
git log --oneline  # Find last good commit
git reset --hard <commit-hash>
git push --force-with-lease origin flexible-design-4
```

### Full Task Rollback
If the entire task needs rollback:
```bash
git checkout flexible-design-3  # Return to Phase 3
git branch -D flexible-design-4  # Delete failed branch
```

### Rollback Points (Git Tags)
- `phase-33-1-registry` - ObjectRegistry added
- `phase-33-2-servicebag` - CoreServiceBag updated
- `phase-33-3-rigidbody` - RigidBodyRenderer migrated
- `phase-33-4-velocity` - VelocityVectorRenderer migrated
- `phase-33-5-solarsystem` - Solar System migrated
- `phase-33-6-deprecation` - GraphicsManager deprecated

---

## 📚 References

### Design Documents
- `docs/architecture/three-exposure-migration.md` - Phase 1-3 architecture
- `docs/tasks/32-three-exposure-migration.md` - Previous task (foundation)
- `docs/reviews/phase-4-plugin-migration-plan.md` - Initial planning (dual-mode approach - NOT used)

### Protocol Documents
- `docs/protocols/tdd-protocol.md` - Test-first workflow
- `docs/protocols/development-protocol.md` - Development standards
- `docs/protocols/change-safety.md` - Safety procedures
- `docs/protocols/assistant-protocol.md` - AI workflow

### Related Tasks
- Task 32: Three.js Exposure & RenderingContext (foundation - COMPLETE)
- Task 31: Plugin-owned Appearance (material policy foundation)
- Task 29: Rendering System Gap Analysis

---

## 📋 Definition of Done

- [ ] **Phase 4.1**: ObjectRegistry in RenderingContext ✅
- [ ] **Phase 4.2**: CoreServiceBag provides RenderingContext ✅
- [ ] **Phase 4.3**: RigidBodyRenderer fully migrated ✅
- [ ] **Phase 4.4**: VelocityVectorRenderer fully migrated ✅
- [ ] **Phase 4.5**: Solar System Plugin fully migrated ✅
- [ ] **Phase 4.6**: GraphicsManager deprecated ✅
- [ ] **All 1,184+ tests passing** ✅
- [ ] **All quality gates passing** ✅
- [ ] **Documentation updated** ✅
- [ ] **Migration guide created** ✅
- [ ] **Phase reviews created** (6 files in `docs/reviews/`) ✅
- [ ] **Final review created** (`docs/reviews/task-33-final-review.md`) ✅
- [ ] **PR created** with comprehensive summary ✅
- [ ] **Code review passed** ✅
- [ ] **Merged to main** ✅

---

## 🎯 Next Steps After Task 33

Once this task is complete, follow-up tasks:

1. **Task 34**: Remove GraphicsManager entirely (v3.0.0)
2. **Task 35**: Advanced rendering features (post-processing, custom shaders)
3. **Task 36**: Performance optimizations (instancing, LOD, frustum culling)

---

**Ready to Start**: ✅ All prerequisites met (Task 32 Phases 1-3 complete, 1,184 tests passing)

**First Command**:
```bash
npm run pre-change
```
