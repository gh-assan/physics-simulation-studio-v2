# Task 32 – Three.js Direct Exposure & Rendering Architecture Migration

**Status**: 🚦 Ready to Start  
**Owner**: GitHub Copilot  
**Target Branch**: `three-exposure-v3`  
**Document Date**: 2025-10-30  
**Breaking Change**: ✅ Yes (v3.0.0)  
**Risk Level**: 🔴 High (Complete API surface change)

## 📋 Executive Summary

Complete removal of the 781-line `GraphicsManager` façade and migration to direct Three.js exposure with focused service architecture. This enables advanced rendering (custom geometries, instancing, post-processing, shaders) while simplifying the codebase through single-responsibility services.

**Design Document**: `docs/architecture/three-exposure-migration.md` (1477 lines)  
**Estimated Effort**: 4 weeks aggressive  
**Testing Impact**: ~25 GraphicsManager tests rewritten, ~40 integration tests updated

## 🎯 Objectives

1. **Remove GraphicsManager**: Eliminate 781-line monolith with mixed concerns
2. **Direct Three.js Access**: Expose full Three.js API to plugins via version-controlled shim
3. **Service Architecture**: Build focused services (registry, materials, instancing, effects, etc.)
4. **Headless Safety**: Deferred DOM binding, injectable canvas, NullRenderer support
5. **Performance**: O(1) lookups, instancing, geometry pooling, zero-copy updates
6. **Determinism**: Explicit material policies (opt-in palette vs neutral)

## 🚫 Non-Goals

- ❌ Maintain backward compatibility (clean break)
- ❌ Create compatibility layer (perpetuates technical debt)
- ❌ Support old GraphicsManager API alongside new system
- ❌ Gradual migration (all-at-once is cleaner)

## 📊 Current System Analysis

### Files to Remove (7 files, ~1000 lines)
```
src/core/GraphicsManager.ts (781 lines)
src/core/createGraphicsManager.ts
src/core/RenderingHost.ts (130 lines)
src/interfaces/IGraphicsManager.ts
src/interfaces/IRenderingHost.ts
src/interfaces/IHighlighting.ts
src/core/VisualEffectsSystem.ts
```

### Plugins Requiring Rewrites (3 plugins)
```
src/plugins/rigid-body-simulation/rendering/RigidBodyRenderer.ts (145 lines)
src/plugins/rigid-body-simulation/rendering/VelocityVectorRenderer.ts (76 lines)
src/plugins/solar-system-simulation/rendering/SolarSystemRenderer.ts (~200 lines)
src/plugins/solar-system-simulation/rendering/MaterialManager.ts (226 lines)
src/plugins/solar-system-simulation/rendering/LightingManager.ts (~100 lines)
```

### Integration Points (4 files)
```
src/studio/Studio.ts (363 lines) - GraphicsManager constructor → RenderingContext
src/studio/RenderOrchestrator.ts - IRenderer.update() signature changes
src/plugins/PluginRegistry.ts - CoreServiceBag changes
src/interfaces/IRenderer.ts - New signature
```

---

## 🗺️ Implementation Phases

### **Phase 1: Foundation (Week 1) 🏗️**
**Goal**: Core infrastructure with zero DOM dependency, headless-safe

#### Phase 1.A: Three.js Shim & NullRenderer
- [ ] Create `src/rendering/three/index.ts` (version-controlled Three.js re-exports)
- [ ] Create `src/rendering/NullRenderer.ts` (headless renderer mock)
- [ ] Create `src/rendering/types.ts` (shared interfaces)
- [ ] Add tests: `test/rendering/three/shim.test.ts`
- [ ] Add tests: `test/rendering/NullRenderer.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test for Three.js shim exports
- [ ] Write failing test for NullRenderer headless behavior
- [ ] Implement minimal shim
- [ ] Implement NullRenderer
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-1a-foundation.md`

**Success Criteria**:
- ✅ Three.js imported only through `@rendering/three`
- ✅ NullRenderer passes headless tests (no window/document access)
- ✅ All existing tests still pass

---

