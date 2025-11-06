# Task 40: Unused Code Cleanup & Dead Code Analysis

**Status**: 📋 Analysis Complete
**Priority**: Low-Medium
**Effort**: 2-3 days (spread across multiple PRs)
**Risk**: Low (dead code removal only, no logic changes)

---

## 📋 Executive Summary

Comprehensive analysis of production codebase for unused exports, unreachable methods, and dead code patterns. This task provides a prioritized roadmap for code cleanup without introducing breaking changes.

**Key Finding**: Codebase is well-maintained with no critical unused files. However, several categories of cleanup opportunity exist:
- Unused public methods in core classes
- Deprecated methods still marked but no production usage
- Unused private fields
- Test-only helper methods with @deprecated tags

---

## 🔍 Analysis Methodology

### Tools Used
- ✅ **knip gate**: No unused files detected (knip-baseline clean)
- ✅ **grep search**: Pattern matching for `@deprecated`, unused exports
- ✅ **semantic search**: Dead code patterns and TODO comments
- ✅ **Manual review**: Method usage analysis across codebase

### Baseline
- **Total Production Files**: ~150+ .ts files in src/
- **Unused Files**: 0 (knip gate passed)
- **Unused Exports**: See categories below
- **Test-only APIs**: ~8 public methods marked `__test_*`

---

## 📦 Findings by Category

### Category 1: Unused Public Methods (Non-Critical)

#### 1.1 Studio.getDeltaTime()
**File**: `src/studio/Studio.ts:149`
**Status**: ❌ Never called
**Usage**: 0 in codebase
**Risk**: Low
**Recommendation**: Deprecate or remove in next major version

```typescript
// Current (unused)
public getDeltaTime(): number {
  return this.currentDeltaTime;
}
```

**Why unused**: FrameLoopManager tracks deltaTime internally; Studio doesn't expose it to external code.

**Action**: 
- [ ] Mark @deprecated with removal date
- [ ] Document in changelog
- [ ] Remove in next major version

---

#### 1.2 RuntimeScheduler.getTimestep()
**File**: `src/core/RuntimeScheduler.ts`
**Status**: ❌ Never called in tests or production
**Usage**: 0
**Risk**: Low

**Action**: 
- [ ] Check if part of IRuntimeScheduler interface
- [ ] If not required by interface, mark @deprecated
- [ ] Validate no plugin code depends on it

---

### Category 2: Unused Private Fields (Dead Storage)

#### 2.1 Studio.currentDeltaTime
**File**: `src/studio/Studio.ts:57`
**Status**: ❌ Written but never read (except getDeltaTime which is unused)
**Risk**: Low
**Lines**: ~2

```typescript
private currentDeltaTime: number = 1 / 60; // DEAD
```

**Impact**: ~20 bytes memory
**Action**: 
- [ ] Remove after getDeltaTime() deprecation

---

#### 2.2 Studio.lastFrameTime
**File**: `src/studio/Studio.ts:56`
**Status**: ❌ Written but never read
**Risk**: Low
**Lines**: ~2

```typescript
private lastFrameTime = 0; // DEAD
```

**Action**: 
- [ ] Remove immediately (safe)

---

#### 2.3 Studio.singleStepRequested
**File**: `src/studio/Studio.ts:59`
**Status**: ❌ Set in stepOnce() but never checked
**Risk**: Medium (if stepOnce() has unfulfilled requirements)
**Lines**: ~2

```typescript
private singleStepRequested = false; // DEAD or incomplete?
```

**Validation needed**: 
- [ ] Verify stepOnce() logic is complete
- [ ] Check frameLoop handles single-step correctly
- [ ] Confirm test coverage for stepOnce()

---

### Category 3: Deprecated Methods with No Production Usage

#### 3.1 GraphicsManager.addMesh() / updateMesh() / removeMesh()
**File**: `src/core/GraphicsManager.ts`
**Status**: ✅ Already marked @deprecated (Phase 5.5)
**Production Usage**: 0 ✅
**Test Usage**: ~20 usages in 8 test files
**Risk**: Low (deprecation already in place)

