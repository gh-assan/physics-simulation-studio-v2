# Task 22: Rigid Body Simulation - Cube Duplication Bug Investigation & Fix

**Status:** PLANNED  
**Owner:** AI Assistant  
**Created:** 2025-09-28  
**Protocol:** `assistant-protocol.md` (Strict TDD, micro-commits, no speculative code)

---

## 1. Problem Summary

After building a tower in the rigid body simulation, **two sets of cubes appear**:
1. **First set**: Stays in place, has good colors, appears static
2. **Second set**: Falls under gravity as expected, but lacks colors (appears gray/green)

This creates visual confusion and indicates a fundamental duplication bug in the rendering/graphics pipeline.

---

## 2. Root Cause Analysis

### 2.1 Dual Visual Creation Paths Identified

The investigation revealed **two separate graphics object creation pathways** that both get triggered during tower building:

#### Path 1: Scene Builder Graphics Creation
**Location:** `RigidBodySceneBuilder.buildScene()` (lines 104-120)
```typescript
const creation = _context.ui?.createPhysicsObject?.({...});
try {
  if (creation) {
    _context.graphics?.createPhysicsObject?.(
      creation.id,
      "cube", 
      { x, y, z },
      { width: 1, height: 1, depth: 1 }
    );
  }
}
```

#### Path 2: Renderer Fallback Creation  
**Location:** `RigidBodyRenderer.update()` (lines 29-47)
```typescript
// Fallback: ensure any entities missing meshes are created
for (const entity of entities) {
  if (this.created.has(entity.id)) continue;
  // ... component checks ...
  this.graphicsManager.addMesh(
    entity.id,
    { x: position.x, y: position.y, z: position.z },
    { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
    "cube",
  );
  this.created.add(entity.id);
}
```

### 2.2 Different Graphics Creation Methods

**Key Finding:** The two paths use **different graphics creation methods**:

1. **Scene Builder Path** → `GraphicsManager.createPhysicsObject()`
   - Uses `MeshLambertMaterial` with random colors
   - Sets `castShadow = true` and `receiveShadow = true`
   - Positions mesh at specified coordinates

2. **Renderer Path** → `GraphicsManager.addMesh()`  
   - Uses `MeshBasicMaterial({ color: 0x00ff00 })` (green)
   - No shadow properties
   - Different positioning/material handling

### 2.3 Color Assignment Issue

The **color difference** stems from:
- **Scene Builder cubes**: Get random colors via `getRandomColor()` in `createPhysicsObject()`
- **Renderer cubes**: Get hardcoded green (`0x00ff00`) in `addMesh()`

### 2.4 Physics vs Visual Separation

The **static vs moving behavior** suggests:
- **Scene Builder cubes**: Created as visual-only objects without physics bodies
- **Renderer cubes**: Associated with actual ECS entities that have physics components
- Only the renderer cubes participate in physics simulation

---

## 3. Technical Deep Dive

### 3.1 Scene Building Flow
```
Studio.buildScene("tower") 
  → RigidBodySceneBuilder.buildScene()
    → For each cube position:
      1. _context.ui.createPhysicsObject() [Creates ECS entity]
      2. _context.graphics.createPhysicsObject() [Creates visual mesh]
```

### 3.2 Renderer Update Flow  
```
RenderOrchestrator.render()
  → RigidBodyRenderer.update()
    → For each entity in world:
      1. Check if mesh already created via this.created.has(entity.id)
      2. If not, call graphicsManager.addMesh() [Creates duplicate mesh]
```

### 3.3 ID Collision Analysis
Both paths likely use the **same entity ID** for mesh creation, causing:
- Scene builder creates mesh with ID `"entity-123"` 
- Renderer tries to create mesh with same ID `"entity-123"`
- Both meshes end up in the scene but with different materials/properties

---

## 4. Impact Assessment

### 4.1 Visual Impact
- **User Confusion**: Two sets of cubes create confusing visual feedback
- **Performance**: Duplicate meshes consume unnecessary GPU/memory resources
- **Physics Validation**: Makes it hard to verify if physics is working correctly

### 4.2 Code Quality Impact  
- **Architecture Violation**: Breaks single responsibility - two systems creating visuals
- **Testing Complexity**: Tests may pass on renderer path while scene builder path remains broken
- **Maintenance Risk**: Changes to one path may not be reflected in the other

---

## 5. Proposed Solution Strategy

### 5.1 Primary Fix: Eliminate Dual Creation
**Approach**: Make renderer the **single source of truth** for visual creation

1. **Remove graphics creation from scene builder**
   - Remove `_context.graphics?.createPhysicsObject?.()` call
   - Let scene builder focus solely on ECS entity creation
   - Rely on renderer to create visuals for all entities

2. **Enhance renderer mesh creation**
   - Improve `addMesh()` to use better materials (not hardcoded green)
   - Add color variation logic to renderer
   - Ensure proper shadow/lighting properties

### 5.2 Alternative Fix: Coordinate Creation Paths
**Approach**: Add coordination between scene builder and renderer

1. **Add mesh existence check in scene builder**
   - Check if `GraphicsManager.getMesh(entity.id)` exists before creating  
   - Skip graphics creation if mesh already exists

2. **Add entity existence check in renderer**
   - Skip `addMesh()` if entity was created by scene builder path