#### Phase 1.B: RenderingContext Core
- [ ] Create `src/rendering/RenderingContext.ts` (central hub, no GraphicsManager dependency)
- [ ] Create `src/rendering/RenderingContextOptions.ts` (configuration interface)
- [ ] Create `src/rendering/createRenderingContext.ts` (factory with deferred mounting)
- [ ] Add tests: `test/rendering/RenderingContext.test.ts` (headless construction)
- [ ] Add tests: `test/rendering/RenderingContext.mount.test.ts` (DOM mounting)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: headless context creation (no DOM)
- [ ] Write failing test: deferred mount with injected canvas
- [ ] Write failing test: NullRenderer auto-selection when `headless: true`
- [ ] Implement RenderingContext with deferred initialization
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-1b-context.md`

**Success Criteria**:
- ✅ Context constructs without window/document access
- ✅ Optional canvas injection works
- ✅ NullRenderer selected in headless mode
- ✅ Scene, camera, renderer initialized but not mounted

---

#### Phase 1.C: FrameLoopManager
- [ ] Create `src/rendering/FrameLoopManager.ts` (multiple independent loops)
- [ ] Create `src/rendering/FrameLoop.ts` (individual loop with pause/resume/timescale)
- [ ] Add tests: `test/rendering/FrameLoopManager.test.ts` (multi-loop, fixed-step, metrics)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: create multiple independent loops
- [ ] Write failing test: fixed-step physics loop (16.67ms)
- [ ] Write failing test: adaptive rendering loop with FPS target
- [ ] Write failing test: pause/resume/timescale controls
- [ ] Write failing test: frame metrics (fps, frameTime, droppedFrames)
- [ ] Implement FrameLoopManager
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-1c-loops.md`

**Success Criteria**:
- ✅ Multiple loops run independently
- ✅ Fixed-step loop maintains 60Hz consistency
- ✅ Pause/resume/timescale work per-loop
- ✅ Metrics exposed for debugging

---

#### Phase 1.D: ObjectRegistry (O(1) Lookups)
- [ ] Create `src/rendering/ObjectRegistry.ts` (Map-based with tags, lifecycle events)
- [ ] Create `src/rendering/RegistryHandle.ts` (CRUD interface)
- [ ] Add tests: `test/rendering/ObjectRegistry.test.ts` (O(1) operations, queries, disposal)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: O(1) get() by id
- [ ] Write failing test: tag-based query (getByTag)
- [ ] Write failing test: lifecycle events (added/removed)
- [ ] Write failing test: bulk operations (clear, removeByTag)
- [ ] Write failing test: automatic disposal (geometry+material cleanup)
- [ ] Implement ObjectRegistry with Map storage
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-1d-registry.md`

**Success Criteria**:
- ✅ get() is O(1) vs O(n) scene scan
- ✅ Tags enable efficient batch queries
- ✅ Events fire on add/remove
- ✅ dispose() prevents memory leaks

---

### **Phase 2: Service Layer (Week 2) ⚙️**
**Goal**: Single-responsibility services replacing GraphicsManager logic

#### Phase 2.A: MaterialPolicyManager
- [ ] Create `src/rendering/MaterialPolicyManager.ts` (strategy pattern for material creation)
- [ ] Create `src/rendering/policies/MaterialPolicy.ts` (interface)
- [ ] Create `src/rendering/policies/DeterministicPalettePolicy.ts` (port GraphicsManager logic)
- [ ] Create `src/rendering/policies/NeutralPolicy.ts` (port neutral appearance)
- [ ] Add tests: `test/rendering/MaterialPolicyManager.test.ts`
- [ ] Add tests: `test/rendering/policies/DeterministicPalettePolicy.test.ts` (determinism validation)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: deterministic color assignment (same id → same color)
- [ ] Write failing test: neutral policy (all objects gray)
- [ ] Write failing test: scoped policy (plugin-specific override)
- [ ] Write failing test: global policy switch
- [ ] Port existing deterministic palette logic from GraphicsManager
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2a-materials.md`

**Success Criteria**:
- ✅ Deterministic palette preserves existing behavior
- ✅ Neutral policy works as opt-in
- ✅ Plugins can define custom policies
- ✅ Policy switching updates existing materials

---