**Action**: 
- [ ] Monitor test migration progress
- [ ] Plan removal for Phase 6.2

---

#### 3.2 LightingManager deprecated methods
**File**: `src/plugins/solar-system/rendering/LightingManager.ts:58, 130`
**Status**: ✅ Marked @deprecated
**Methods**:
- Method A (line 58) - "not used in production code"
- Method B (line 130) - "graphicsManager parameter deprecated"

**Production Usage**: 0
**Risk**: Low

**Action**: 
- [ ] Add test coverage for deprecated methods
- [ ] Schedule removal in solar-system Phase 2

---

### Category 4: Diagnostic Methods (Test/Debug Only)

#### 4.1 ApplicationEventBus.getDiagnosticsSnapshot()
**File**: `src/core/ApplicationEventBus.ts:33`
**Status**: ❌ Only in tests
**Usage**: ~5 test files (diagnostics tests)
**Risk**: Low
**Lines**: ~8

```typescript
public getDiagnosticsSnapshot(): { event: string; subscribers: number }[] {
  return Object.entries(this.subscribers)
    .filter(([, callbacks]) => callbacks && callbacks.length > 0)
    .map(([event, callbacks]) => ({ event, subscribers: callbacks.length }));
}
```

**Purpose**: Test-only diagnostics for event bus state

**Action**:
- [ ] Move to test helper or mark @internal
- [ ] Or remove if not required for diagnostics

---

#### 4.2 UIManager Test Accessors
**File**: `src/core/UIManager.ts`
**Methods**:
- `__test_getControlPanelState()` - Line 217
- `__test_setControlPanelValue()` - Line 232

**Status**: ✅ Intentional (test helper)
**Usage**: ~15 test files
**Risk**: None (convention established)

**Action**: Keep as-is (follows "__test_*" convention)

---

### Category 5: Rendering Infrastructure Status

#### 5.1 RenderingContext Private Methods
**File**: `src/rendering/RenderingContext.ts`
**Private Methods**: 5 total
- `_createCamera()` - Line 205 ✅ Used by constructor
- `_createRenderer()` - Line 230 ✅ Used by constructor
- `_applyConfiguration()` - Line 252 ✅ Used by initialize()
- `_mapColorSpace()` - Line 273 ✅ Used by _applyConfiguration()
- `_mapToneMapping()` - Line 287 ✅ Used by _applyConfiguration()
- `_mapShadowMapType()` - Line 307 ✅ Used by _applyConfiguration()

**Status**: ✅ All reachable
**Risk**: None

---

#### 5.2 ObjectRegistry Private Methods
**File**: `src/rendering/ObjectRegistry.ts`
**Private Methods**: 4 total
- `_addToTagIndex()` ✅ Used
- `_removeFromTagIndex()` ✅ Used
- `_addToLayerIndex()` ✅ Used
- `_removeFromLayerIndex()` ✅ Used

**Status**: ✅ All reachable
**Risk**: None

---

#### 5.3 GeometryPoolManager Private Methods
**File**: `src/rendering/GeometryPoolManager.ts`
**Methods**: ~8 private utility methods
**Status**: ✅ All used in public API

---

### Category 7: Unused THREE.js Exports

#### 7.1 DirectionalLightHelper
**File**: `src/rendering/three/index.ts:44`
**Status**: ❌ Never used
**Usage**: 0 in codebase
**Risk**: Low (shim export only)
**Lines**: 1

```typescript
export { DirectionalLightHelper } from "three"; // UNUSED
```

**Action**:
- [ ] Remove from shim
- [ ] Re-add if needed in future

---

#### 7.2 PlaneGeometry
**File**: `src/rendering/three/index.ts:61`
**Status**: ❌ Never used
**Usage**: 0 in codebase
**Risk**: Low
**Lines**: 1

```typescript
export { PlaneGeometry } from "three"; // UNUSED
```

**Purpose**: Was used in InfrastructureService for ground plane, now uses internal BoxGeometry

**Action**:
- [ ] Remove from shim
- [ ] Document reasoning in shim

---

