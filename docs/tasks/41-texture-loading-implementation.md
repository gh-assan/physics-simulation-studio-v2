# Task: Implement Texture Loading for Solar System Renderer

**Status:** Not Started  
**Priority:** Medium  
**Estimated Effort:** 2-3 hours  
**Created:** 2025-11-05  
**Related Files:**
- `src/plugins/solar-system/SolarSystemRenderer.ts`
- `src/plugins/solar-system/rendering/MaterialManager.ts`
- `src/plugins/solar-system/rendering/TextureManager.ts` (exists but not used)

---

## Problem Statement

Currently, `MaterialManager.getTextureUrl()` returns base64-encoded placeholder texture URLs for celestial bodies (Sun, Earth, Mars, Jupiter), but these textures are **never loaded or applied** to the mesh materials. The renderer only sets colors via `setHex()`.

**Current State:**
```typescript
// MaterialManager returns config with textureUrl
const config = this.materialManager.getMaterialConfigFor(celestialBody.name, celestialBody);
mesh.userData.materialConfig = config; // Contains textureUrl

// BUT: textureUrl is stored but never used
// NO: mesh.material.map = loadedTexture
```

---

## Current Implementation Details

### MaterialManager (has texture URLs, not applied)

**File:** `src/plugins/solar-system/rendering/MaterialManager.ts`

**Texture Registry:**
```typescript
private getTextureUrl(bodyName: string): string | undefined {
  const textureRegistry: Record<string, string> = {
    sun: "data:image/png;base64,...",     // 1x1 orange placeholder
    earth: "data:image/png;base64,...",   // 1x1 blue placeholder
    mars: "data:image/png;base64,...",    // 1x1 red placeholder
    jupiter: "data:image/png;base64,...", // 1x1 brown placeholder
  };
  return textureRegistry[bodyName.toLowerCase()];
}
```

**Config Structure:**
```typescript
export interface MaterialConfig {
  color: number;
  emissive?: number;
  emissiveIntensity?: number;
  textureUrl?: string;              // ← Returned but not used
  textureType?: "diffuse" | "emissive" | "normal" | "specular";
}
```

### SolarSystemRenderer (applies colors only)

**File:** `src/plugins/solar-system/SolarSystemRenderer.ts`, lines 60-67

**Current Material Application:**
```typescript
// Apply material config
if (config) {
  const mat = mesh.material as any;
  if (mat.color) mat.color.setHex(config.color);
  if (config.emissive && mat.emissive) {
    mat.emissive.setHex(config.emissive);
    mat.emissiveIntensity = config.emissiveIntensity || 1.0;
  }
  // MISSING: No texture loading/application
}
```

### TextureManager (exists but unused)

**File:** `src/plugins/solar-system/rendering/TextureManager.ts`

This class exists and has texture loading capabilities but is **never instantiated or used** in the renderer.

---

## Requirements

### Functional Requirements

1. **Load textures asynchronously** using Three.js TextureLoader
2. **Apply textures to material.map** for diffuse textures
3. **Apply textures to material.emissiveMap** for emissive textures (stars)
4. **Handle loading states** (loading, loaded, error)
5. **Fallback to colors** if texture loading fails
6. **Support both data URLs and external URLs**
7. **Headless compatibility** - gracefully handle absence of TextureLoader in test environments
8. **Cache loaded textures** to avoid redundant loading

### Non-Functional Requirements

1. **Performance:** Don't block rendering during texture loading
2. **Memory:** Dispose of textures when renderer is disposed
3. **Testing:** All existing 156 tests must continue passing
4. **Backward Compatibility:** Renderer should work with or without textures

---

## Implementation Approach

### Option 1: Integrate TextureManager (Recommended)

Use the existing `TextureManager` class which already has infrastructure for texture loading.

**Steps:**

1. **Instantiate TextureManager in SolarSystemRenderer:**
   ```typescript
   export class SolarSystemRenderer extends BaseRenderer {
     private materialManager: MaterialManager;
     private textureManager: TextureManager; // Add this
     
     constructor(renderingContext: RenderingContext, world: ECSWorld) {
       super(renderingContext, world);
       this.materialManager = new MaterialManager();
       this.textureManager = new TextureManager(); // Initialize
     }
   ```

2. **Load textures asynchronously in createMeshForEntity:**
   ```typescript
   protected createMeshForEntity(entity: Entity): Mesh {
     // ... existing code to create mesh ...
     
     // Apply colors immediately (synchronous)
     if (config) {
       const mat = mesh.material as any;
       if (mat.color) mat.color.setHex(config.color);
       if (config.emissive && mat.emissive) {
         mat.emissive.setHex(config.emissive);
         mat.emissiveIntensity = config.emissiveIntensity || 1.0;
       }
       
       // Load texture asynchronously (new code)
       if (config.textureUrl) {
         this.loadAndApplyTexture(mesh, config);
       }
     }
     
     return mesh;
   }
   ```

