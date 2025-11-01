# Phase 5 Cleanup - Quick Status

**Last Updated**: November 1, 2025 - 12:00 AM  
**Branch**: `phase-5-cleanup`  
**Status**: 🔴 **CRITICAL BUGS - FIXING IN PROGRESS**

---

## 🚨 Current Situation

### What's Done ✅
- Removed ~400 lines of dual-mode code from renderers
- All renderers now use RenderingContext exclusively
- CoreServiceBag cleaned up (eventBus added, renderingHost removed)
- Build passes, 1,157 tests passing

### What's Broken ❌
1. **Objects appear 2D** (flat, no lighting) - Missing material creation
2. **Scene doesn't reset** when switching plugins - Missing lifecycle cleanup

### Root Causes Identified ✅
- **2D Issue**: Renderers create `new Mesh(geom)` without material
  - Need to call `renderingContext.materials.create({ kind: "lambert" })`
- **Scene Issue**: Plugins don't implement setActive() cleanup
  - Need to clear renderers and world on deactivation

---

## 🎯 Immediate Tasks (Phase 5.6)

### Priority 1: Fix Material Creation (1 hour)
```typescript
// Add to RigidBodyRenderer, SolarSystemRenderer, VelocityVectorRenderer
const { materials } = this.renderingContext;
const material = materials.create(
  { kind: "lambert" },
  { entityId: entity.id, policyName: "default" }
);
const mesh = new Mesh(geom, material);  // ✅ With material!
```

**Files**: 
- `src/plugins/rigid-body/RigidBodyRenderer.ts`
- `src/plugins/solar-system/SolarSystemRenderer.ts`
- `src/plugins/rigid-body/VelocityVectorRenderer.ts`

### Priority 2: Fix Plugin Lifecycle (1.5 hours)
- Add `setActive()` with `cleanup()` to RigidBodyPlugin
- Enhance SolarSystemPlugin `setActive()` 
- Add `studio.resetScene()` call in `eventWiring.ts`

**Files**:
- `src/plugins/rigid-body/index.ts`
- `src/plugins/solar-system/index.ts`
- `src/studio/eventWiring.ts`

### Priority 3: Fix Tests (1 hour)
- Update assertions from `gm.addMesh()` to `registry.get()`
- Complete SolarSystemRenderer.test.ts
- Verify RigidBodyRenderer.test.ts (already fixed)

### Priority 4: Integration Tests (35 min)
- Create `test/integration/PluginSwitching.test.ts`
- Test scene clearing on plugin switch
- Test material types

---

## 📊 Test Status

- **Passing**: 1,157 / 1,234 (93.7%)
- **Failing**: 57 / 1,234 (4.6%)
- **Skipped**: 17
- **Build**: ✅ Clean

**Failing Test Categories**:
- Renderer tests checking deprecated API calls
- Integration tests missing plugin activation
- PluginRegistry tests with wrong service bag mocks

---

## 📚 Key Documents

- **Main Task Doc**: `docs/tasks/35-phase-5-cleanup.md` (comprehensive plan + status)
- **Root Cause Analysis**: `docs/debug/phase-5-breakage-analysis.md` (detailed investigation)
- **This File**: Quick reference for current status

---

## ⏱️ Timeline

- **Oct 31**: Phase 5.1-5.4 executed (~400 lines removed)
- **Nov 1 - 12:00 AM**: Bugs discovered via user report
- **Nov 1 - 12:30 AM**: Root cause analysis completed
- **Nov 1 - Now**: Phase 5.6 bug fixes in progress
- **Nov 1 - ETA 4-5 hours**: Phase 5.6 completion

---

## ✅ Next Steps

1. Fix material creation in renderers
2. Implement plugin lifecycle cleanup
3. Update test assertions
4. Create integration tests
5. Browser verification
6. Commit Phase 5.6 fixes
7. (Future) Phase 5.5: Remove deprecated GraphicsManager methods

---

**Quick Links**:
- Todo List: See IDE todo panel
- Failing Tests: Run `npm test 2>&1 | grep FAIL`
- Git Status: `git status`