#### 7.3 Unused Tone Mapping Constants (Exports)
**File**: `src/rendering/three/index.ts`
**Specific exports checked**:
- `ACESFilmicToneMapping` - Line 18 ✅ Used (3 times)
- `CineonToneMapping` - Line 31 ✅ Used (3 times)
- `LinearToneMapping` - Line 49 ✅ Used (3 times)
- `NoToneMapping` - Line 54 ✅ Used (5 times)
- `ReinhardToneMapping` - Line 65 ✅ Used (3 times)

**Status**: ✅ All used
**Risk**: None

---

### Category 8: Unused Type Exports

#### 8.1 THREE Type Aliases
**File**: `src/rendering/three/index.ts:89-96`
**Exports**:
- `BufferGeometryType` - Check usage
- `CameraType` - Check usage
- `MaterialType` - Check usage
- `SceneType` - Check usage (conflicts with local SceneType enum)
- `WebGLRendererType` - Check usage

**Status**: 🟡 Needs validation
**Risk**: Medium (name collision with SceneType enum)

**Action**:
- [ ] Check if type aliases are actually used
- [ ] Remove if unused
- [ ] Rename if conflicts with application enums

---

### Category 9: Infrastructure Service Methods

#### 9.1 InfrastructureService Light Management
**File**: `src/rendering/InfrastructureService.ts`
**Methods**:
- `_createLight()` - Line 216 ✅ Used
- `_configureShadow()` - Line 312 ✅ Used
- `_applyStudioDefault()` - Line 342 ✅ Used
- `_applyMinimal()` - Line 376 ✅ Used
- `_applyDark()` - Line 381 ✅ Used
- `_applyOutdoor()` - Line 391 ✅ Used

**Status**: ✅ All used (private utility methods)
**Risk**: None

---

#### 6.1 NullPhysicsEngine
**File**: `src/core/NullPhysicsEngine.ts`
**Status**: ✅ Intentional placeholder
**All methods**: No-ops
**Usage**: Fallback when real physics unavailable

**Action**: Keep as-is (serves stability purpose)

---

#### 5.2 PhysicsSystem placeholder test
**File**: `src/plugins/rigid-body/__tests__/systems/PhysicsSystem.test.ts`
**Status**: ✅ Intentional (deduplication)
**Purpose**: Retain historical path reference

**Action**: Keep as-is (documented rationale)

---

### Category 6: Unreachable Code / Dead Branches

#### 6.1 ApplicationEventBus edge cases
**File**: `src/core/ApplicationEventBus.ts`
**Status**: ✅ Well-formed, no dead code detected

---

#### 6.2 RenderingContext edge cases
**File**: `src/rendering/RenderingContext.ts`
**Private methods**: All reachable from public API

---

---

## 🎯 Cleanup Priority Matrix

| Rank | Item | Category | Risk | Effort | Impact | Status |
|------|------|----------|------|--------|--------|--------|
| 1 | Remove DirectionalLightHelper from THREE | Unused export | Low | 5min | Trivial | 🔵 Ready |
| 2 | Remove PlaneGeometry from THREE | Unused export | Low | 5min | Trivial | 🔵 Ready |
| 3 | Remove Studio.lastFrameTime | Unused field | Low | 5min | Trivial | 🔵 Ready |
| 4 | Deprecate Studio.getDeltaTime() | Unused method | Low | 15min | Minor | 🔵 Ready |
| 5 | Analyze THREE type aliases | Possibly unused | Med | 30min | Minor | 🟡 Needs analysis |
| 6 | Analyze Studio.singleStepRequested | Possibly incomplete | Med | 1hr | Medium | 🟡 Blocked |
| 7 | Remove Studio.currentDeltaTime | Unused field | Low | 5min | Trivial | 🟢 Follow-up |
| 8 | Mark deprecated methods with removal date | Documentation | Low | 30min | Minor | 🔵 Ready |
| 9 | Migrate deprecated GraphicsManager tests | Test infrastructure | Low | 2hrs | Minor | 🔵 Ready |
| 10 | Remove deprecated GraphicsManager methods | Code removal | Low | 30min | Minor | 🟢 Phase 6.2 |

---

## 🧪 Validation Strategy

