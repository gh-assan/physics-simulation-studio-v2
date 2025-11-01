# Phase 6A Implementation Progress

**Date**: 2025-11-01  
**Status**: ✅ TDD RED PHASE COMPLETE - Ready for GREEN Phase  
**Protocol**: Following mandatory TDD + AI Assistant Protocol

---

## ✅ Completed: TDD RED Phase (Tests FAILING)

### 1. Pre-Change Safety Check ✅
```bash
npm run pre-change
✅ PASSED - All systems ready for changes
```

### 2. Test 1: Color Determinism ✅
**File**: `test/core/GraphicsManager.color-determinism.test.ts`  
**Status**: ✅ PASSING (already existed)  
**Purpose**: Guards against regression during Phase 6C mesh map migration  
**Validates**: Same ID → same color regardless of creation order  

### 3. Test Suite 2: Animation Loop Integration ✅
**File**: `test/integration/Phase6A-AnimationLoop.test.ts`  
**Status**: 🔴 FAILING (8 tests failed) - EXPECTED in TDD RED phase  
**Test Coverage**:

| Test | Purpose | Status |
|------|---------|--------|
| DeltaTime Accuracy | Validates real deltaTime calculation (not hardcoded 1/60) | 🔴 FAILING |
| Physics Receives Correct DeltaTime | Ensures physics stepping gets accurate timing | 🔴 FAILING |
| Single Animation Loop Only | Prevents double-run (critical issue #2) | 🔴 FAILING |
| No Duplicate Callbacks | Verifies callbacks execute once per frame | 🔴 FAILING |
| Idempotent Start/Stop | Multiple start() calls don't create multiple loops | 🔴 FAILING |
| Safe Stop When Not Running | Handles stop() gracefully | 🔴 FAILING |
| Studio Lifecycle Integration | Documents expected Phase 6A API | 🔴 FAILING |
| FrameLoop Wiring | Callbacks go to frameLoop, not graphics | 🔴 FAILING |

---

## 🚀 Ready for: TDD GREEN Phase (Make Tests Pass)

### Implementation Tasks (Minimal Code to Pass Tests)

#### Task 1: Wire FrameLoopManager into Studio
**File**: `src/studio/Studio.ts`  
**What to do**:
- Add `public readonly frameLoop: FrameLoopManager;` property
- Initialize in constructor: `this.frameLoop = new FrameLoopManager();`
- Import FrameLoopManager from `@rendering/FrameLoopManager`

#### Task 2: Update frameLoop.ts to Use FrameLoopManager
**File**: `src/studio/frameLoop.ts`  
**What to do**:
- Replace `graphics.addRenderCallback()` with `studio.frameLoop.addRenderCallback()`
- Replace `graphics.start()` with `studio.frameLoop.start()`
- Keep callback logic unchanged (handles timing, pause/resume, physics stepping)

#### Task 3: Deprecate GraphicsManager Animation Methods
**File**: `src/core/GraphicsManager.ts`  
**What to do**:
- Keep existing `start()`, `stop()`, `addRenderCallback()`, `removeRenderCallback()` methods
- Add `@deprecated` JSDoc to all 4 methods
- Log console warning when called (optional, for transition period)
- Point to `Studio.frameLoop` in deprecation message

---

## 📊 Test Failure Analysis

All 8 new tests fail because:
1. **Studio.frameLoop doesn't exist yet** - FrameLoopManager not wired
2. **frameLoop.ts still uses graphics methods** - Not migrated to frameLoop
3. **Double-loop prevention untested** - Integration not completed

These will pass once Phase 6A wiring is implemented.

---

## ✅ Pre-Implementation Checklist

Before writing implementation code:

- [x] Pre-change checks passed
- [x] Tests created and failing (RED phase)
- [x] Tests clearly specify what needs to be implemented
- [x] No existing functionality will be removed yet
- [x] Protocol: TDD + Minimal code approach confirmed
- [x] Ready to proceed with implementation

---

## 🎯 Success Criteria for Phase 6A GREEN Phase

All 8 failing tests must pass:
```
npm test -- --testPathPatterns="Phase6A"
→ 8 passed ✅
```

Plus:
```
npm test -- --testPathPatterns="color-determinism"
→ 1 passed ✅ (should still pass)
```

Plus full suite:
```
npm test
→ All existing tests still pass ✅ (no regressions)
```

---

## 📋 Next Steps (TDD GREEN Phase)

1. **Wire Studio.frameLoop** (Task 1)
2. **Update frameLoop.ts** (Task 2)
3. **Deprecate graphics methods** (Task 3)
4. **Run tests** → Watch them turn green ✅
5. **Run full suite** → Verify no regressions
6. **Safe commit** → Phase 6A checkpoint

---

## 🔍 Code Locations for Reference

**FrameLoopManager**:
- Location: `src/rendering/FrameLoopManager.ts`
- API: `start()`, `stop()`, `addRenderCallback()`, `removeRenderCallback()`
- Status: Ready to use

**Studio**:
- Location: `src/studio/Studio.ts`
- Where to add: Line ~60 (after eventBus declaration)
- Constructor: After other service initializations

**frameLoop.ts**:
- Location: `src/studio/frameLoop.ts`
- Line 15: `g.addRenderCallback()` → `studio.frameLoop.addRenderCallback()`
- Line 56: `g.start()` → `studio.frameLoop.start()`

**GraphicsManager**:
- Location: `src/core/GraphicsManager.ts`
- Lines 273-315: Animation loop methods to deprecate
- Methods: `start()`, `stop()`, `addRenderCallback()`, `removeRenderCallback()`

---

## 🎓 Key Insights

1. **All tests specify exact requirements** - Implementation is clear
2. **No breaking changes yet** - Only adding new property + deprecating old methods
3. **Risk is low** - Tests verify single loop, accurate deltaTime, no double execution
4. **Clear integration path** - frameLoop.ts shows exactly what needs to happen
5. **Protocol adherence** - Following TDD: RED → GREEN → REFACTOR

---

## ⚡ Estimated Implementation Time

- Wire Studio: 15 min
- Update frameLoop.ts: 10 min
- Deprecate methods: 5 min
- Run tests & verify: 10 min
- Total: ~40 minutes

---

**Status**: 🟢 READY FOR IMPLEMENTATION  
**Next Command**: Begin implementing Tasks 1-3 above  
**Protocol**: TDD - Make minimal changes to pass tests