#### Phase 2.B: GeometryPoolManager
- [ ] Create `src/rendering/GeometryPoolManager.ts` (geometry reuse + disposal)
- [ ] Add tests: `test/rendering/GeometryPoolManager.test.ts` (acquire/release, pool stats)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: acquire box geometry from pool
- [ ] Write failing test: release returns to pool for reuse
- [ ] Write failing test: custom geometry factory registration
- [ ] Write failing test: auto-dispose unused geometries after threshold
- [ ] Implement GeometryPoolManager
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2b-geometry.md`

**Success Criteria**:
- ✅ Geometries reused instead of recreated
- ✅ Memory leaks prevented via auto-disposal
- ✅ Custom factories supported

---

#### Phase 2.C: InstancingService
- [ ] Create `src/rendering/InstancingService.ts` (InstancedMesh batching)
- [ ] Add tests: `test/rendering/InstancingService.test.ts` (batch creation, transform updates)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: batch 1000 identical cubes into single InstancedMesh
- [ ] Write failing test: update individual instance transforms
- [ ] Write failing test: add/remove instances dynamically
- [ ] Implement InstancingService
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2c-instancing.md`

**Success Criteria**:
- ✅ 1000+ instances render with single draw call
- ✅ Transform updates are zero-copy
- ✅ Dynamic add/remove supported

---

#### Phase 2.D: InfrastructureService
- [ ] Create `src/rendering/InfrastructureService.ts` (lights, grid, fog, axes)
- [ ] Port logic from GraphicsManager.setupLighting() and ensureInfrastructure()
- [ ] Add tests: `test/rendering/InfrastructureService.test.ts` (mode switching, light configs)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: studio-default mode (lights + grid)
- [ ] Write failing test: minimal mode (grid only)
- [ ] Write failing test: none mode (empty scene)
- [ ] Write failing test: light configuration (directional, ambient, point)
- [ ] Port GraphicsManager infrastructure logic
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2d-infrastructure.md`

**Success Criteria**:
- ✅ Three modes work (studio-default, minimal, none)
- ✅ Light configs preserved from GraphicsManager
- ✅ Headless-safe (no DOM access)

---

#### Phase 2.E: VisualEffectsBus & SelectionService
- [ ] Create `src/rendering/VisualEffectsBus.ts` (generic effect events)
- [ ] Create `src/rendering/SelectionService.ts` (highlight with material caching)
- [ ] Add tests: `test/rendering/VisualEffectsBus.test.ts` (collision flash, particles)
- [ ] Add tests: `test/rendering/SelectionService.test.ts` (highlight/restore, cache validation)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: collision flash event triggers visual effect
- [ ] Write failing test: highlight object (material swap)
- [ ] Write failing test: restore original material from cache
- [ ] Write failing test: cache invalidation on material change
- [ ] Port GraphicsManager highlight logic
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2e-effects.md`

**Success Criteria**:
- ✅ Effects triggered via event bus
- ✅ Highlight preserves original material
- ✅ Restore works correctly

---

#### Phase 2.F: CameraControlsService & DisposalCoordinator
- [ ] Create `src/rendering/CameraControlsService.ts` (OrbitControls wrapper)
- [ ] Create `src/rendering/DisposalCoordinator.ts` (automatic cleanup)
- [ ] Add tests: `test/rendering/CameraControlsService.test.ts`
- [ ] Add tests: `test/rendering/DisposalCoordinator.test.ts` (cleanup on context dispose)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: OrbitControls initialization
- [ ] Write failing test: control enable/disable
- [ ] Write failing test: disposal coordinator tracks resources
- [ ] Write failing test: dispose() cleans up all tracked resources
- [ ] Implement services
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-2f-controls-disposal.md`

**Success Criteria**:
- ✅ Controls work as before
- ✅ Disposal prevents memory leaks
- ✅ All resources cleaned up on context dispose

---

### **Phase 3: Integration (Week 3) 🔗**
**Goal**: Wire RenderingContext into Studio and plugin system

#### Phase 3.A: Update Studio & PluginRegistry
- [ ] Update `src/interfaces/IStudio.ts` (remove `graphics: IGraphicsManager`, add `rendering: RenderingContext`)
- [ ] Update `src/studio/Studio.ts` constructor (build RenderingContext instead of GraphicsManager)
- [ ] Update `src/plugins/PluginRegistry.ts` (provide `renderingContext` in CoreServiceBag)
- [ ] Update `src/studio/RenderOrchestrator.ts` (accept RenderingContext, delegate to plugins)
- [ ] Add tests: `test/studio/Studio.rendering-context.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: Studio constructs with RenderingContext
- [ ] Write failing test: CoreServiceBag contains renderingContext
- [ ] Write failing test: RenderOrchestrator uses context instead of GraphicsManager
- [ ] Update Studio.ts constructor
- [ ] Update PluginRegistry CoreServiceBag
- [ ] Update RenderOrchestrator
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-3a-integration.md`

**Success Criteria**:
- ✅ Studio builds without GraphicsManager
- ✅ Plugins receive RenderingContext
- ✅ RenderOrchestrator delegates correctly

---

#### Phase 3.B: Update IRenderer Interface
- [ ] Update `src/interfaces/IRenderer.ts` (new signature: `update(ctx: RenderingContext, deltaTime: number)`)
- [ ] Update all existing renderers to match new signature (stub implementations)
- [ ] Add tests: `test/interfaces/IRenderer.signature.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: IRenderer.update() signature matches new design
- [ ] Update IRenderer interface
- [ ] Update stub implementations in all plugins
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-3b-renderer-interface.md`

**Success Criteria**:
- ✅ IRenderer interface updated
- ✅ All existing renderers compile (even if not functional)
- ✅ Type safety maintained

---

### **Phase 4: Plugin Rewrites (Week 3-4) 🔌**
**Goal**: Rewrite plugin renderers to use RenderingContext directly

#### Phase 4.A: RigidBodyRenderer Rewrite
- [ ] Rewrite `src/plugins/rigid-body-simulation/rendering/RigidBodyRenderer.ts` (use ctx.registry, ctx.materials, ctx.geometry)
- [ ] Remove GraphicsManager dependency
- [ ] Add tests: `test/plugins/rigid-body-simulation/rendering/RigidBodyRenderer.test.ts` (full rewrite)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: renderer creates meshes using ctx.registry
- [ ] Write failing test: material policy applied via ctx.materials
- [ ] Write failing test: geometry acquired from ctx.geometry pool
- [ ] Write failing test: transform updates via registry handle
- [ ] Rewrite RigidBodyRenderer
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-4a-rigid-body-renderer.md`

