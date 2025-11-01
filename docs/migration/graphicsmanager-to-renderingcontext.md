# Migration Guide: GraphicsManager → RenderingContext

**Version**: 2.0.0  
**Status**: GraphicsManager deprecated, will be removed in v3.0.0  
**Last Updated**: October 31, 2025

---

## 📋 Table of Contents

- [Overview](#overview)
- [Why Migrate?](#why-migrate)
- [Key Differences](#key-differences)
- [Migration Steps](#migration-steps)
- [Code Examples](#code-examples)
- [Service API Reference](#service-api-reference)
- [Dual-Mode Transition Pattern](#dual-mode-transition-pattern)
- [Common Pitfalls](#common-pitfalls)
- [Timeline & Compatibility](#timeline--compatibility)
- [Getting Help](#getting-help)

---

## Overview

Physics Simulation Studio v2.0.0 introduces **RenderingContext**, a service-based architecture that replaces the monolithic **GraphicsManager**. While GraphicsManager remains functional in v2.x for backward compatibility, it is deprecated and will be removed in v3.0.0.

**This guide helps you migrate your code to the new API.**

### Quick Summary

| Aspect | GraphicsManager (Old ⚠️) | RenderingContext (New ✅) |
|--------|-------------------------|--------------------------|
| **Architecture** | Monolithic (1000+ lines) | Service composition (8 services) |
| **Object Lookup** | O(n) scene scanning | O(1) Map-based registry |
| **Lifecycle** | Implicit (managed internally) | Explicit (handle-based) |
| **Geometry** | Created per mesh | Pooled and reused |
| **Materials** | Default appearance only | Policy-based (extensible) |
| **Extensibility** | Limited | Fully pluggable services |

---

## Why Migrate?

### Performance Benefits

1. **O(1) Object Lookups** 🚀
   - **Old**: `updateMesh()` scans entire scene (O(n))
   - **New**: `registry.get()` uses Map lookup (O(1))
   - **Impact**: 10-100x faster for large scenes

2. **Geometry Pooling** 💾
   - **Old**: New geometry instance per mesh
   - **New**: Geometries shared via pool
   - **Impact**: 90% less memory for repeated shapes

3. **Material Policies** 🎨
   - **Old**: All objects get default material
   - **New**: Customizable policies per object type
   - **Impact**: Visual consistency without manual work

### Code Quality Benefits

1. **Explicit Lifecycle** 📦
   - Clear object ownership via `RegistryHandle`
   - No hidden side effects
   - Easier debugging

2. **Type Safety** 🔒
   - Full TypeScript typing throughout
   - Better IDE autocomplete
   - Catch errors at compile time

3. **Testability** 🧪
   - Services are independently testable
   - Mock individual services easily
   - Better unit test isolation

4. **Maintainability** 🛠️
   - Single responsibility per service
   - Easier to understand and modify
   - Clear separation of concerns

---

## Key Differences

### Architecture Comparison

#### GraphicsManager (Deprecated)
```typescript
class GraphicsManager {
  private scene: Scene;
  private meshes: Map<string, Mesh>;
  
  addMesh(id, pos, rot, shape) { /* O(n) logic */ }
  updateMesh(id, pos, rot) { /* scans scene */ }
  removeMesh(id) { /* cleanup */ }
  
  // + lighting, materials, effects, etc. (1000+ lines)
}
```

#### RenderingContext (New)
```typescript
class RenderingContext {
  readonly scene: Scene;
  readonly registry: ObjectRegistry;        // O(1) lifecycle
  readonly materials: MaterialPolicyManager; // Appearance
  readonly geometry: GeometryPoolManager;    // Memory
  readonly infrastructure: InfrastructureService; // Lighting
  // ... + 4 more specialized services
}
```

### API Comparison

| Operation | GraphicsManager | RenderingContext |
|-----------|----------------|------------------|
| Create object | `gm.addMesh(id, pos, rot, 'cube')` | `registry.create({ id, object: mesh })` |
| Update object | `gm.updateMesh(id, newPos, newRot)` | `handle.update({ position, quaternion })` |
| Remove object | `gm.removeMesh(id)` | `handle.dispose()` |
| Get object | `gm.getMesh(id)` (O(n)) | `registry.get(id)` (O(1)) |
| Get geometry | Creates new each time | `geometry.acquire('cube')` (pooled) |
| Get material | Default only | `materials.assign(id, policy)` |

---

## Migration Steps

### Step 1: Update Constructor Signature

**Before (GraphicsManager)**:
```typescript
import { GraphicsManager } from '@core/GraphicsManager';

class MyRenderer implements IRenderer {
  constructor(
    private graphicsManager: GraphicsManager, // ❌ Deprecated
    private world: ECSWorld
  ) {}
}
```

**After (RenderingContext)**:
```typescript
import { RenderingContext } from '@rendering/RenderingContext';
import type { RegistryHandle } from '@rendering/ObjectRegistryTypes';

class MyRenderer implements IRenderer {
  private handles: Map<string, RegistryHandle> = new Map(); // ✅ Track handles
  
  constructor(
    private renderingContext: RenderingContext, // ✅ New API
    private world: ECSWorld
  ) {}
}
```

### Step 2: Update Object Creation

**Before**:
```typescript
update(scene: Scene, deltaTime: number): void {
  for (const entity of this.world.getEntities()) {
    if (!this.created.has(entity.id)) {
      // Old way: implicit creation via GraphicsManager
      this.graphicsManager.addMesh(
        entity.id,
        { x: entity.x, y: entity.y, z: entity.z },
        { x: 0, y: 0, z: 0, w: 1 },
        'cube'
      );
      this.created.add(entity.id);
    }
  }
}
```

**After**:
```typescript
import { Mesh } from '@rendering/three';

update(scene: Scene, deltaTime: number): void {
  const { registry, materials, geometry } = this.renderingContext;
  
  for (const entity of this.world.getEntities()) {
    if (!this.handles.has(entity.id)) {
      // New way: explicit creation with services
      const geom = geometry.acquire('cube');      // ✅ Pooled geometry
      const mat = materials.assign(entity.id);    // ✅ Material policy
      const mesh = new Mesh(geom, mat);
      mesh.position.set(entity.x, entity.y, entity.z);
      
      // Register and track handle
      const handle = registry.create({ id: entity.id, object: mesh });
      this.handles.set(entity.id, handle);
      
      // Add to scene (explicit)
      scene.add(mesh);
    }
  }
}
```

### Step 3: Update Object Updates

**Before**:
```typescript
update(scene: Scene, deltaTime: number): void {
  for (const entity of this.world.getEntities()) {
    if (this.created.has(entity.id)) {
      // Old way: O(n) lookup
      this.graphicsManager.updateMesh(
        entity.id,
        { x: entity.x, y: entity.y, z: entity.z },
        { x: 0, y: 0, z: 0, w: 1 }
      );
    }
  }
}
```

**After**:
```typescript
update(scene: Scene, deltaTime: number): void {
  const { registry } = this.renderingContext;
  
  for (const entity of this.world.getEntities()) {
    const handle = this.handles.get(entity.id);
    if (handle) {
      // New way: O(1) lookup via handle
      handle.update({
        position: { x: entity.x, y: entity.y, z: entity.z },
        quaternion: { x: 0, y: 0, z: 0, w: 1 }
      });
    }
  }
}
```

### Step 4: Update Object Removal

**Before**:
```typescript
clear(): void {
  for (const id of this.created) {
    this.graphicsManager.removeMesh(id); // ❌ Old cleanup
  }
  this.created.clear();
}
```

**After**:
```typescript
clear(): void {
  for (const handle of this.handles.values()) {
    handle.dispose(); // ✅ Handle cleanup (removes from registry + scene)
  }
  this.handles.clear();
}
```

### Step 5: Update Disposal

**Before**:
```typescript
dispose(): void {
  this.clear();
  // GraphicsManager handles its own disposal
}
```

**After**:
```typescript
dispose(): void {
  this.clear();
  // Handles are already disposed in clear()
  // RenderingContext disposal is managed by Studio
}
```

---

## Code Examples

### Example 1: Simple Cube Renderer

**Complete Before/After**

<details>
<summary>❌ Old Way (GraphicsManager)</summary>

```typescript
import { GraphicsManager } from '@core/GraphicsManager';
import { World as ECSWorld } from '@core/World';
import { IRenderer } from '@interfaces/IRenderer';
import { Scene } from 'three';

export class CubeRenderer implements IRenderer {
  private created: Set<string> = new Set();
  
  constructor(
    private graphicsManager: GraphicsManager,
    private world: ECSWorld
  ) {}
  
  update(scene: Scene, deltaTime: number): void {
    const entities = this.world.getEntities();
    
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      
      if (!position || !rotation) continue;
      
      if (!this.created.has(entity.id)) {
        // Create mesh via GraphicsManager
        this.graphicsManager.addMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
          'cube'
        );
        this.created.add(entity.id);
      } else {
        // Update mesh via GraphicsManager
        this.graphicsManager.updateMesh(
          entity.id,
          { x: position.x, y: position.y, z: position.z },
          { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
        );
      }
    }
  }
  
  clear(): void {
    for (const id of this.created) {
      this.graphicsManager.removeMesh(id);
    }
    this.created.clear();
  }
  
  dispose(): void {
    this.clear();
  }
}
```
</details>

<details>
<summary>✅ New Way (RenderingContext)</summary>

```typescript
import { World as ECSWorld } from '@core/World';
import { IRenderer } from '@interfaces/IRenderer';
import type { RegistryHandle } from '@rendering/ObjectRegistryTypes';
import type { RenderingContext } from '@rendering/RenderingContext';
import { Mesh, Scene } from '@rendering/three';

export class CubeRenderer implements IRenderer {
  private handles: Map<string, RegistryHandle> = new Map();
  
  constructor(
    private renderingContext: RenderingContext,
    private world: ECSWorld
  ) {}
  
  update(scene: Scene, deltaTime: number): void {
    const { registry, materials, geometry } = this.renderingContext;
    const entities = this.world.getEntities();
    
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      
      if (!position || !rotation) continue;
      
      if (!this.handles.has(entity.id)) {
        // Create mesh with services
        const geom = geometry.acquire('cube');    // Pooled
        const mat = materials.assign(entity.id);  // Policy-based
        const mesh = new Mesh(geom, mat);
        mesh.position.set(position.x, position.y, position.z);
        mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
        
        // Register and track
        const handle = registry.create({ id: entity.id, object: mesh });
        this.handles.set(entity.id, handle);
        scene.add(mesh);
      } else {
        // Update via handle
        const handle = this.handles.get(entity.id)!;
        handle.update({
          position: { x: position.x, y: position.y, z: position.z },
          quaternion: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w }
        });
      }
    }
  }
  
  clear(): void {
    for (const handle of this.handles.values()) {
      handle.dispose();
    }
    this.handles.clear();
  }
  
  dispose(): void {
    this.clear();
  }
}
```
</details>

### Example 2: Velocity Arrows (Direct Three.js)

Some objects don't need material policies. You can use Three.js directly while still using registry for lifecycle:

```typescript
import { Line, LineBasicMaterial, BufferGeometry, BufferAttribute } from '@rendering/three';

update(scene: Scene, deltaTime: number): void {
  const { registry } = this.renderingContext;
  
  for (const entity of entities) {
    if (!this.handles.has(entity.id)) {
      // Create line geometry directly
      const geometry = new BufferGeometry();
      const positions = new Float32Array(6); // 2 points * 3 coords
      geometry.setAttribute('position', new BufferAttribute(positions, 3));
      
      const material = new LineBasicMaterial({ color: 0xff0000 });
      const line = new Line(geometry, material);
      
      // Still use registry for lifecycle
      const handle = registry.create({ id: entity.id, object: line });
      this.handles.set(entity.id, handle);
      scene.add(line);
    }
    
    // Update line endpoints
    const handle = this.handles.get(entity.id)!;
    const line = handle.getObject() as Line;
    const positions = line.geometry.getAttribute('position');
    positions.setXYZ(0, startX, startY, startZ);
    positions.setXYZ(1, endX, endY, endZ);
    positions.needsUpdate = true;
  }
}
```

---

## Service API Reference

### ObjectRegistry

**Purpose**: O(1) object lifecycle management

```typescript
interface ObjectRegistry {
  // Create and track object
  create(params: { id: string; object: Object3D; tags?: string[] }): RegistryHandle;
  
  // Get object (O(1) lookup)
  get(id: string): Object3D | undefined;
  
  // Check existence
  has(id: string): boolean;
  
  // Remove object
  remove(id: string): boolean;
  
  // Query by tags
  query(tags: string[]): Object3D[];
  
  // Get all objects
  getAll(): Object3D[];
  
  // Cleanup
  clear(): void;
  dispose(): void;
}
```

**RegistryHandle** (returned by `create()`):
```typescript
interface RegistryHandle {
  // Get the tracked object
  getObject(): Object3D;
  
  // Update position/rotation
  update(params: { position?: Vector3; quaternion?: Quaternion }): void;
  
  // Remove from registry + scene
  dispose(): void;
}
```

### MaterialPolicyManager

**Purpose**: Consistent appearance via policies

```typescript
interface MaterialPolicyManager {
  // Assign material to object (uses current policy)
  assign(objectId: string, overrides?: MaterialOverrides): Material;
  
  // Set global policy
  setPolicy(policy: AppearancePolicy): void;
  
  // Apply policy to existing mesh
  applyToMesh(mesh: Mesh, policy?: AppearancePolicy): void;
  
  // Get current policy
  getPolicy(): AppearancePolicy;
}
```

**Policies**:
- `"core-default"`: Default appearance
- `"debug-wireframe"`: Wireframe for debugging
- `"high-contrast"`: Accessibility mode
- Custom: Define your own

### GeometryPoolManager

**Purpose**: Memory-efficient geometry reuse

```typescript
interface GeometryPoolManager {
  // Get geometry from pool (or create if needed)
  acquire(shape: GeometryShape): BufferGeometry;
  
  // Return geometry to pool
  release(geometry: BufferGeometry): void;
  
  // Preload geometries
  preload(shapes: GeometryShape[]): void;
  
  // Clear pool
  clear(): void;
}

type GeometryShape = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'plane';
```

### InfrastructureService

**Purpose**: Scene lighting and environment

```typescript
interface InfrastructureService {
  // Add light to scene
  addLight(id: string, config: LightConfig): void;
  
  // Remove light
  removeLight(id: string): void;
  
  // Set lighting mode
  setMode(mode: InfrastructureMode): void;
  
  // Configure environment
  configure(config: InfrastructureConfig): void;
}
```

---

## Dual-Mode Transition Pattern

If you need to support both APIs during migration (for backward compatibility), use this pattern:

```typescript
import { GraphicsManager } from '@core/GraphicsManager';
import { RenderingContext } from '@rendering/RenderingContext';

class MyRenderer {
  private readonly _renderingContext?: RenderingContext;
  private readonly _graphicsManager?: GraphicsManager;
  private handles: Map<string, RegistryHandle> = new Map();
  private created: Set<string> = new Set();
  
  // Accept either dependency
  constructor(
    renderingContextOrGraphicsManager: RenderingContext | GraphicsManager,
    world: ECSWorld
  ) {
    // Type detection
    if ("registry" in renderingContextOrGraphicsManager) {
      this._renderingContext = renderingContextOrGraphicsManager as RenderingContext;
    } else {
      this._graphicsManager = renderingContextOrGraphicsManager as GraphicsManager;
    }
  }
  
  update(scene: Scene, deltaTime: number): void {
    if (this._renderingContext) {
      this._updateServiceMode(scene, deltaTime);
    } else if (this._graphicsManager) {
      this._updateLegacyMode(scene, deltaTime);
    }
  }
  
  private _updateServiceMode(scene: Scene, deltaTime: number): void {
    // Use RenderingContext (new way)
    const { registry, materials, geometry } = this._renderingContext!;
    // ... service mode implementation
  }
  
  private _updateLegacyMode(scene: Scene, deltaTime: number): void {
    // Use GraphicsManager (old way)
    this._graphicsManager!.addMesh(/* ... */);
    // ... legacy implementation
  }
  
  clear(): void {
    if (this._renderingContext) {
      // Service mode cleanup
      for (const handle of this.handles.values()) {
        handle.dispose();
      }
      this.handles.clear();
    } else {
      // Legacy cleanup
      for (const id of this.created) {
        this._graphicsManager!.removeMesh(id);
      }
      this.created.clear();
    }
  }
}
```

**Real Examples**:
- [`src/plugins/rigid-body/RigidBodyRenderer.ts`](../../src/plugins/rigid-body/RigidBodyRenderer.ts)
- [`src/plugins/velocity-vector/VelocityVectorRenderer.ts`](../../src/plugins/rigid-body/VelocityVectorRenderer.ts)
- [`src/plugins/solar-system/SolarSystemRenderer.ts`](../../src/plugins/solar-system/SolarSystemRenderer.ts)

---

## Common Pitfalls

### ❌ Pitfall 1: Forgetting to Add to Scene

**Wrong**:
```typescript
const handle = registry.create({ id, object: mesh });
// ❌ Mesh not visible - never added to scene!
```

**Correct**:
```typescript
const handle = registry.create({ id, object: mesh });
scene.add(mesh); // ✅ Explicitly add to scene
```

**Why**: Registry tracks objects but doesn't manage scene hierarchy. You control visibility.

### ❌ Pitfall 2: Not Disposing Handles

**Wrong**:
```typescript
clear(): void {
  this.handles.clear(); // ❌ Memory leak - objects still in registry!
}
```

**Correct**:
```typescript
clear(): void {
  for (const handle of this.handles.values()) {
    handle.dispose(); // ✅ Removes from registry + scene
  }
  this.handles.clear();
}
```

**Why**: Handles must be explicitly disposed to clean up resources.

### ❌ Pitfall 3: Using instanceof with Pooled Geometry

**Wrong**:
```typescript
const geom = geometry.acquire('cube');
if (geom instanceof BoxGeometry) { // ❌ Might fail (returns BufferGeometry)
  // ...
}
```

**Correct**:
```typescript
const geom = geometry.acquire('cube');
// ✅ Just use it - type is correct
mesh.geometry = geom;
```

**Why**: Pool returns base `BufferGeometry` type for flexibility.

### ❌ Pitfall 4: Modifying Shared Geometries

**Wrong**:
```typescript
const geom = geometry.acquire('sphere');
geom.scale(2, 2, 2); // ❌ Affects ALL spheres (shared!)
```

**Correct**:
```typescript
const geom = geometry.acquire('sphere');
const mesh = new Mesh(geom, material);
mesh.scale.set(2, 2, 2); // ✅ Scale the mesh, not geometry
```

**Why**: Pooled geometries are shared. Modify meshes instead.

---

## Timeline & Compatibility

### v2.0.0 (Current - October 2025)
- ✅ **RenderingContext introduced** with 8 services
- ⚠️ **GraphicsManager deprecated** (JSDoc warnings)
- ✅ **Both APIs fully functional**
- ✅ **Dual-mode support** in all core renderers
- 📚 **Migration guide available** (this document)

**Recommendation**: Start migrating new code immediately.

### v2.x (Transition Period - Nov 2025 - Q2 2026)
- ✅ **Both APIs supported** (no breaking changes)
- ⚠️ **Deprecation warnings** in development console
- 📚 **Examples and tutorials updated**
- 🆘 **Migration support** via GitHub issues

**Recommendation**: Migrate existing code gradually.

### v3.0.0 (Planned - Q3 2026)
- ❌ **GraphicsManager removed entirely**
- ❌ **Dual-mode code removed** from renderers
- ❌ **`renderingHost` removed** from CoreServiceBag
- ✅ **RenderingContext as sole API**
- ✅ **Performance improvements** (~400 lines removed)

**Requirement**: All code must be migrated before upgrading.

---

## Getting Help

### Documentation
- **RenderingContext API**: See `src/rendering/RenderingContext.ts`
- **Service Interfaces**: See `src/rendering/services/`
- **Test Examples**: See `test/plugins/**/__tests__/*.service-mode.test.ts`

### Code Examples
- **RigidBodyRenderer**: [`src/plugins/rigid-body/RigidBodyRenderer.ts`](../../src/plugins/rigid-body/RigidBodyRenderer.ts)
- **VelocityVectorRenderer**: [`src/plugins/rigid-body/VelocityVectorRenderer.ts`](../../src/plugins/rigid-body/VelocityVectorRenderer.ts)
- **SolarSystemRenderer**: [`src/plugins/solar-system/SolarSystemRenderer.ts`](../../src/plugins/solar-system/SolarSystemRenderer.ts)

### Support Channels
- **GitHub Issues**: Tag with `migration-support`
- **Discussions**: Ask in GitHub Discussions
- **Code Review**: Request review for migration PRs

### Migration Checklist

- [ ] Constructor updated to accept `RenderingContext`
- [ ] Added `handles: Map<string, RegistryHandle>` field
- [ ] Replaced `addMesh()` with `registry.create()` + `scene.add()`
- [ ] Replaced `updateMesh()` with `handle.update()`
- [ ] Replaced `removeMesh()` with `handle.dispose()`
- [ ] Updated `clear()` to dispose all handles
- [ ] Using `geometry.acquire()` for shapes
- [ ] Using `materials.assign()` for appearance
- [ ] Updated imports from `@rendering/three`
- [ ] Tests updated and passing
- [ ] No `GraphicsManager` references remain

---

## FAQ

**Q: Do I have to migrate immediately?**  
A: No. GraphicsManager works in v2.x. Migrate at your own pace before v3.0.0.

**Q: Can I use both APIs in the same app?**  
A: Yes. Use the dual-mode pattern shown above for gradual migration.

**Q: What if I need features not in RenderingContext?**  
A: Open a GitHub issue. We're actively expanding the service API.

**Q: Will my old code break in v2.x?**  
A: No. GraphicsManager is deprecated but fully functional in v2.x.

**Q: How do I test my migration?**  
A: Run your test suite. All tests should pass with RenderingContext.

**Q: Can I extend RenderingContext with custom services?**  
A: Not yet, but it's planned. Currently, use composition patterns.

---

**Last Updated**: October 31, 2025  
**Version**: 2.0.0  
**Feedback**: [Open an issue](https://github.com/gh-assan/physics-simulation-studio-v2/issues)
