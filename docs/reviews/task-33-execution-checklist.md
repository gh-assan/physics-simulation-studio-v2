# Task 33 - Quick Execution Checklist

**Target**: Clean plugin migration to RenderingContext (single approach, no backward compatibility)

---

## 📋 Phase Checklist

### ✅ Before Starting
- [ ] Read `docs/tasks/33-plugin-clean-migration.md`
- [ ] Current branch: `flexible-design-4`
- [ ] Run `npm run pre-change` (all gates pass)
- [ ] Verify 1,184 tests passing

---

### Phase 4.1: ObjectRegistry → RenderingContext (30 min)
- [ ] Add `public readonly registry: ObjectRegistry;` to RenderingContext
- [ ] Initialize in constructor: `this.registry = new ObjectRegistry();`
- [ ] Register with disposal: `this.disposal.register("registry", ...)`
- [ ] Write test: `ctx.registry` exists and is disposable
- [ ] Run: `npm test -- RenderingContext.test.ts` ✅
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: `npm run safe-commit` with message "Phase 4.1: Add ObjectRegistry to RenderingContext"
- [ ] Create review: `docs/reviews/phase-33-1-registry.md`

---

### Phase 4.2: CoreServiceBag Update (45 min)
- [ ] Add `renderingContext?: RenderingContext` to ICoreServiceBag
- [ ] Mark `renderingHost` as `@deprecated`
- [ ] Update PluginRegistry.getServiceBag() to populate renderingContext
- [ ] Write test: plugins receive renderingContext
- [ ] Run: `npm test -- PluginRegistry.test.ts` ✅
- [ ] Run: `npm test` (all 1,184+) ✅
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: "Phase 4.2: Add renderingContext to CoreServiceBag"
- [ ] Create review: `docs/reviews/phase-33-2-servicebag.md`

---

### Phase 4.3: RigidBodyRenderer Migration (2 hours)
- [ ] Update constructor: `RenderingContext` replaces `GraphicsManager`
- [ ] Replace `addMesh()` → `registry.create() + scene.add()`
- [ ] Replace `updateMesh()` → `registry.get() + handle.update()`
- [ ] Replace `removeMesh()` → `registry.remove()`
- [ ] Use `geometry.acquire()` for pooling
- [ ] Use `materials.assign()` for policy
- [ ] Update all 34 RigidBodyRenderer tests
- [ ] Remove GraphicsManager mocks
- [ ] Run: `npm test -- rigid-body` ✅ (all 34 tests)
- [ ] Run: `npm test` ✅ (all 1,184+)
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: "Phase 4.3: Migrate RigidBodyRenderer to RenderingContext"
- [ ] Create review: `docs/reviews/phase-33-3-rigidbody.md`

---

### Phase 4.4: VelocityVectorRenderer Migration (1 hour)
- [ ] Update constructor: `RenderingContext` replaces `GraphicsManager`
- [ ] Use `registry` for arrow lifecycle
- [ ] Use direct Three.js `ArrowHelper`
- [ ] Update VelocityVectorRenderer tests
- [ ] Remove GraphicsManager mocks
- [ ] Run: `npm test -- VelocityVectorRenderer.test.ts` ✅
- [ ] Run: `npm test` ✅ (all 1,184+)
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: "Phase 4.4: Migrate VelocityVectorRenderer to RenderingContext"
- [ ] Create review: `docs/reviews/phase-33-4-velocity.md`

---

### Phase 4.5: Solar System Migration (2.5 hours)
- [ ] Rewrite `SolarSystemRenderer.ts` to use RenderingContext
- [ ] Use `registry` for object management
- [ ] Use `materials` for body materials
- [ ] Use `infrastructure` for lighting
- [ ] Update solar system plugin index.ts
- [ ] Update all ~20 solar system tests
- [ ] **DELETE** `MaterialManager.ts`
- [ ] **DELETE** `LightingManager.ts`
- [ ] Run: `npm test -- solar-system` ✅ (~20 tests)
- [ ] Run: `npm test` ✅ (all 1,184+)
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: "Phase 4.5: Migrate Solar System Plugin to RenderingContext"
- [ ] Create review: `docs/reviews/phase-33-5-solarsystem.md`

---

### Phase 4.6: GraphicsManager Deprecation (1 hour)
- [ ] Add `@deprecated` JSDoc to GraphicsManager
- [ ] Add console.warn in constructor (dev mode only)
- [ ] Create `docs/migration/graphicsmanager-to-renderingcontext.md`
- [ ] Update README.md (RenderingContext examples)
- [ ] Update `docs/PROJECT_V2_BLUEPRINT.md` (architecture)
- [ ] Run: `npm test` ✅ (all 1,184+)
- [ ] Run: `npm run safety-check` ✅
- [ ] Commit: "Phase 4.6: Deprecate GraphicsManager for v3.0.0 removal"
- [ ] Create review: `docs/reviews/phase-33-6-deprecation.md`

---

## ✅ Final Validation

- [ ] All 6 phase reviews created in `docs/reviews/`
- [ ] Create final review: `docs/reviews/task-33-final-review.md`
- [ ] Verify zero GraphicsManager usage in plugins:
  ```bash
  grep -r "GraphicsManager" src/plugins/ | grep -v deprecated | grep -v comment
  ```
- [ ] Verify files deleted:
  - [ ] `src/plugins/solar-system/MaterialManager.ts` ❌
  - [ ] `src/plugins/solar-system/LightingManager.ts` ❌
- [ ] Run full quality gate:
  ```bash
  npm test                   # All 1,184+ pass
  npm run build              # Success
  npm run safety-check       # All gates pass
  ```
- [ ] Create PR with summary
- [ ] Request code review

---

## 🚨 If Something Goes Wrong

### Per-Phase Rollback
```bash
git log --oneline  # Find last good commit
git reset --hard <commit-hash>
```

### Full Rollback
```bash
git checkout flexible-design-3
git branch -D flexible-design-4
```

### Get Help
- Read phase-specific section in `docs/tasks/33-plugin-clean-migration.md`
- Check protocol: `docs/protocols/tdd-protocol.md`
- Review Task 32 implementation for reference

---

## 📊 Progress Tracking

**Completed Phases**: __ / 6

- [ ] Phase 4.1: ObjectRegistry → RenderingContext
- [ ] Phase 4.2: CoreServiceBag Update
- [ ] Phase 4.3: RigidBodyRenderer Migration
- [ ] Phase 4.4: VelocityVectorRenderer Migration
- [ ] Phase 4.5: Solar System Migration
- [ ] Phase 4.6: GraphicsManager Deprecation

**Estimated Time Remaining**: 8 hours total
**Current Status**: 🟢 Ready to start Phase 4.1

---

## 🎯 Success Criteria

✅ Task 33 is DONE when:
- All 6 phases complete
- All 1,184+ tests passing
- Zero GraphicsManager in plugins
- 2 old manager files deleted
- Migration guide created
- Documentation updated

**Ready to start?** Run: `npm run pre-change`