**Success Criteria**:
- ✅ No GraphicsManager references
- ✅ Direct Three.js usage
- ✅ O(1) registry lookups
- ✅ Material policy respected

---

#### Phase 4.B: VelocityVectorRenderer Rewrite
- [ ] Rewrite `src/plugins/rigid-body-simulation/rendering/VelocityVectorRenderer.ts` (use ctx.registry for Line objects)
- [ ] Add tests: `test/plugins/rigid-body-simulation/rendering/VelocityVectorRenderer.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: Line objects registered in ctx.registry
- [ ] Write failing test: lifecycle tracked via registry
- [ ] Rewrite VelocityVectorRenderer
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-4b-velocity-renderer.md`

**Success Criteria**:
- ✅ Line objects in registry
- ✅ Automatic cleanup on disposal

---

#### Phase 4.C: SolarSystemRenderer Rewrite
- [ ] Rewrite `src/plugins/solar-system-simulation/rendering/SolarSystemRenderer.ts` (use ctx.materials with custom policy)
- [ ] Rewrite `src/plugins/solar-system-simulation/rendering/MaterialManager.ts` (integrate with MaterialPolicyManager)
- [ ] Rewrite `src/plugins/solar-system-simulation/rendering/LightingManager.ts` (use ctx.infrastructure)
- [ ] Add tests: `test/plugins/solar-system-simulation/rendering/SolarSystemRenderer.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: custom material policy for celestial bodies
- [ ] Write failing test: stellar vs planetary material configs
- [ ] Write failing test: dynamic lighting via ctx.infrastructure
- [ ] Rewrite SolarSystemRenderer, MaterialManager, LightingManager
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-4c-solar-system-renderer.md`

**Success Criteria**:
- ✅ Custom material policy applied
- ✅ Stellar emissive materials work
- ✅ Dynamic lighting integrated

---

### **Phase 5: Test Infrastructure (Week 4) 🧪**
**Goal**: Comprehensive test coverage and headless testing

#### Phase 5.A: Mock RenderingContext Helper
- [ ] Create `test/helpers/createMockRenderingContext.ts` (headless context factory for tests)
- [ ] Update `test/setup.ts` to mock Three.js classes for headless
- [ ] Add tests: `test/helpers/createMockRenderingContext.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Write failing test: mock context constructs without DOM
- [ ] Write failing test: NullRenderer selected in mock
- [ ] Implement createMockRenderingContext
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-5a-test-helpers.md`

**Success Criteria**:
- ✅ All tests run headless
- ✅ No DOM access in test suite
- ✅ Mock context fully functional

---

