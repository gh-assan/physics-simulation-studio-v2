# GraphicsManager Migration Plan - Phase 3.B

**Date**: 2025-10-31  
**Status**: Planning  
**Goal**: Transform GraphicsManager from monolithic class into thin orchestrator using Phase 2 service layer

## Current State

### GraphicsManager Responsibilities
- Scene, camera, renderer creation & management
- Mesh creation, update, removal (addMesh, updateMesh, removeMesh)
- Material creation & management (appearance policies)
- Geometry creation (cube, sphere, cylinder)
- Lighting management (Phase 31.A API)
- Infrastructure modes (studio-default, minimal, dark, outdoor, none)
- Selection/highlighting
- Collision flash effects
- Render loop coordination
- Camera controls

### Dependencies
**Direct THREE.js Usage**:
- Scene, Camera, Renderer creation
- Geometry creation (BoxGeometry, SphereGeometry, CylinderGeometry)
- Material creation (MeshBasicMaterial, MeshStandardMaterial, MeshLambertMaterial)
- Light creation (DirectionalLight, AmbientLight, PointLight, etc.)
- Mesh creation and management

**Files Using GraphicsManager** (17 files):
- Studio.ts
- RigidBodyRenderer.ts
- VelocityVectorRenderer.ts
- SolarSystemRenderer.ts
- RenderOrchestrator.ts
- VisibilityOrchestrator.ts
- VisualEffectsSystem.ts
- createGraphicsManager.ts
- Multiple test files

### Test Coverage
- GraphicsManager.test.ts (Light, Appearance, Infrastructure, Mesh Observer APIs)
- GraphicsManager.ensureInfrastructure.test.ts
- GraphicsManager.neutral-appearance.test.ts
- GraphicsManager.light-api.test.ts
- GraphicsManager.infrastructure-modes.test.ts
- GraphicsManager.color-determinism.test.ts
- GraphicsManager.physics-static-removal.test.ts

**Total**: ~150+ tests covering GraphicsManager

## Target State

### GraphicsManager as Thin Orchestrator
```typescript
export class GraphicsManager implements IGraphicsManager {
  private renderingContext: RenderingContext;
  
  // Delegate to services:
  // - materials → renderingContext.materials (MaterialPolicyManager)
  // - geometry → renderingContext.geometry (GeometryPoolManager)
  // - lights → renderingContext.infrastructure (InfrastructureService)
  // - selection → renderingContext.selection (SelectionService)
  // - effects → renderingContext.effects (VisualEffectsBus)
  // - meshes → renderingContext.scene + internal Map for tracking
```

## Migration Strategy

### Phase 3.B.1: Add RenderingContext Integration (Non-Breaking)
**Goal**: GraphicsManager can optionally accept RenderingContext

1. Add optional `renderingContext?: RenderingContext` to constructor
2. If provided, use services; otherwise, create internal instances
3. Maintain backward compatibility
4. Add tests for RenderingContext path

**Changes**:
- GraphicsManager constructor: Add `renderingContext?` parameter
- createGraphicsManager.ts: Update to create/inject RenderingContext
- NO changes to external API
- All existing tests continue to pass

**Validation**: All 1147 tests pass

### Phase 3.B.2: Refactor Material Creation
**Goal**: Use MaterialPolicyManager for all material creation

**Methods to Update**:
- `addMesh()` → use renderingContext.materials.create()
- `createPhysicsObject()` → use renderingContext.materials.create()
- Appearance policy → delegate to MaterialPolicyManager
- Material caching → delegate to MaterialPolicyManager

**Changes**:
- Replace direct THREE.Material creation with service calls
- Update appearance policy mapping
- Maintain external API

**Validation**: Material-related tests pass

### Phase 3.B.3: Refactor Geometry Creation
**Goal**: Use GeometryPoolManager for all geometry creation

**Methods to Update**:
- `addMesh()` → use renderingContext.geometry.acquire()
- `createPhysicsObject()` → use renderingContext.geometry.acquire()

**Changes**:
- Replace THREE.BoxGeometry, SphereGeometry, CylinderGeometry with service calls
- Geometry disposal handled by service

**Validation**: Geometry-related tests pass

### Phase 3.B.4: Refactor Lighting
**Goal**: Use InfrastructureService for all lighting

**Methods to Update**:
- `addLight()` → delegate to renderingContext.infrastructure.addLight()
- `removeLight()` → delegate to renderingContext.infrastructure.removeLight()
- `updateLight()` → delegate to renderingContext.infrastructure.updateLight()
- `ensureInfrastructure()` → delegate to renderingContext.infrastructure.setMode()

**Changes**:
- Remove internal lights Map
- Delegate to InfrastructureService

**Validation**: Light API tests pass

### Phase 3.B.5: Refactor Selection & Effects
**Goal**: Use SelectionService and VisualEffectsBus

**Methods to Update**:
- `highlightSelection()` → delegate to renderingContext.selection.select()
- `flashCollision()` → delegate to renderingContext.effects.flashCollision()
- `updateCollisionFlashes()` → delegate to renderingContext.effects.update()

**Changes**:
- Remove internal highlighting logic
- Remove collision flash tracking
- Delegate to services

**Validation**: Selection & effects tests pass

### Phase 3.B.6: Update Studio Integration
**Goal**: Studio creates RenderingContext and passes to GraphicsManager

**Changes**:
- Studio.ts: Create RenderingContext with logger
- Studio.ts: Pass RenderingContext to GraphicsManager
- Update initialization flow

**Validation**: Studio tests pass

### Phase 3.B.7: Cleanup
**Goal**: Remove redundant code, update documentation

**Changes**:
- Remove unused internal state
- Remove direct THREE.js material/geometry creation
- Update JSDoc comments
- Update architecture documentation

**Validation**: All tests pass, no regressions

## Risk Mitigation

### Backward Compatibility
- Keep constructor backward compatible during migration
- Add deprecation warnings for direct GraphicsManager instantiation
- Provide migration guide

### Testing Strategy
- Run tests after each sub-phase
- Maintain 100% test pass rate
- Add integration tests for service delegation

### Rollback Strategy
- Each sub-phase is a separate commit
- Can revert individual commits if issues arise
- Feature flag for service layer usage (optional)

## Success Criteria

- [ ] All 1147+ tests passing
- [ ] GraphicsManager delegates to services for:
  - [ ] Material creation (MaterialPolicyManager)
  - [ ] Geometry creation (GeometryPoolManager)
  - [ ] Lighting (InfrastructureService)
  - [ ] Selection (SelectionService)
  - [ ] Visual effects (VisualEffectsBus)
- [ ] Studio integration complete
- [ ] No direct THREE.js material/geometry creation in GraphicsManager
- [ ] External API unchanged (IGraphicsManager)
- [ ] Code coverage maintained
- [ ] Documentation updated

## Timeline Estimate

- Phase 3.B.1: RenderingContext Integration - 1 session
- Phase 3.B.2: Material Refactor - 1 session
- Phase 3.B.3: Geometry Refactor - 1 session
- Phase 3.B.4: Lighting Refactor - 1 session
- Phase 3.B.5: Selection & Effects - 1 session
- Phase 3.B.6: Studio Integration - 1 session
- Phase 3.B.7: Cleanup - 1 session

**Total**: 7 sessions

## Next Steps

1. Begin Phase 3.B.1: Add RenderingContext integration (non-breaking)
2. Create tests for RenderingContext-powered GraphicsManager
3. Update constructor to accept optional RenderingContext
4. Validate all existing tests still pass