### 5.3 Recommended Approach: Primary Fix
The **primary fix** is recommended because:
- **Cleaner Architecture**: Single responsibility principle
- **Easier Testing**: One path to test and maintain  
- **Better Performance**: No duplicate mesh checks needed
- **Consistent Behavior**: All cubes get same visual treatment

---

## 6. Implementation Plan (TDD First)

### Phase 1: Reproduce and Test (RED)
1. **Create failing test** that detects duplicate meshes after `buildScene("tower")`
2. **Add assertion** that verifies only one mesh per entity exists  
3. **Document** expected vs actual mesh count

### Phase 2: Scene Builder Graphics Removal (GREEN)
1. **Remove** `_context.graphics?.createPhysicsObject?.()` calls from scene builder
2. **Run tests** to ensure entities still get created (physics still works)
3. **Verify** renderer creates all visual meshes

### Phase 3: Renderer Enhancement (REFACTOR)  
1. **Improve** `addMesh()` color logic (remove hardcoded green)
2. **Add** random color generation to renderer path
3. **Ensure** shadow/lighting properties match scene builder quality

### Phase 4: Integration Testing
1. **Test** complete tower building flow
2. **Verify** single mesh per entity  
3. **Confirm** physics behavior unchanged
4. **Validate** visual quality maintained

---

## 7. Test Cases Required

### 7.1 Mesh Duplication Detection
```typescript
it("should create only one mesh per entity after building tower", async () => {
  await studio.buildScene("tower", { rows: 2, blocksPerRow: 2 });
  const entities = studio.world.getEntities();
  const meshCount = countMeshesInScene(studio.graphics.getScene());
  expect(meshCount).toBe(entities.length); // 1:1 ratio
});
```

### 7.2 Visual Quality Verification  
```typescript
it("should create cubes with varied colors (not all green)", async () => {
  await studio.buildScene("tower", { rows: 1, blocksPerRow: 3 });
  const meshes = getMeshesFromScene(studio.graphics.getScene());
  const colors = meshes.map(m => m.material.color.getHex());
  expect(new Set(colors).size).toBeGreaterThan(1); // Multiple colors
  expect(colors).not.toContain(0x00ff00); // Not hardcoded green
});
```

### 7.3 Physics Integration
```typescript
it("should maintain physics behavior after fixing duplication", async () => {
  await studio.buildScene("tower", { rows: 1, blocksPerRow: 1 });
  const initialY = getFirstCubeY(studio);
  advanceFrames(studio, 60); // 1 second of physics
  const finalY = getFirstCubeY(studio);
  expect(finalY).toBeLessThan(initialY); // Cube should fall
});
```

---

## 8. Acceptance Criteria

### 8.1 Visual Correctness
- [ ] Only **one visual cube** appears per entity after tower building
- [ ] All cubes have **varied, pleasant colors** (not hardcoded green)
- [ ] Cubes have proper **shadow and lighting** properties
- [ ] No **static ghost cubes** remain in place

### 8.2 Physics Integrity  
- [ ] **Physics simulation** continues to work correctly
- [ ] Cubes **fall under gravity** as expected
- [ ] **Collision detection** and response unchanged
- [ ] **Performance** is maintained or improved

### 8.3 Code Quality
- [ ] **Single creation path** for visual objects
- [ ] **Clean separation** between entity creation and visual rendering
- [ ] **Test coverage** for mesh creation logic
- [ ] **No duplicate mesh creation** code paths

---

## 9. Risk Assessment

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| **Physics Regression** | High | Low | Comprehensive physics tests before/after |
| **Visual Quality Loss** | Medium | Medium | A/B comparison of before/after visuals |
| **Performance Degradation** | Low | Low | Profile mesh creation performance |
| **Test Brittleness** | Medium | High | Focus on behavior tests vs implementation details |

---

## 10. Definition of Done

- [ ] **No duplicate meshes** after `buildScene("tower")` call
- [ ] **All cubes are colored** and participate in physics simulation  
- [ ] **Visual quality** matches or exceeds current best cubes
- [ ] **Test suite passes** with new duplication detection tests
- [ ] **Performance** is maintained (measured via render timing)
- [ ] **Code review** confirms single creation path architecture
- [ ] **Documentation** updated to reflect corrected flow

---

## 11. Files to Modify

### Primary Changes
- `src/plugins/rigid-body/RigidBodySceneBuilder.ts` - Remove graphics creation
- `src/plugins/rigid-body/RigidBodyRenderer.ts` - Enhance mesh creation quality
- `src/core/GraphicsManager.ts` - Potentially improve addMesh() colors

### Test Files  
- `test/plugins/rigid-body/RigidBodySceneBuilder.test.ts` - Add duplication tests
- `test/integration/` - New integration test for visual correctness

### Documentation
- Update architecture docs to clarify single visual creation path
- Add comments explaining renderer as sole visual authority

---

## 12. Next Steps

1. **Run pre-change protocol**: `npm run pre-change`
2. **Create RED test** for mesh duplication detection
3. **Implement fix** by removing scene builder graphics calls  
4. **Enhance renderer** visual quality to match removed path
5. **Validate** complete tower building flow  
6. **Document** the corrected architecture

This task addresses a fundamental architectural issue that impacts user experience and code maintainability. The fix will result in cleaner visual feedback and a more maintainable codebase.