#### Phase 5.B: Integration Test Updates
- [ ] Update ~40 integration tests to use RenderingContext
- [ ] Remove GraphicsManager references from all tests
- [ ] Add new integration tests: `test/integration/rendering-context-lifecycle.test.ts`

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Identify all tests referencing GraphicsManager
- [ ] Update each test to use RenderingContext
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-5b-integration-tests.md`

**Success Criteria**:
- ✅ Zero GraphicsManager references in tests
- ✅ All tests pass
- ✅ Coverage maintained or improved

---

### **Phase 6: Cleanup & Documentation (Week 4) 🧹**
**Goal**: Remove old code, update docs, verify quality gates

#### Phase 6.A: Remove GraphicsManager & Related Files
- [ ] Delete `src/core/GraphicsManager.ts`
- [ ] Delete `src/core/createGraphicsManager.ts`
- [ ] Delete `src/core/RenderingHost.ts`
- [ ] Delete `src/interfaces/IGraphicsManager.ts`
- [ ] Delete `src/interfaces/IRenderingHost.ts`
- [ ] Delete `src/interfaces/IHighlighting.ts`
- [ ] Delete `src/core/VisualEffectsSystem.ts`
- [ ] Delete all GraphicsManager tests (~25 files)

**TDD Checklist**:
- [ ] Run `npm run pre-change`
- [ ] Verify no remaining references to deleted files
- [ ] Delete files
- [ ] Verify: `npm run safety-check`
- [ ] Document in `docs/reviews/phase-32-6a-cleanup.md`

**Success Criteria**:
- ✅ All old files removed
- ✅ No compilation errors
- ✅ All tests pass

---

#### Phase 6.B: Update Documentation
- [ ] Update `README.md` (new architecture, RenderingContext usage)
- [ ] Update `docs/PROJECT_V2_BLUEPRINT.md` (new rendering system)
- [ ] Create `docs/architecture/rendering-context-guide.md` (developer guide)
- [ ] Create `docs/migration/v2-to-v3-migration-guide.md` (upgrade instructions)
- [ ] Update all plugin docs with new APIs

**TDD Checklist**:
- [ ] Review all documentation files
- [ ] Update architecture diagrams
- [ ] Add migration examples
- [ ] Verify: documentation completeness
- [ ] Document in `docs/reviews/phase-32-6b-documentation.md`

**Success Criteria**:
- ✅ All docs updated
- ✅ Migration guide complete
- ✅ Developer guide comprehensive

---

#### Phase 6.C: Final Quality Gates
- [ ] Run full test suite: `npm test`
- [ ] Run build: `npm run build`
- [ ] Run lint: `npm run lint`
- [ ] Run type coverage: `npm run type-coverage`
- [ ] Run duplication check: `npm run duplication-gate`
- [ ] Run architecture validation: `npm run architecture-check`
- [ ] Verify coverage >= baseline: `npm run coverage-guard`

**TDD Checklist**:
- [ ] Verify: `npm run safety-check` (all gates pass)
- [ ] Create final review: `docs/reviews/phase-32-final-review.md`
- [ ] Commit: `npm run safe-commit`

**Success Criteria**:
- ✅ All quality gates pass
- ✅ Test coverage >= baseline
- ✅ Zero duplication increase
- ✅ Architecture rules satisfied
- ✅ Type coverage >= baseline

---

## 📝 Protocol Compliance Checklist

### Before Starting
- [ ] Read `docs/architecture/three-exposure-migration.md` (full design)
- [ ] Read `docs/protocols/tdd-protocol.md` (TDD process)
- [ ] Read `docs/protocols/development-protocol.md` (workflow)
- [ ] Read `docs/protocols/change-safety.md` (safety checks)
- [ ] Run: `npm run pre-change` (safety check)
- [ ] Create branch: `git checkout -b three-exposure-v3`

### During Each Phase
- [ ] **Always**: Run `npm run pre-change` before starting
- [ ] **Always**: Write failing test first (RED)
- [ ] **Always**: Write minimal code to pass (GREEN)
- [ ] **Always**: Refactor while keeping tests green (REFACTOR)
- [ ] **Always**: Run `npm run safety-check` after changes
- [ ] **Always**: Document in phase-specific review file
- [ ] **Always**: Commit with `npm run safe-commit`

### After Each Phase
- [ ] All tests pass: `npm test`
- [ ] Build succeeds: `npm run build`
- [ ] Quality gates pass: `npm run safety-check`
- [ ] Review file created in `docs/reviews/`
- [ ] Changes committed with safety validation

### Final Checklist
- [ ] All 7 old files removed
- [ ] All 3 plugins rewritten
- [ ] All ~65 tests updated or rewritten
- [ ] All documentation updated
- [ ] Migration guide created
- [ ] All quality gates pass
- [ ] Coverage >= baseline
- [ ] Zero new duplication
- [ ] Create PR with comprehensive review

---

## 🔄 Rollback Strategy

### Rollback Points (Git Tags)
- `phase-32-1-foundation` - Core infrastructure
- `phase-32-2-services` - Service layer
- `phase-32-3-integration` - Studio integration
- `phase-32-4-plugins` - Plugin rewrites
- `phase-32-5-tests` - Test infrastructure
- `phase-32-6-cleanup` - Final cleanup

### Rollback Procedure
```bash
# Identify last good tag
git tag -l "phase-32-*"

