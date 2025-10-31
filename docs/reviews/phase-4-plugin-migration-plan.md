# Phase 4: Plugin Migration - Implementation Plan

**Date**: 2025-10-31  
**Branch**: `flexible-design-4`  
**Goal**: Migrate plugins from GraphicsManager to RenderingContext services

---

## 📊 Current State Assessment

### Plugins to Migrate (3 main renderers)

1. **RigidBodyRenderer** (`src/plugins/rigid-body/RigidBodyRenderer.ts` - 139 lines)
   - Current: Uses `GraphicsManager.addMesh()`, `updateMesh()`, `removeMesh()`
   - Target: Use `GeometryPoolManager`, `MaterialPolicyManager`, `ObjectRegistry`
   
2. **VelocityVectorRenderer** (`src/plugins/rigid-body/VelocityVectorRenderer.ts` - 76 lines)
   - Current: Uses `GraphicsManager` for arrow rendering
   - Target: Use `ObjectRegistry` + direct Three.js

3. **Solar System Plugins**:
   - `MaterialManager.ts` (226 lines) → Use `MaterialPolicyManager`
   - `LightingManager.ts` (~100 lines) → Use `InfrastructureService`
   - `SolarSystemRenderer.ts` (~200 lines) → Use `RenderingContext` services

---

## 🎯 Implementation Strategy

### Phase 4.A: Extend CoreServiceBag
- [ ] Add `renderingContext?: RenderingContext` to `ICoreServiceBag`
- [ ] Update `PluginRegistry` to populate `renderingContext` from Studio
- [ ] Write tests verifying plugins receive RenderingContext

### Phase 4.B: RigidBodyRenderer Migration
- [ ] Write failing tests for service-mode rendering
- [ ] Update constructor to accept optional `RenderingContext`
- [ ] Delegate mesh operations to services when RenderingContext available
- [ ] Keep GraphicsManager fallback for backward compatibility
- [ ] Verify all 34 rigid-body tests still pass

### Phase 4.C: VelocityVectorRenderer Migration
- [ ] Similar dual-mode approach as RigidBodyRenderer
- [ ] Use `ObjectRegistry` for object management
- [ ] Direct Three.js for arrow geometry

### Phase 4.D: Solar System Migration
- [ ] MaterialManager → MaterialPolicyManager
- [ ] LightingManager → InfrastructureService
- [ ] Update all solar system tests

### Phase 4.E: Cleanup & Documentation
- [ ] Update all plugin documentation
- [ ] Run full test suite (expect 1,184+ passing)
- [ ] Create migration guide for future plugins

---

## 🔧 Technical Approach

### Dual-Mode Pattern (Same as GraphicsManager)

```typescript
// Example: RigidBodyRenderer dual-mode
export class RigidBodyRenderer implements IRenderer {
  private renderingContext?: RenderingContext;
  private graphicsManager?: GraphicsManager;

  constructor(deps: {
    graphicsManager?: GraphicsManager;
    renderingContext?: RenderingContext;
    world: ECSWorld;
  }) {
    this.renderingContext = deps.renderingContext;
    this.graphicsManager = deps.graphicsManager;
    this.world = deps.world;
  }

  update(scene: THREE.Scene, deltaTime: number): void {
    // Service mode (preferred)
    if (this.renderingContext) {
      this.updateWithServices(scene, deltaTime);
    } 
    // Legacy mode (fallback)
    else if (this.graphicsManager) {
      this.updateLegacy(scene, deltaTime);
    }
  }

  private updateWithServices(scene: THREE.Scene, deltaTime: number): void {
    const entities = this.world.getEntities();
    for (const entity of entities) {
      // Use RenderingContext services
      const registry = this.renderingContext.objectRegistry;
      const geometryPool = this.renderingContext.geometryPool;
      const materialPolicy = this.renderingContext.materialPolicy;
      
      if (!registry.has(entity.id)) {
        // Create mesh using services
        const geometry = geometryPool.acquire('cube');
        const material = materialPolicy.assign(entity.id);
        const mesh = new THREE.Mesh(geometry, material);
        registry.create(entity.id, mesh, { tags: ['rigid-body'] });
        scene.add(mesh);
      }
      
      // Update position/rotation
      const handle = registry.get(entity.id);
      if (handle) {
        const position = entity.getComponent(Position);
        const rotation = entity.getComponent(Rotation);
        handle.object.position.set(position.x, position.y, position.z);
        handle.object.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    }
  }

  private updateLegacy(scene: THREE.Scene, deltaTime: number): void {
    // Existing GraphicsManager code (unchanged)
    const entities = this.world.getEntities();
    for (const entity of entities) {
      if (!this.created.has(entity.id)) {
        this.graphicsManager.addMesh(...);
        this.created.add(entity.id);
      } else {
        this.graphicsManager.updateMesh(...);
      }
    }
  }
}
```

### Benefits of Dual-Mode Approach
1. ✅ **Zero Breaking Changes**: Existing tests continue working
2. ✅ **Incremental Migration**: Can test service mode independently
3. ✅ **Easy Rollback**: Can revert to GraphicsManager if issues arise
4. ✅ **Clear Upgrade Path**: Service mode becomes default in v3.0.0

---

## 📝 Success Criteria

- ✅ All 1,184+ tests pass
- ✅ Plugins work in both legacy and service modes
- ✅ No performance regression
- ✅ Clear documentation for plugin authors
- ✅ Commit history shows TDD approach (red → green → refactor)

---

## 🚫 Non-Goals (Deferred to v3.0.0)

- ❌ Remove GraphicsManager support from plugins
- ❌ Break backward compatibility
- ❌ Remove legacy mode entirely

---

## Next Action

Start with **Phase 4.A**: Extend CoreServiceBag with RenderingContext