### For Each Cleanup
1. Run `npm run tdd-check` - Ensure TDD protocol compliance
2. Run `npm run safety-check` - Full test + lint + coverage
3. Run `npm run knip:gate` - Verify no new unused code
4. Grep-verify removed method is not called elsewhere:
   ```bash
   git grep -n "methodName" -- src/
   ```

---

## 📅 Phase Plan

### Phase 1: Quick Wins (1 day)
- [ ] Remove `Studio.lastFrameTime`
- [ ] Remove `Studio.currentDeltaTime`
- [ ] Mark `Studio.getDeltaTime()` @deprecated

**PR**: "Cleanup: Remove unused Studio fields and methods (Phase 40.1)"

### Phase 2: Validation (1 day)
- [ ] Analyze `singleStepRequested` logic
- [ ] Confirm `stepOnce()` test coverage
- [ ] Verify frameLoop single-step behavior

**PR**: "Validation: Confirm Studio.stepOnce() implementation (Phase 40.2)"

### Phase 3: Deprecated Methods (1 day)
- [ ] Add removal dates to all @deprecated methods
- [ ] Update related tests to capture deprecation warnings
- [ ] Plan test migration timeline

**PR**: "Docs: Update deprecation timelines (Phase 40.3)"

### Phase 4: Future (Phase 6.2+)
- [ ] Remove deprecated GraphicsManager methods
- [ ] Remove deprecated LightingManager methods
- [ ] Archive deprecation notices in changelog

---

## 📊 Code Metrics Impact

| Metric | Current | After Phase 1 | After Phase 3 |
|--------|---------|---------------|---------------|
| Unused public methods | 1 | 0 | 0 |
| Dead private fields | 3-4 | 0 | 0 |
| LOC (src/) | ~12,000 | ~11,998 | ~11,998 |
| Test coverage | 82.89% | ~82.89% | ~82.89% |
| Lint issues | 0 | 0 | 0 |

---

## 🚨 Risk Assessment

### Low Risk Changes ✅
- Removing private unused fields
- Marking public methods @deprecated
- Adding removal dates to docs

### Medium Risk ⚠️
- Removing public unused methods (API change)
- Removing deprecated code (could break old code)

**Mitigation**: 
1. Always deprecate first (1 release cycle)
2. Add clear migration guide
3. Wait for user feedback before removal

---

## 📝 Questions for Review

1. **Should `getDeltaTime()` be removed or kept for API stability?**
   - Current: Unused in codebase
   - Risk: Low (not called anywhere)
   - Decision needed: Keep vs Remove?

2. **Is `singleStepRequested` incomplete or working as designed?**
   - Need code review of `stepOnce()` flow
   - Verify frameLoop integration

3. **What's the deprecation timeline?**
   - Suggest: 2-3 release cycles before removal
   - Alternative: Keep indefinitely as stable API

---

## 🔗 Related Tasks

- ✅ Task 35: Phase 5 Cleanup (GraphicsManager methods)
- ✅ Task 36: Phase 5.5 Deprecated Code
- 🔄 Task 41: Refactor Studio (potential follow-up)
- 🟡 Task 42: Test Infrastructure Consolidation (clean up test helpers)

---

## 📖 References

### Analysis Artifacts
- Knip baseline: `knip-baseline.json` (no unused files)
- Duplication baseline: `duplication-baseline.json`
- Coverage baseline: `coverage-baseline.json`

### Related Docs
- `docs/analysis/studio-optimization-opportunities.md` - Detailed Studio analysis
- `docs/tasks/36-phase-5-5-remove-deprecated.md` - GraphicsManager deprecation
- `docs/protocols/assistant-protocol.md` - Development protocol

---

## ✅ Success Criteria

- [x] Comprehensive analysis completed
- [ ] Phase 1 cleanup executed (ready)
- [ ] Phase 2 validation completed (blocked on code review)
- [ ] Phase 3 deprecation docs updated
- [ ] Zero new unused code introduced (knip gate passes)
- [ ] 100% test pass rate maintained
- [ ] All safety checks green

---

**Next Action**: Review findings and prioritize phases for implementation.