# Rollback to specific phase
git checkout phase-32-3-integration

# Create recovery branch
git checkout -b recovery-from-phase-3

# Resume from that point
```

### Emergency Rollback
```bash
# Return to pre-migration state
git checkout flexiable-desgin
git branch -D three-exposure-v3
```

---

## 📊 Success Metrics

### Code Quality
- [ ] Test coverage >= 80% (current baseline)
- [ ] Zero new duplication violations
- [ ] Type coverage >= 95%
- [ ] All architecture rules pass
- [ ] Zero lint errors

### Performance
- [ ] O(1) object lookups (vs O(n) before)
- [ ] Instancing reduces draw calls by >90% for homogeneous objects
- [ ] Geometry pooling reduces allocations by >80%
- [ ] Frame time <= current baseline

### Functionality
- [ ] All plugins render correctly
- [ ] Headless tests pass (no DOM access)
- [ ] Highlight/selection works
- [ ] Infrastructure modes work (studio-default, minimal, none)
- [ ] Material policies work (deterministic, neutral, custom)

### Documentation
- [ ] Migration guide complete
- [ ] Developer guide comprehensive
- [ ] All APIs documented
- [ ] Architecture diagrams updated

---

## 🚨 Risk Mitigation

### High Risk Items
1. **Complete API surface change**: Mitigate via comprehensive test suite and incremental phases
2. **Plugin compatibility break**: Mitigate via clear migration guide and example rewrites
3. **Test churn (~65 files)**: Mitigate via test helpers and systematic approach
4. **Performance regression**: Mitigate via baseline measurements and profiling

### Validation Strategy
- [ ] Run existing test suite at each phase (early detection)
- [ ] Create migration guide alongside implementation (continuous validation)
- [ ] Manual smoke tests after each phase (visual verification)
- [ ] Performance benchmarks before/after (regression detection)

---

## 📚 References

### Design Documents
- `docs/architecture/three-exposure-migration.md` (1477 lines, complete spec)
- `docs/architecture/graphics-manager-deep-dive-20251007.md` (current system analysis)

### Protocol Documents
- `docs/protocols/tdd-protocol.md` (test-first workflow)
- `docs/protocols/development-protocol.md` (mandatory workflow)
- `docs/protocols/change-safety.md` (pre-change analysis)
- `docs/protocols/rollback-strategy.md` (emergency recovery)

### Related Tasks
- Task 31: Plugin-owned Appearance and Lighting (foundation for material policies)
- Task 29: Rendering System Gap Analysis (identified current pain points)

---

## ✅ Definition of Done

- [ ] All 6 phases completed
- [ ] All checkboxes in all phases marked complete
- [ ] GraphicsManager and 6 related files deleted
- [ ] 3 plugins rewritten and functional
- [ ] ~65 tests updated/rewritten and passing
- [ ] All quality gates pass (build, test, lint, coverage, duplication, architecture)
- [ ] Documentation updated (README, blueprint, architecture guide, migration guide)
- [ ] Phase review files created for all phases
- [ ] Final review file created
- [ ] PR created with comprehensive summary
- [ ] Code review completed
- [ ] Merge to main branch
- [ ] Tag release as v3.0.0

---

**Next Steps**: 
1. Review this task breakdown
2. Run `npm run pre-change` 
3. Create branch `three-exposure-v3`
4. Start Phase 1.A (Three.js Shim & NullRenderer)