3. **Implement texture loading helper:**
   ```typescript
   private async loadAndApplyTexture(mesh: Mesh, config: MaterialConfig): Promise<void> {
     if (!config.textureUrl) return;
     
     try {
       // Use TextureManager or Three.js TextureLoader
       const texture = await this.textureManager.loadTexture(config.textureUrl);
       
       const mat = mesh.material as any;
       if (!mat) return;
       
       // Apply based on texture type
       if (config.textureType === "emissive" && mat.emissiveMap !== undefined) {
         mat.emissiveMap = texture;
       } else if (mat.map !== undefined) {
         mat.map = texture;
       }
       
       mat.needsUpdate = true;
     } catch (error) {
       // Fallback to color-only (already applied)
       console.warn(`Failed to load texture for ${mesh.userData.bodyType}:`, error);
     }
   }
   ```

4. **Dispose textures in clear():**
   ```typescript
   clear(): void {
     super.clear();
     
     for (const lightHandle of this.lightHandles.values()) {
       lightHandle.dispose();
     }
     this.lightHandles.clear();
     this.lightingInitialized.clear();
     
     // Dispose textures
     this.textureManager.dispose();
   }
   
   dispose(): void {
     this.clear();
     this.materialManager.dispose();
     this.textureManager.dispose();
   }
   ```

### Option 2: Direct TextureLoader Integration (Simpler)

Bypass TextureManager and use Three.js TextureLoader directly.

**Steps:**

1. **Import TextureLoader:**
   ```typescript
   import { Mesh, PointLight, Scene, TextureLoader } from "@rendering/three";
   ```

2. **Create loader instance:**
   ```typescript
   export class SolarSystemRenderer extends BaseRenderer {
     private textureLoader = new TextureLoader();
     // ... rest of class
   ```

3. **Load textures:**
   ```typescript
   private loadAndApplyTexture(mesh: Mesh, config: MaterialConfig): void {
     if (!config.textureUrl) return;
     
     this.textureLoader.load(
       config.textureUrl,
       (texture) => {
         const mat = mesh.material as any;
         if (config.textureType === "emissive") {
           mat.emissiveMap = texture;
         } else {
           mat.map = texture;
         }
         mat.needsUpdate = true;
       },
       undefined, // onProgress
       (error) => {
         console.warn(`Texture load failed:`, error);
       }
     );
   }
   ```

---

## Testing Strategy

### Unit Tests to Add/Update

1. **Test texture loading success:**
   ```typescript
   it("should load and apply diffuse textures for planets", async () => {
     // Mock TextureLoader
     // Verify mat.map is set
   });
   ```

2. **Test emissive texture for stars:**
   ```typescript
   it("should load and apply emissive textures for stars", async () => {
     // Verify mat.emissiveMap is set for Sun
   });
   ```

3. **Test fallback on load failure:**
   ```typescript
   it("should fallback to colors if texture loading fails", async () => {
     // Mock loader to throw error
     // Verify color is still applied
   });
   ```

4. **Test headless compatibility:**
   ```typescript
   it("should work in headless environments without TextureLoader", () => {
     // Ensure no crashes when TextureLoader unavailable
   });
   ```

### Integration Tests

1. **Verify existing 156 tests still pass**
2. **Visual regression test** (if applicable) to verify textures appear correctly
3. **Performance test** - ensure texture loading doesn't block rendering

---

## Acceptance Criteria

- [ ] Textures load asynchronously without blocking rendering
- [ ] Diffuse textures applied to `material.map` for planets
- [ ] Emissive textures applied to `material.emissiveMap` for stars
- [ ] Colors still apply immediately (synchronous fallback)
- [ ] Texture loading failures handled gracefully
- [ ] All 156 existing solar-system tests pass
- [ ] No memory leaks (textures disposed on clear/dispose)
- [ ] Headless test environment compatibility maintained
- [ ] No console errors or warnings in normal operation

---

## Future Enhancements (Out of Scope)

1. **Real planet textures** - Replace 1×1 placeholders with actual NASA images
2. **Normal maps** - Add surface detail (craters, mountains)
3. **Specular maps** - Control reflectivity (oceans vs land)
4. **Texture atlas** - Combine multiple textures for performance
5. **LOD system** - Lower resolution textures for distant planets
6. **Texture streaming** - Progressive loading for large textures

---

## References

- **Three.js TextureLoader:** https://threejs.org/docs/#api/en/loaders/TextureLoader
- **Material.map:** https://threejs.org/docs/#api/en/materials/MeshLambertMaterial.map
- **Material.emissiveMap:** https://threejs.org/docs/#api/en/materials/MeshLambertMaterial.emissiveMap
- **Existing TextureManager:** `src/plugins/solar-system/rendering/TextureManager.ts`
- **Current Renderer:** `src/plugins/solar-system/SolarSystemRenderer.ts` (lines 60-67)

---

## Notes

- Current placeholder textures are 1×1 pixel base64-encoded PNGs
- Colors already work perfectly as fallback
- This is purely an enhancement - system is fully functional without textures
- Consider performance impact of loading 8+ textures simultaneously (throttle if needed)
