# Phase 5 Cleanup - Breakage Analysis & Solution Design

**Date**: November 1, 2025  
**Branch**: `phase-5-cleanup`  
**Status**: 🔴 BROKEN - Systematic analysis required

---

## 🚨 Reported Issues

1. **Scene not resetting** when switching between simulations (rigid-body ↔ solar-system)
2. **Objects appear 2D** instead of 3D (flat, no depth/lighting)

---

## 🔍 Root Cause Analysis

### What Changed in Phase 5?

Phase 5 removed **dual-mode code** from renderers:

```diff
// BEFORE Phase 5 (dual-mode)
- private readonly _renderingContext: RenderingContext | undefined;
- private readonly _graphicsManager: GraphicsManager | undefined;
- private created: Set<string> = new Set();  // Legacy tracking

constructor(
-  renderingContextOrGraphicsManager: RenderingContext | GraphicsManager,
+  renderingContext: RenderingContext,
   private world: ECSWorld
) {
-  // Type detection logic
-  if ("registry" in renderingContextOrGraphicsManager) {
-    this._renderingContext = renderingContextOrGraphicsManager;
-  } else {
-    this._graphicsManager = renderingContextOrGraphicsManager;
-  }
}

update(scene: Scene, deltaTime: number): void {
-  if (this._renderingContext) {
-    this._updateServiceMode(scene, deltaTime);
-  } else if (this._graphicsManager) {
-    this._updateLegacyMode(scene, deltaTime);  // ❌ REMOVED
-  }
+  // Direct service mode implementation
}
```

**Code Removed**:
- `_graphicsManager` field (legacy path)
- `created` Set (legacy tracking)
- `_updateLegacyMode()` method (~90 lines in RigidBodyRenderer)
- Dual-mode constructor logic
- Legacy cleanup paths

**Code Kept**:
- Service mode implementation using RenderingContext
- ObjectRegistry-based tracking via `handles` Map
- Material policy integration

---

## 🐛 Issue #1: Scene Not Resetting When Switching Plugins

### Current Behavior

When user switches from rigid-body → solar-system (or vice versa):
- Previous simulation's objects remain visible
- New simulation objects are added on top
- Scene becomes cluttered with mixed objects

### Why It Worked Before

**Phase 4 (Dual-Mode)**: Each renderer had its own cleanup:
```typescript
// Legacy mode cleanup in _updateLegacyMode()
private _updateLegacyMode(scene: Scene, deltaTime: number): void {
  const entityIds = new Set(entities.map(e => e.id));
  
  // Remove meshes for deleted entities
  for (const id of this.created) {
    if (!entityIds.has(id)) {
      this._graphicsManager.removeMesh(id);  // ✅ Cleaned up
      this.created.delete(id);
    }
  }
}
```

### Why It Broke in Phase 5

**Phase 5 (Service-Only)**: 
1. ❌ **No plugin deactivation cleanup**: `setActive(false)` doesn't clear renderer's handles
2. ❌ **No scene reset on switch**: `plugin-changed` event doesn't call `studio.resetScene()`
3. ❌ **RigidBodyPlugin missing `setActive()`**: Doesn't implement activation protocol
4. ❌ **ObjectRegistry persists**: Handles remain in Map after plugin switch

### Evidence

```typescript
// eventWiring.ts - Plugin switch handler
bus.subscribe("plugin-changed", ({ pluginName }) => {
  if (currentActive?.setActive) {
    currentActive.setActive(false);  // ⚠️ Calls but doesn't clear scene
  }
  
  if (target?.setActive) {
    target.setActive(true);  // ⚠️ Doesn't clear old plugin's objects
  }
  // ❌ MISSING: studio.resetScene()
});

// SolarSystemPlugin.ts
public setActive(active: boolean): void {
  this.logger.info?.(`SolarSystemPlugin: setActive(${active}) called`);
  // ❌ MISSING: Clear renderer handles
  // ❌ MISSING: Remove entities from world
}

// RigidBodyPlugin.ts
// ❌ MISSING: No setActive() method at all!
```

---

## 🐛 Issue #2: Objects Appear 2D (Flat/No Lighting)

### Current Behavior

Objects render as flat colored shapes without:
- Shadows
- Depth perception
- Lighting response
- 3D appearance

### Hypothesis #1: Wrong Material Type

**Investigation needed**:
```typescript
// Check what material is being created
// DeterministicPalettePolicy.ts creates materials but which kind?

// Default might be MeshBasicMaterial (no lighting)
material = new THREE.MeshBasicMaterial({ color });  // ❌ Flat, no lighting

// Should use lit material:
material = new THREE.MeshLambertMaterial({ color });  // ✅ Responds to light
```

### Hypothesis #2: Missing Lights

**Investigation needed**:
```typescript
// Check if lights are in scene
scene.children.filter(c => c.type.includes('Light'))

// DynamicLightingRenderer might not be active
// Or lights not being added to scene properly
```

### Why It Might Have Worked Before

**Phase 4**: GraphicsManager's `addMesh()` might have:
- Set different default materials
- Added lights automatically
- Applied different material policy

---

## 🎯 Systematic Solution Design

### Design Principles

1. **Separation of Concerns**
   - Plugins manage entity lifecycle
   - Renderers manage visual representation
   - Studio orchestrates plugin switches

