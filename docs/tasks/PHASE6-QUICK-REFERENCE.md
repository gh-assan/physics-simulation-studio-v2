# Phase 6 Quick Reference

**Task Document**: `docs/tasks/36-phase-6-remove-graphicsmanager.md`  
**Branch**: `phase-6` ✅ CREATED  
**Status**: 📋 READY TO START

---

## 🎯 Quick Summary

Remove `GraphicsManager` wrapper class (~1,250 lines) and migrate to direct `RenderingContext` usage throughout the codebase.

### Why?
- GraphicsManager is now pure pass-through wrapper (no business logic)
- Adds unnecessary indirection layer
- Confuses developers (two APIs when one is sufficient)
- RenderingContext already does all the real work

### Impact
- **Delete**: ~1,250 lines of wrapper code
- **Update**: 1 interface, Studio.ts, 2 orchestrators, PluginRegistry
- **Migrate**: ~15 test files
- **Benefit**: Cleaner architecture, faster rendering, better DX

---

## 📊 Key Metrics

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| **Core files** | GraphicsManager + RenderingContext | RenderingContext only | -5 files |
| **Lines of code** | ~1,250 wrapper lines | 0 | -1,250 |
| **API surface** | 2 APIs (confusing) | 1 API (clear) | -50% |
| **Indirection** | graphics.getScene() | rendering.scene | Cleaner |
| **Test complexity** | createGraphicsManagerWithServices | createRenderingContext | Simpler |

---

## 🚀 Quick Start

### 1. Verify Branch
```bash
git branch --show-current  # Should be: phase-6
```

### 2. Review Current State
```bash
# See GraphicsManager wrapper methods
grep -n "public" src/core/GraphicsManager.ts | head -20

# See Studio.ts usage
grep -n "graphics" src/studio/Studio.ts | head -10
```

### 3. Start with Task 6.1.1
Update `src/interfaces/IStudio.ts`:
```typescript
// Change this:
readonly graphics: IGraphicsManager;

// To this:
readonly rendering: RenderingContext;
```

---

## 📋 Migration Patterns

### Pattern 1: Property Access
```typescript
// Before
const scene = graphics.getScene();
const camera = graphics.getCamera();
const renderer = graphics.getRenderer();

// After
const scene = rendering.scene;
const camera = rendering.camera;
const renderer = rendering.renderer;
```

### Pattern 2: Service Access
```typescript
// Before
graphics.createPhysicsObject(id, pos, rot, 'sphere');

// After
const handle = rendering.registry.create(id, 'sphere', { position: pos, rotation: rot });
rendering.scene.add(handle.object);
```

### Pattern 3: Test Setup
```typescript
// Before
import { createGraphicsManagerWithServices } from "@core/createGraphicsManager";
const gm = createGraphicsManagerWithServices(mockLogger);
const rc = gm.getRenderingContext()!;

// After
import { createRenderingContext } from "@rendering/createRenderingContext";
const rc = createRenderingContext({ logger: mockLogger, headless: true });
```

---

## ✅ Validation Checklist

After each major change:
- [ ] `npm run build` - TypeScript compiles
- [ ] `npm test -- --testPathPattern="ModifiedFile"` - Tests pass
- [ ] Check for remaining `GraphicsManager` references
- [ ] Verify runtime behavior (if applicable)

Final validation:
- [ ] `npm run build` - Clean build
- [ ] `npm test` - All 1194+ tests pass
- [ ] `npm run safety-check` - Full safety validation
- [ ] `npm run dev` - Dev server works
- [ ] Test rigid-body plugin
- [ ] Test solar-system plugin

---

## 🎯 Success Criteria

### Code Changes
- ✅ Zero references to `GraphicsManager` in src/
- ✅ Zero references to `IGraphicsManager` in src/
- ✅ Zero references to `RenderingHost` in src/
- ✅ Studio.ts uses `rendering: RenderingContext`
- ✅ All orchestrators accept `RenderingContext`

### Quality Gates
- ✅ TypeScript: Zero compilation errors
- ✅ Tests: All passing (1194+)
- ✅ Lint: No new errors
- ✅ Coverage: Thresholds maintained
- ✅ Runtime: Plugins functional

### Documentation
- ✅ README.md updated
- ✅ Architecture docs updated
- ✅ Migration guide created
- ✅ AI self-review completed

---

## 📁 Files to Delete

Core files (~1,000 lines):
- ✅ `src/core/GraphicsManager.ts` (765 lines)
- ✅ `src/core/createGraphicsManager.ts` (26 lines)
- ✅ `src/interfaces/IGraphicsManager.ts` (~50 lines)
- ✅ `src/core/RenderingHost.ts` (~150 lines)
- ✅ `src/interfaces/IRenderingHost.ts` (~60 lines)

Test files (~250 lines):
- ✅ `test/core/GraphicsManager.test.ts`
- ✅ `test/core/GraphicsManager.rendering-context.test.ts`
- ✅ `test/core/GraphicsManager.method-delegation.test.ts`
- ✅ `test/core/createGraphicsManager.test.ts`
- ✅ `test/core/RenderingHost.test.ts`

**Total deletion: ~1,250 lines of wrapper code**

---

## ⚠️ Common Pitfalls

### Pitfall 1: Forgetting to Update Tests
**Solution**: Grep for all usage before deleting files
```bash
grep -r "GraphicsManager" test/ src/
```

### Pitfall 2: Missing Property Renames
**Solution**: Search for `graphics.` pattern
```bash
grep -n "\.graphics\." src/
```

### Pitfall 3: Breaking Plugin Compatibility
**Solution**: Plugins already use `renderingContext` from service bag - no changes needed!

---

## 🔗 Related Documentation

- [Full Task Document](./36-phase-6-remove-graphicsmanager.md) - Complete details
- [Phase 5 Completion](../reviews/review-20251101-phase-5-5-complete.md) - Previous work
- [RenderingContext Architecture](../architecture/three-exposure-migration.md) - Target design
- [Service-Based Design](../PROJECT_V2_BLUEPRINT.md) - Overall architecture

---

## 💡 Pro Tips

1. **Work incrementally**: Update one component, test, then move to next
2. **Use TypeScript errors as guide**: Let compiler show what needs updating
3. **Test frequently**: `npm test -- --testPathPattern="..."` after each file
4. **Keep notes**: Document any unexpected issues or decisions
5. **Commit often**: Small commits make rollback easier if needed

---

## 🎓 Learning Outcomes

After completing Phase 6, you'll have:

1. ✅ **Pure service architecture**: No wrapper layers, direct service access
2. ✅ **Cleaner codebase**: ~1,250 lines removed
3. ✅ **Better performance**: One less indirection layer
4. ✅ **Modern patterns**: Service composition over monolithic classes
5. ✅ **Foundation for growth**: Easy to add new services without refactoring

---

**Ready to start? Begin with `src/interfaces/IStudio.ts`** 🚀

Estimated time: 2-3 hours of focused work