2. **Explicit Lifecycle**
   - Activation: Setup resources
   - Deactivation: Cleanup resources
   - Switching: Proper handoff

3. **Resource Ownership**
   - Plugin owns entities (in ECS World)
   - Renderer owns visuals (in Scene + Registry)
   - Clear ownership → clear cleanup

---

## 📋 Solution: Plugin Lifecycle Protocol

### Step 1: Define IActivatable Interface

```typescript
// src/interfaces/IActivatable.ts
export interface IActivatable {
  /**
   * Called when plugin becomes active.
   * Should initialize resources and prepare for rendering.
   */
  setActive(active: boolean): void;
  
  /**
   * Check if plugin is currently active.
   */
  isActive(): boolean;
}
```

### Step 2: Implement Proper setActive() in Plugins

```typescript
// src/plugins/rigid-body/index.ts
export class RigidBodyPlugin implements ISimulationPlugin, IActivatable {
  private active = false;
  
  public setActive(active: boolean): void {
    if (this.active === active) return; // Idempotent
    
    this.active = active;
    
    if (!active) {
      // Deactivation: Clear all resources
      this.cleanup();
    }
  }
  
  public isActive(): boolean {
    return this.active;
  }
  
  private cleanup(): void {
    // Clear renderer's handles
    if (this.rbRenderer) {
      this.rbRenderer.clear();
    }
    if (this.velocityRenderer) {
      this.velocityRenderer.clear();
    }
    
    // Clear ECS world entities
    if (this.worldRef) {
      this.worldRef.clear();
    }
    
    this.logger.info?.("RigidBodyPlugin: Cleanup complete");
  }
}
```

### Step 3: Add Studio.resetScene() to Plugin Switching

```typescript
// src/studio/eventWiring.ts
bus.subscribe("plugin-changed", ({ pluginName }) => {
  // ... existing plugin switching logic ...
  
  // ✅ ADD: Reset scene when switching plugins
  try {
    studio.resetScene();  // Clears world + scene
    logger.info?.("PluginActivationBridge: Scene reset for plugin switch");
  } catch (e) {
    logger.warn?.("PluginActivationBridge: Scene reset failed", e);
  }
  
  // ... rest of activation logic ...
});
```

### Step 4: Fix Material/Lighting Issue

```typescript
// Option A: Change default material kind in MaterialPolicy
// DeterministicPalettePolicy.ts
const defaultKind = request.kind ?? "lambert";  // ✅ Instead of "basic"

// Option B: Ensure DynamicLightingRenderer is active
// Check that lights are added to scene properly

// Option C: Verify renderers request correct material
// RigidBodyRenderer should specify material kind in create() call
```

---

## ✅ Validation Strategy

### Tests That Should Catch These Issues

```typescript
// test/integration/PluginSwitching.test.ts (CREATE THIS)
describe("Plugin Switching", () => {
  it("clears scene when switching from rigid-body to solar-system", async () => {
    const studio = new Studio();
    await studio.start();
    
    // Activate rigid-body
    studio.eventBus.publish("plugin-changed", { pluginName: "rigid-body" });
    await studio.buildScene("tower", { rows: 2, blocksPerRow: 2 });
    
    const sceneCountAfterRigidBody = studio.graphics.getScene().children.length;
    expect(sceneCountAfterRigidBody).toBeGreaterThan(0);
    
    // Switch to solar-system
    studio.eventBus.publish("plugin-changed", { pluginName: "solar-system" });
    
    // Scene should be cleared (except lights/camera)
    const sceneCountAfterSwitch = studio.graphics.getScene().children.length;
    expect(sceneCountAfterSwitch).toBeLessThan(sceneCountAfterRigidBody);
  });
  
  it("objects have proper 3D materials with lighting", () => {
    // Check that created meshes use lit materials
    const mesh = createTestMesh();
    expect(mesh.material.type).toMatch(/Lambert|Phong|Standard/);
    expect(mesh.material.type).not.toBe("MeshBasicMaterial");
  });
});
```

---

## 🎯 Implementation Plan

### Phase 5.6: Fix Plugin Lifecycle (URGENT)

**Priority**: 🔴 HIGH - Breaks core functionality

**Tasks**:
1. Add `setActive()` to RigidBodyPlugin with cleanup (~30 min)
2. Enhance `setActive()` in SolarSystemPlugin with cleanup (~15 min)
3. Add `studio.resetScene()` call in plugin switching (~5 min)
4. Create integration test for plugin switching (~20 min)
5. Verify in browser (~10 min)

**Total**: ~1.5 hours

### Phase 5.7: Fix 2D Rendering Issue

**Priority**: 🟡 MEDIUM - Visual quality issue

**Tasks**:
1. Investigate current material being used (~15 min)
2. Check DynamicLightingRenderer status (~10 min)
3. Fix material policy default or renderer requests (~20 min)
4. Create test to verify lit materials (~15 min)
5. Verify in browser (~10 min)

**Total**: ~1 hour

---

## 📊 Success Criteria

- [ ] Switching plugins clears previous simulation objects
- [ ] Objects render with proper 3D appearance (lighting/shadows)
- [ ] Integration test catches plugin switching issues
- [ ] All 57 failing tests pass
- [ ] No regression in existing functionality

---

**Prepared By**: GitHub Copilot  
**Date**: November 1, 2025  
**Status**: Analysis complete - Ready for implementation
