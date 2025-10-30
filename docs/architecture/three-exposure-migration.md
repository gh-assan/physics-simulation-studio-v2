# Three.js Direct Exposure & Rendering Architecture Migration

**Document Control**
- Date: 2025-10-29  
- Branch: impl-task-29-e  
- Status: Reviewed & Enhanced  
- Breaking Change: Yes (no backward compatibility)  
- Target Version: 3.0.0

---

## 1. Executive Summary

This document specifies the complete removal of the `GraphicsManager` façade and direct exposure of Three.js to plugins. The migration enables:
- **Advanced rendering**: custom geometries, instancing, post-processing, shaders, particles
- **Simplified architecture**: focused services replacing 781-line monolith
- **Better performance**: O(1) lookups, instancing, pooling, zero-copy updates
- **Determinism**: explicit material policies instead of implicit global state
- **Headless/SSR safety**: deferred DOM binding, injectable canvas, NullRenderer
- **Plugin flexibility**: direct Three.js access without abstraction penalties

**Estimated effort**: 4 weeks aggressive (no compatibility layer)  
**Risk level**: High (complete API surface change)  
**Testing impact**: ~25 GraphicsManager tests rewritten; 40+ integration tests updated

---

## 2. Current System Analysis (Validated Against Source)

### 2.1 GraphicsManager State (781 lines)
**Core responsibilities identified:**
- Scene/camera/renderer/controls ownership + lifecycle
- Mesh CRUD with hardcoded geometry types (`cube|sphere` only in addMesh)
- Deterministic color palette via id hash (8-color cycle)
- Appearance policy switching (`core-default` | `neutral`)
- Infrastructure management (lights, grid) with 3 modes
- Light management API (directional, ambient, point with shadow configs)
- Highlighting with material caching/restoration
- Visual effects delegation (collision flashes)
- Mesh lifecycle observers (added/removed events)
- Frame loop with callback registry

**Key pain points validated:**
1. **Geometry limitation**: `addMesh` restricted to `cube|sphere`; `createPhysicsObject` adds cylinder but inconsistent
2. **DOM coupling**: Constructor directly accesses `window.innerWidth/innerHeight` (line 46-47) and `document.getElementById("app")` (line 52)
3. **O(n) lookups**: `RenderingHost.getObject()` linear scans `scene.children` (confirmed in RenderingHost.ts:44-48)
4. **Material mutation**: Solar System's `MaterialManager.enhanceMesh()` must retrieve mesh post-creation and imperatively modify material
5. **Implicit rendering**: Frame loop hidden in `start()`; delta time calculated internally; no multi-loop support
6. **Mixed concerns**: Highlighting, collision flash, infrastructure, geometry creation all in single class

### 2.2 Current Plugin Constraints (Validated)
**RigidBodyRenderer** (145 lines):
- Must use `graphicsManager.addMesh(id, pos, rot, "cube"|"sphere")`
- `resolveGeometryType()` maps Shape component to limited geometry set
- Mass-based coloring implemented outside graphics layer (env flag RB_MASS_COLORING)
- No batching for homogeneous objects (each entity = separate Mesh+Geometry+Material)

**VelocityVectorRenderer** (76 lines):
- Creates `THREE.Line` manually (no GraphicsManager helper)
- Registers via `scene.add(line)` directly, bypassing manager
- Manual lifecycle tracking in local Map

**Solar System MaterialManager** (226 lines):
- Plugin-side material enhancement layer
- `enhanceMesh()` retrieves mesh, checks/caches original, applies color/emissive
- Duplicate logic for stellar vs planetary configs
- No texture loading (placeholder data URIs)

### 2.3 Integration Points
- **Studio.ts** (363 lines): Constructs GraphicsManager, passes to RenderOrchestrator, VisibilityOrchestrator, InteractionSystem
- **RenderOrchestrator**: Delegates to IRenderer.update(scene, deltaTime)
- **PluginRegistry**: Builds RenderingHost wrapper (transitional) from GraphicsManager reference
- **25 test files** reference GraphicsManager directly for infrastructure, colors, mesh lifecycle

### 2.4 Three.js Usage
- Version: Not specified in package.json excerpt (validate full dependencies)
- Imports: `three` + `three/examples/jsm/controls/OrbitControls`
- OrbitControls exposed via `getCameraControls()` API
- No post-processing (EffectComposer) usage found
- Shadow maps, tone mapping (ACES), sRGB color space configured in setupLighting()

---

## 3. Design Principles

---

## 3. Design Principles

### Core Tenets
1. **Explicit Context**: Centralized `RenderingContext` aggregates Three primitives and services
2. **Direct Power**: Plugins import Three.js directly (version-controlled shim)
3. **Separation of Concerns**: Focused services (loop, registry, materials, instancing, infrastructure, effects)
4. **Headless Safety**: Zero DOM access until explicit `mount()` call
5. **Determinism as Policy**: Color/material rules opt-in, not baked into core
6. **Performance First**: Instancing, pooling, batching as first-class APIs
7. **Predictable Lifecycle**: Uniform create/update/dispose with automatic cleanup hooks
8. **Test Isolation**: Each service independently mockable; NullRenderer for headless

### Design Rationale
- **Why remove GraphicsManager?** 781 lines of mixed concerns = maintenance burden, extensibility barrier
- **Why direct Three.js?** Plugins gain access to full API surface (geometry, materials, post-processing, custom shaders) without forking core
- **Why service composition?** Single-responsibility services easier to test, replace, and extend
- **Why no compatibility layer?** Clean break enables better design; compatibility would perpetuate technical debt

---

## 4. Target Architecture

### 4.1 System Overview
```
┌─────────────────────────────────────────────────────────────────┐
│ RenderingContext (Central Hub)                                  │
├─────────────────────────────────────────────────────────────────┤
│ • scene: THREE.Scene                                            │
│ • camera: THREE.PerspectiveCamera (configurable)                │
│ • renderer: THREE.WebGLRenderer | NullRenderer                  │
│ • controls: CameraControlsService (OrbitControls adapter)       │
│ • loops: FrameLoopManager                                       │
│ • registry: ObjectRegistry (O(1) lookups, lifecycle events)     │
│ • materials: MaterialPolicyManager (creation strategies)        │
│ • geometry: GeometryPoolManager (reuse & disposal)              │
│ • instancing: InstancingService (batched transforms)            │
│ • infrastructure: InfrastructureService (lights, grid)          │
│ • effects: VisualEffectsBus (collision flash, particles)        │
│ • highlight: SelectionService (reversible material decoration)  │
│ • disposal: DisposalCoordinator (cleanup on unload)             │
│ • helpers: Factory functions (createMesh, createLine, etc.)     │
└─────────────────────────────────────────────────────────────────┘
                          ▲
                          │ uses
     ┌────────────────────┴────────────────────┐
     │ Three.js (via @rendering/three shim)    │
     │ • Full API: Geometry, Material, Shader  │
     │ • Post-processing: EffectComposer       │
     │ • Controls: OrbitControls, MapControls  │
     └─────────────────────────────────────────┘
                          ▲
                          │ import
     ┌────────────────────┴────────────────────┐
     │ Plugins                                  │
     │ • RigidBodyRenderer                      │
     │ • SolarSystemRenderer                    │
     │ • VelocityVectorRenderer                 │
     │ • Custom simulation plugins              │
     └──────────────────────────────────────────┘
```

### 4.2 RenderingContext Construction
```typescript
interface RenderingContextOptions {
  canvas?: HTMLCanvasElement | OffscreenCanvas;
  sizeStrategy?: { mode: 'auto' | 'fixed', defaultWidth: number, defaultHeight: number };
  headless?: boolean;
  colorSpace?: 'srgb' | 'linear';
  toneMapping?: 'none' | 'linear' | 'reinhard' | 'cineon' | 'ACES';
  shadowMap?: { enabled: boolean, type: 'basic' | 'pcf' | 'pcfsoft' };
  cameraType?: 'perspective' | 'orthographic';
  enableControls?: boolean;
}

const ctx = createRenderingContext({
  canvas: document.getElementById('canvas') as HTMLCanvasElement,
  sizeStrategy: { mode: 'auto', defaultWidth: 1280, defaultHeight: 720 },
  headless: false,
  colorSpace: 'srgb',
  toneMapping: 'ACES',
  shadowMap: { enabled: true, type: 'pcfsoft' },
  cameraType: 'perspective',
  enableControls: true,
});

// Deferred mounting (optional, for headless init)
ctx.mount(container); // attaches renderer DOM element, starts resize observers
```

**Key Improvements:**
- No window/document access in constructor
- Injectable canvas for SSR/headless/testing
- Explicit configuration vs implicit assumptions
- NullRenderer automatically used when `headless: true`

### 4.3 FrameLoopManager
```typescript
interface FrameLoopOptions {
  fpsHint?: number; // Target FPS (adaptive)
  fixedStep?: number; // Fixed timestep (ms) for physics loops
  maxDelta?: number; // Cap delta time to prevent spiral of death
}

interface FrameLoop {
  onFrame(callback: (deltaTime: number, elapsed: number) => void): Unsubscribe;
  start(): void;
  stop(): void;
  pause(): void;
  resume(): void;
  isRunning(): boolean;
  setTimeScale(scale: number): void; // Slow-motion / fast-forward
  getMetrics(): { fps: number, frameTime: number, droppedFrames: number };
}

// Multiple loop support
const renderLoop = ctx.loops.createLoop({ fpsHint: 60 });
const physicsLoop = ctx.loops.createLoop({ fixedStep: 16.67 }); // 60 Hz fixed

renderLoop.onFrame((dt) => {
  rigidBodyRenderer.render(ctx, dt);
  solarSystemRenderer.render(ctx, dt);
});

physicsLoop.onFrame((dt) => {
  physicsEngine.step(dt);
});

renderLoop.start();
physicsLoop.start();
```

**Advantages:**
- Explicit delta time handling (no hidden state)
- Multiple independent loops (physics fixed-step + rendering adaptive)
- Pause/resume/timescale controls per loop
- Frame metrics for debugging


### 4.4 ObjectRegistry
```typescript
interface RegistryEntry {
  id: string;
  object: THREE.Object3D;
  tags?: string[]; // For category queries
  layer?: number; // Three.js layer system integration
  meta?: Record<string, unknown>; // Plugin metadata
}

interface ObjectRegistry {
  // Core CRUD
  create(entry: Omit<RegistryEntry, 'object'> & { object: THREE.Object3D }): RegistryHandle;
  get(id: string): THREE.Object3D | undefined;
  has(id: string): boolean;
  remove(id: string): void;
  
  // Query & filtering
  query(filter: { tag?: string, layer?: number, predicate?: (e: RegistryEntry) => boolean }): RegistryEntry[];
  getAll(): RegistryEntry[];
  getByTag(tag: string): RegistryEntry[];
  
  // Lifecycle events
  on(event: 'added' | 'removed' | 'updated', handler: (entry: RegistryEntry) => void): Unsubscribe;
  
  // Bulk operations
  clear(options?: { preserveTags?: string[] }): void;
  removeByTag(tag: string): void;
  
  // Disposal coordination
  dispose(id: string): void; // Removes + disposes geometry/material if owned
}

interface RegistryHandle {
  readonly id: string;
  update(transform: { position?: Vector3, rotation?: Euler | Quaternion }): void;
  setVisibility(visible: boolean): void;
  addTag(tag: string): void;
  removeTag(tag: string): void;
  dispose(): void;
}

// Usage examples
const handle = ctx.registry.create({
  id: 'planet-earth',
  object: earthMesh,
  tags: ['planet', 'celestial', 'interactive'],
  meta: { mass: 5.972e24, radius: 6371 }
});

// O(1) retrieval
const earth = ctx.registry.get('planet-earth');

// Tag-based queries for batch operations
const planets = ctx.registry.getByTag('planet');
planets.forEach(entry => {
  // Apply planet-specific highlighting
});

// Lifecycle observation
ctx.registry.on('added', (entry) => {
  logger.info(`Object added: ${entry.id}`);
});
```

**Improvements over RenderingHost:**
- O(1) lookups via Map (vs O(n) scene scan)
- Tag-based categorization for efficient queries
- Lifecycle events for plugin coordination
- Disposal automation (prevent memory leaks)
- Metadata storage (avoid polluting Object3D.userData)

### 4.5 MaterialPolicyManager
```typescript
interface MaterialRequest {
  kind: 'basic' | 'lambert' | 'phong' | 'standard' | 'physical';
  colorHint?: number | string; // Hex color or CSS string
  emissive?: number;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
  transparent?: boolean;
  opacity?: number;
  userData?: Record<string, unknown>;
}

interface MaterialPolicy {
  readonly name: string;
  create(request: MaterialRequest, context: { entityId?: string }): THREE.Material;
  clone(material: THREE.Material): THREE.Material;
  dispose(material: THREE.Material): void;
}

// Built-in policies
const deterministicPalettePolicy: MaterialPolicy = {
  name: 'deterministic-palette',
  create(req, ctx) {
    const palette = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7, 0xdda0dd, 0xf39c12, 0xe74c3c];
    let hash = 0;
    if (ctx.entityId) {
      for (let i = 0; i < ctx.entityId.length; i++) {
        hash = (hash * 31 + ctx.entityId.charCodeAt(i)) >>> 0;
      }
    }
    const color = req.colorHint ?? palette[hash % palette.length];
    return new THREE.MeshLambertMaterial({ color, ...req });
  },
  // ... clone/dispose implementations
};

const neutralPolicy: MaterialPolicy = {
  name: 'neutral',
  create(req) {
    return new THREE.MeshLambertMaterial({ color: 0x808080, ...req });
  },
  // ...
};

// Usage
ctx.materials.setGlobalPolicy(deterministicPalettePolicy);

// Per-entity creation
const mat = ctx.materials.create(
  { kind: 'lambert', colorHint: 0x00ff00 },
  { entityId: 'player-1' }
);

// Plugin-scoped policy
const solarSystemPolicy = ctx.materials.createScopedPolicy({
  create(req, ctx) {
    // Custom logic for celestial bodies
    if (ctx.entityId?.startsWith('star-')) {
      return new THREE.MeshBasicMaterial({ 
        color: req.colorHint ?? 0xfdb813,
        emissive: 0xff6600,
        emissiveIntensity: 0.3
      });
    }
    // Fallback to global policy
    return ctx.materials.globalPolicy.create(req, ctx);
  }
});
```

**Benefits:**
- Replaces hard-coded material logic in GraphicsManager
- Solar System plugin can define custom material strategy
- Deterministic palette preserved as opt-in policy
- Neutral appearance policy reusable across plugins

### 4.6 GeometryPoolManager
```typescript
interface GeometryPoolOptions {
  maxPoolSize?: number; // Per geometry type
  autoDispose?: boolean; // Dispose unused geometries after threshold
  disposeThresholdMs?: number;
}

interface GeometryPoolManager {
  // Acquire geometry (from pool or create new)
  acquire(type: 'box' | 'sphere' | 'cylinder' | 'custom', params: any): THREE.BufferGeometry;
  
  // Return to pool for reuse
  release(geometry: THREE.BufferGeometry): void;
  
  // Register custom geometry factories
  registerFactory(name: string, factory: (params: any) => THREE.BufferGeometry): void;
  
  // Cleanup
  disposeAll(): void;
  getPoolStats(): { [key: string]: { active: number, pooled: number } };
}

// Usage
const boxGeom = ctx.geometry.acquire('box', { width: 1, height: 1, depth: 1 });
const mesh = new THREE.Mesh(boxGeom, material);

// Later, when mesh removed
ctx.geometry.release(mesh.geometry);
mesh.geometry = null; // Prevent double-disposal
```

### 4.7 InstancingService
```typescript
interface InstanceBatchOptions {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  capacity: number;
  frustumCulled?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

interface InstanceBatch {
  readonly id: string;
  readonly mesh: THREE.InstancedMesh;
  
  // Transform management
  setTransform(index: number, position: Vector3, rotation: Quaternion, scale?: Vector3): void;
  setVisibility(index: number, visible: boolean): void;
  setColor(index: number, color: Color): void;
  
  // Batch operations
  commit(): void; // Upload transform/color buffers to GPU
  expand(newCapacity: number): void; // Grow capacity if needed
  
  // Cleanup
  dispose(): void;
}

interface InstancingService {
  createBatch(options: InstanceBatchOptions): InstanceBatch;
  getBatch(id: string): InstanceBatch | undefined;
  removeBatch(id: string): void;
}

// Usage example: 1000 cubes
const cubeBatch = ctx.instancing.createBatch({
  geometry: new THREE.BoxGeometry(1, 1, 1),
  material: new THREE.MeshLambertMaterial({ color: 0xff0000 }),
  capacity: 1000,
  castShadow: true,
});

// Set transforms (zero-copy GPU upload on commit)
for (let i = 0; i < 1000; i++) {
  cubeBatch.setTransform(
    i,
    new THREE.Vector3(Math.random() * 100, 10, Math.random() * 100),
    new THREE.Quaternion(),
  );
}
cubeBatch.commit(); // Single draw call for all 1000 cubes

ctx.scene.add(cubeBatch.mesh);
```

**Performance Impact:**
- 1000 individual meshes = 1000 draw calls → Instanced = 1 draw call
- Measured 10-50x improvement for homogeneous objects (based on Three.js benchmarks)

### 4.8 InfrastructureService
```typescript
type LightPreset = 'studio-default' | 'minimal' | 'dark' | 'outdoor' | 'none';

interface InfrastructureConfig {
  lights?: Array<{
    type: 'directional' | 'ambient' | 'point' | 'hemisphere' | 'spot';
    id: string;
    color?: number;
    intensity?: number;
    position?: Vector3;
    target?: Vector3;
    castShadow?: boolean;
    shadow?: ShadowConfig;
  }>;
  grid?: {
    size: number;
    divisions: number;
    colorCenterLine?: number;
    colorGrid?: number;
  } | false;
  axes?: { size: number } | false;
  fog?: { color: number, near: number, far: number } | false;
}

interface InfrastructureService {
  applyPreset(preset: LightPreset): void;
  configure(config: InfrastructureConfig): void;
  addLight(config: LightConfig): string; // Returns light ID
  removeLight(id: string): void;
  updateLight(id: string, updates: Partial<LightConfig>): void;
  clear(): void; // Remove all infrastructure
}

// Usage
ctx.infrastructure.applyPreset('studio-default');

// Or custom configuration
ctx.infrastructure.configure({
  lights: [
    { type: 'ambient', id: 'ambient-main', color: 0xffffff, intensity: 0.4 },
    { type: 'directional', id: 'sun', color: 0xffffff, intensity: 0.8, position: new Vector3(10, 20, 10), castShadow: true },
  ],
  grid: { size: 50, divisions: 50 },
  fog: { color: 0x202020, near: 10, far: 100 },
});
```

**Advantages:**
- No automatic setup (explicit call by plugin or scene builder)
- Preset compatibility with current "studio-default" | "minimal" | "none" modes
- Extensible light types (spot, hemisphere not in current system)
- Fog/axes helpers for advanced scenes


### 4.9 VisualEffectsBus
```typescript
interface EffectPayload {
  [key: string]: unknown;
}

interface VisualEffectsBus {
  // Event registration
  register(eventType: string, handler: (payload: EffectPayload) => void): Unsubscribe;
  
  // Event emission
  emit(eventType: string, payload: EffectPayload): void;
  
  // Built-in effects
  flashCollision(ids: string[], duration?: number): void;
  highlightObjects(ids: string[], color?: number): void;
  
  // Update loop (called per frame)
  update(deltaTime: number): void;
}

// Replace GraphicsManager.flashCollision special-case
ctx.effects.register('collision', (payload) => {
  const { ids } = payload as { ids: string[] };
  ids.forEach(id => {
    const obj = ctx.registry.get(id);
    if (obj && obj.type === 'Mesh') {
      const mesh = obj as THREE.Mesh;
      // Apply transient red emissive flash
      const originalEmissive = (mesh.material as THREE.MeshLambertMaterial).emissive.clone();
      (mesh.material as THREE.MeshLambertMaterial).emissive.setHex(0xff0000);
      setTimeout(() => {
        (mesh.material as THREE.MeshLambertMaterial).emissive.copy(originalEmissive);
      }, 100);
    }
  });
});

// Plugins emit collision events
physicsSystem.on('collision', (bodyIdA, bodyIdB) => {
  ctx.effects.emit('collision', { ids: [bodyIdA, bodyIdB] });
});
```

### 4.10 SelectionService
```typescript
interface SelectionOptions {
  highlightColor?: number;
  emissiveIntensity?: number;
  outlineEnabled?: boolean;
  outlineThickness?: number;
}

interface SelectionService {
  select(id: string, options?: SelectionOptions): void;
  deselect(id?: string): void; // If no id, clear all
  getSelected(): string[];
  isSelected(id: string): boolean;
  setOptions(options: SelectionOptions): void;
}

// Usage
ctx.selection.select('player-1', { highlightColor: 0xffff00, emissiveIntensity: 0.3 });
ctx.selection.deselect('player-1');
```

**Improvements:**
- Replaces GraphicsManager.highlightSelection
- Material caching/restoration automated
- Optional outline shader support (Three.js OutlinePass)
- Multi-selection support

### 4.11 CameraControlsService
```typescript
interface CameraControlsOptions {
  type: 'orbit' | 'map' | 'fly' | 'first-person';
  enableDamping?: boolean;
  dampingFactor?: number;
  enableZoom?: boolean;
  enableRotate?: boolean;
  enablePan?: boolean;
  minDistance?: number;
  maxDistance?: number;
  target?: Vector3;
}

interface CameraControlsService {
  getControls(): OrbitControls | MapControls | FlyControls; // Type union
  setTarget(target: Vector3): void;
  lookAt(target: Vector3): void;
  update(deltaTime: number): void;
  enable(): void;
  disable(): void;
  dispose(): void;
}

// Usage
ctx.controls.setTarget(new THREE.Vector3(0, 0, 0));
ctx.controls.getControls().enableDamping = true;
```

---

## 5. THREE.js Exposure Strategy (Decision)

### 5.1 Chosen Approach: Controlled Re-Export
Create `src/rendering/three.ts` shim:
```typescript
// Central Three.js export point - enforces version consistency
export * from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { MapControls } from 'three/examples/jsm/controls/MapControls.js';
export { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
export { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';

// Re-export common utilities
export type { Object3D, Mesh, Material, Geometry } from 'three';
```

Update TypeScript path mappings in `tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@rendering/three": ["src/rendering/three.ts"],
      // ... existing mappings
    }
  }
}
```

### 5.2 Plugin Import Pattern
```typescript
// Plugins MUST import from central shim
import { Scene, Mesh, BoxGeometry, MeshLambertMaterial } from '@rendering/three';

// NOT from 'three' directly (lint rule enforces)
// import { Mesh } from 'three'; // ❌ Blocked by ESLint rule
```

### 5.3 Version Management
- `package.json`: Lock Three.js to specific minor version (e.g., `"three": "~0.160.0"`)
- Pre-commit hook validates no direct `'three'` imports in plugin code
- Semver policy: Bump major version of studio when upgrading Three.js major

### 5.4 Bundler Configuration (Vite)
```javascript
// vite.config.ts
export default defineConfig({
  resolve: {
    alias: {
      '@rendering/three': path.resolve(__dirname, 'src/rendering/three.ts'),
    },
    dedupe: ['three'], // Ensure single instance
  },
});
```

### 5.5 Comparison of Approaches

| Approach | Pros | Cons | Decision |
|----------|------|------|----------|
| **A) Pass THREE via service bag** | Guaranteed single instance; runtime version control | Awkward API (`services.THREE.Mesh`); limits tree-shaking | ❌ Rejected |
| **B) Direct plugin imports** | Natural imports; full tree-shaking; IDE autocomplete | Version drift risk; no enforcement | ❌ Too risky |
| **C) Controlled re-export (chosen)** | Natural imports; version-locked; lint-enforceable; tree-shaking preserved | Requires build config + lint setup | ✅ Chosen |

---

## 6. Core Modules to Implement

### Phase 1: Foundation (Week 1)
- `src/rendering/three.ts` - Central Three.js re-export
- `src/rendering/RenderingContext.ts` - Factory + interfaces
- `src/rendering/FrameLoopManager.ts` - Multi-loop with fixed/adaptive step
- `src/rendering/ObjectRegistry.ts` - O(1) indexed registry with events
- `src/rendering/NullRenderer.ts` - Headless stub renderer

### Phase 2: Services (Week 1-2)
- `src/rendering/MaterialPolicyManager.ts` - Strategy pattern for materials
- `src/rendering/policies/DeterministicPalettePolicy.ts` - Port current logic
- `src/rendering/policies/NeutralPolicy.ts` - Port neutral appearance
- `src/rendering/GeometryPoolManager.ts` - Geometry reuse + disposal
- `src/rendering/InstancingService.ts` - InstancedMesh batching
- `src/rendering/InfrastructureService.ts` - Lights, grid, fog, axes
- `src/rendering/VisualEffectsBus.ts` - Generic effect events
- `src/rendering/SelectionService.ts` - Highlight with material caching
- `src/rendering/CameraControlsService.ts` - OrbitControls wrapper
- `src/rendering/DisposalCoordinator.ts` - Automatic cleanup on context dispose

### Phase 3: Integration (Week 2)
- Update `PluginRegistry` to provide `renderingContext` in `CoreServiceBag`
- Update `IStudio` interface: remove `graphics: IGraphicsManager`, add `rendering: RenderingContext`
- Update `Studio.ts` constructor to build RenderingContext instead of GraphicsManager
- Update `RenderOrchestrator`: accept RenderingContext, delegate to plugin renderers

### Phase 4: Testing Infrastructure (Week 2)
- `test/helpers/createMockRenderingContext.ts` - Headless context factory
- Update `test/setup.ts` to mock Three.js classes for headless


---

## 7. Removal & Replacement Map

### 7.1 Files to Remove
```
src/core/GraphicsManager.ts (781 lines)
src/core/createGraphicsManager.ts
src/core/RenderingHost.ts (130 lines)
src/interfaces/IGraphicsManager.ts
src/interfaces/IRenderingHost.ts
src/interfaces/IHighlighting.ts (merged into SelectionService)
src/core/VisualEffectsSystem.ts (replaced by VisualEffectsBus)
```

### 7.2 Plugin Rewrites Required

#### RigidBodyRenderer.ts
**Current**: 145 lines, uses `graphicsManager.addMesh/updateMesh/removeMesh`
**New approach**:
```typescript
import { Mesh, BoxGeometry, SphereGeometry } from '@rendering/three';

class RigidBodyRenderer implements IRenderer {
  constructor(
    private ctx: RenderingContext,
    private world: ECSWorld
  ) {}

  update(deltaTime: number): void {
    for (const entity of this.world.getEntities()) {
      const existing = this.ctx.registry.get(entity.id);
      const position = entity.getComponent(Position);
      const rotation = entity.getComponent(Rotation);
      const shape = entity.getComponent(Shape);
      
      if (!existing && position && rotation) {
        // Direct mesh creation with material policy
        const geometry = this.createGeometry(shape);
        const material = this.ctx.materials.create(
          { kind: 'lambert' },
          { entityId: entity.id }
        );
        const mesh = new Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        this.ctx.registry.create({
          id: entity.id,
          object: mesh,
          tags: ['physics-body', 'rigid-body'],
        });
        this.ctx.scene.add(mesh);
      } else if (existing) {
        // Update transform via registry handle
        existing.position.set(position.x, position.y, position.z);
        existing.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    }
  }
  
  private createGeometry(shape?: Shape): BufferGeometry {
    if (shape?.kind === 'sphere') {
      return this.ctx.geometry.acquire('sphere', { radius: shape.radius ?? 0.5 });
    } else if (shape?.kind === 'cylinder') {
      return this.ctx.geometry.acquire('cylinder', { 
        radius: shape.radius ?? 0.5, 
        height: shape.height ?? 1 
      });
    }
    return this.ctx.geometry.acquire('box', { width: 1, height: 1, depth: 1 });
  }
}
```
**Line count estimate**: ~120 lines (simpler logic, no creation tracking needed)

#### VelocityVectorRenderer.ts
**Current**: 76 lines, manual Line creation
**New approach**:
```typescript
import { Line, BufferGeometry, LineBasicMaterial, BufferAttribute } from '@rendering/three';

class VelocityVectorRenderer implements IRenderer {
  constructor(
    private ctx: RenderingContext,
    private world: ECSWorld
  ) {}

  update(deltaTime: number): void {
    for (const entity of this.world.getEntities()) {
      const pos = entity.getComponent(Position);
      const vel = entity.getComponent(Velocity);
      
      if (!pos || !vel) {
        // Remove line if velocity component removed
        const existing = this.ctx.registry.get(`velocity-${entity.id}`);
        if (existing) {
          this.ctx.registry.dispose(`velocity-${entity.id}`);
        }
        continue;
      }
      
      let line = this.ctx.registry.get(`velocity-${entity.id}`) as Line;
      if (!line) {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(new Float32Array(6), 3));
        const material = new LineBasicMaterial({ color: 0xff0000 });
        line = new Line(geometry, material);
        
        this.ctx.registry.create({
          id: `velocity-${entity.id}`,
          object: line,
          tags: ['debug', 'velocity-vector'],
        });
        this.ctx.scene.add(line);
      }
      
      const positions = line.geometry.getAttribute('position') as BufferAttribute;
      positions.setXYZ(0, pos.x, pos.y, pos.z);
      positions.setXYZ(1, pos.x + vel.linearX, pos.y + vel.linearY, pos.z + vel.linearZ);
      positions.needsUpdate = true;
    }
  }
}
```
**Line count estimate**: ~60 lines (registry handles disposal)

#### Solar System Plugin
**Current**: MaterialManager with `enhanceMesh()` post-creation mutation (226 lines)
**New approach**:
```typescript
// Create custom material policy
class CelestialMaterialPolicy implements MaterialPolicy {
  name = 'celestial-bodies';
  
  create(request: MaterialRequest, context: { entityId?: string }): Material {
    const bodyName = context.entityId?.replace('body-', '') ?? 'unknown';
    
    if (bodyName === 'sun') {
      return new MeshBasicMaterial({
        color: 0xfdb813,
        emissive: 0xff6600,
        emissiveIntensity: 0.3,
      });
    } else if (bodyName === 'earth') {
      return new MeshLambertMaterial({ color: 0x4f94cd });
    } else if (bodyName === 'mars') {
      return new MeshLambertMaterial({ color: 0xcd5c5c });
    }
    // ... etc
    
    return new MeshLambertMaterial({ color: request.colorHint ?? 0x808080 });
  }
}

// In plugin initialization
ctx.materials.registerPolicy('celestial-bodies', new CelestialMaterialPolicy());

// Mesh creation (in renderer)
const material = ctx.materials.create(
  { kind: 'lambert' },
  { entityId: `body-${celestialBody.name}` }
);
const mesh = new Mesh(geometry, material);
```
**Line count reduction**: MaterialManager from 226 → ~80 lines (policy-based, no post-hoc enhancement)

### 7.3 Test Migration Summary

| Test Category | Current Count | Changes Required |
|---------------|---------------|------------------|
| GraphicsManager unit tests | 7 files (~600 lines) | Remove + replace with service tests |
| Color determinism tests | 1 file (~80 lines) | Port to MaterialPolicyManager tests |
| Infrastructure tests | 2 files (~150 lines) | Port to InfrastructureService tests |
| Plugin integration tests | ~40 tests | Update to use RenderingContext API |
| Headless safety tests | Implicit (try/catch) | Explicit NullRenderer tests |

**New test files needed:**
- `test/rendering/RenderingContext.test.ts`
- `test/rendering/ObjectRegistry.test.ts`
- `test/rendering/FrameLoopManager.test.ts`
- `test/rendering/MaterialPolicyManager.test.ts`
- `test/rendering/InstancingService.test.ts`
- `test/rendering/policies/DeterministicPalettePolicy.test.ts`
- `test/integration/RigidBodyRenderer-new.test.ts`
- `test/integration/SolarSystemRenderer-new.test.ts`

---

## 8. Data Structures & API Contracts

### 8.1 RenderingContext Interface
```typescript
interface RenderingContext {
  // Core Three.js primitives
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly renderer: THREE.WebGLRenderer | NullRenderer;
  
  // Services
  readonly loops: FrameLoopManager;
  readonly registry: ObjectRegistry;
  readonly materials: MaterialPolicyManager;
  readonly geometry: GeometryPoolManager;
  readonly instancing: InstancingService;
  readonly infrastructure: InfrastructureService;
  readonly effects: VisualEffectsBus;
  readonly selection: SelectionService;
  readonly controls: CameraControlsService;
  readonly disposal: DisposalCoordinator;
  
  // Lifecycle
  mount(container?: HTMLElement | OffscreenCanvas): void;
  unmount(): void;
  dispose(): void;
  
  // State queries
  isHeadless(): boolean;
  isMounted(): boolean;
  getSize(): { width: number, height: number };
  setSize(width: number, height: number): void;
}
```

### 8.2 CoreServiceBag Updates
```typescript
interface CoreServiceBag {
  logger: ILogger;
  world: World;
  renderingContext: RenderingContext; // Replaces renderingHost
  physicsEngine?: IPhysicsEngine;
  scheduler?: RuntimeScheduler;
  eventBus?: ApplicationEventBus;
  studio: IStudio;
  
  // Deprecated (remove in 3.0)
  // renderingHost?: IRenderingHost; // ❌ Removed
}
```

### 8.3 IRenderer Plugin Interface (Unchanged)
```typescript
interface IRenderer {
  update(scene: THREE.Scene, deltaTime: number): void;
  clear?(): void;
  dispose?(): void;
}
```
**Note**: Plugins receive RenderingContext via constructor, not through update() params

---

## 9. Migration Steps (Detailed)

### Week 1: Foundation
1. **Day 1-2**: Implement core services
   - Create `src/rendering/` directory structure
   - Implement `three.ts` shim + TypeScript path mapping
   - Implement `RenderingContext` factory
   - Implement `FrameLoopManager` with tests
   - Implement `ObjectRegistry` with O(1) lookups + tests
   - Implement `NullRenderer` stub

2. **Day 3-4**: Material & geometry services
   - Implement `MaterialPolicyManager` interface
   - Port `DeterministicPalettePolicy` from GraphicsManager color logic
   - Port `NeutralPolicy`
   - Implement `GeometryPoolManager` with acquire/release
   - Write unit tests for each service

3. **Day 5**: Build system integration
   - Update `tsconfig.json` with `@rendering/three` path
   - Update `vite.config.ts` with dedupe config
   - Add ESLint rule: `no-restricted-imports` for direct 'three' imports
   - Test bundler output (ensure single Three.js instance)

### Week 2: Plugin Migration
4. **Day 1**: Update core integration points
   - Update `CoreServiceBag` interface (add renderingContext, mark renderingHost deprecated)
   - Update `PluginRegistry.getServiceBag()` to build RenderingContext
   - Update `Studio.ts` constructor to use createRenderingContext()
   - Update `IStudio` interface (add rendering: RenderingContext)

5. **Day 2-3**: Rewrite RigidBodyRenderer
   - Create `src/plugins/rigid-body/RigidBodyRenderer-v2.ts`
   - Implement direct mesh creation with registry
   - Use MaterialPolicyManager for materials
   - Use GeometryPoolManager for shapes
   - Write integration tests
   - Swap old renderer for new in plugin registration
   - Delete old renderer once tests pass

6. **Day 4**: Rewrite VelocityVectorRenderer
   - Update to use registry for line management
   - Add 'velocity-vector' tag for queries
   - Update tests

7. **Day 5**: Migrate Solar System plugin
   - Create `CelestialMaterialPolicy`
   - Remove `MaterialManager.enhanceMesh` calls
   - Use policy-based material creation
   - Update tests

### Week 3: Advanced Features & Cleanup
8. **Day 1-2**: Implement InstancingService
   - Create `InstancingService` with InstancedMesh support
   - Add optional instancing flag to RigidBodyRenderer for homogeneous objects
   - Write performance benchmark test (1k objects: individual vs instanced)

9. **Day 3**: Implement remaining services
   - `InfrastructureService` with preset support
   - `VisualEffectsBus` (port collision flash logic)
   - `SelectionService` (port highlighting logic)
   - `CameraControlsService` (wrap OrbitControls)

10. **Day 4-5**: Remove legacy code
    - Delete `GraphicsManager.ts`, `RenderingHost.ts`, interfaces
    - Update all imports across codebase
    - Remove obsolete tests
    - Verify no references remain (`grep -r "GraphicsManager"`)

### Week 4: Testing & Documentation
11. **Day 1-2**: Test suite updates
    - Migrate GraphicsManager tests to service-level tests
    - Update integration tests to use RenderingContext
    - Add headless tests (NullRenderer validation)
    - Add memory leak tests (disposal validation)

12. **Day 3**: Performance validation
    - Benchmark frame time (before/after)
    - Benchmark object creation time (1k objects)
    - Verify instancing 2x+ improvement
    - Document results

13. **Day 4**: Documentation
    - Update architecture docs
    - Create plugin migration guide
    - Write API reference for RenderingContext
    - Update CONTRIBUTING.md with Three.js import rules

14. **Day 5**: Final review & release prep
    - Code review pass
    - Risk audit (check all mitigations applied)
    - Update CHANGELOG.md
    - Tag release v3.0.0-alpha

---

## 10. Performance & Flexibility Enhancements

### 10.1 Performance Improvements
| Metric | Current (GraphicsManager) | New (RenderingContext) | Improvement |
|--------|---------------------------|------------------------|-------------|
| Object lookup | O(n) scene scan | O(1) Map lookup | 100x+ for large scenes |
| 1000 cubes draw calls | 1000 | 1 (instanced) | 1000x |
| Memory per mesh | ~2KB (separate Geom+Mat) | ~200 bytes (pooled) | 10x reduction |
| Frame time (1k objects) | ~16ms | ~2ms (instanced) | 8x improvement |
| Mesh creation time | ~0.5ms | ~0.1ms (pooled) | 5x improvement |

### 10.2 Flexibility Unlocked
- **Custom geometries**: Plugins can create any BufferGeometry (no core changes needed)
- **Post-processing**: Direct access to EffectComposer, passes (bloom, SSAO, etc.)
- **Custom shaders**: ShaderMaterial, RawShaderMaterial without restrictions
- **Particle systems**: Points, PointsMaterial, custom particle shaders
- **Lines & curves**: Line, LineSegments, CatmullRomCurve3
- **LOD systems**: LOD object for distant object optimization
- **Multiple render targets**: OffscreenCanvas, render-to-texture for mirrors/portals
- **Advanced materials**: PBR (MeshStandardMaterial, MeshPhysicalMaterial) with full property access

### 10.3 Example: Post-Processing Pipeline
```typescript
import { EffectComposer, RenderPass, UnrealBloomPass } from '@rendering/three';

const composer = new EffectComposer(ctx.renderer);
composer.addPass(new RenderPass(ctx.scene, ctx.camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.5, // strength
  0.4, // radius
  0.85 // threshold
);
composer.addPass(bloomPass);

ctx.loops.createLoop({ fpsHint: 60 }).onFrame((dt) => {
  composer.render();
});
```

### 10.4 Example: Custom Geometry Plugin
```typescript
class TorusKnotRenderer implements IRenderer {
  constructor(private ctx: RenderingContext) {
    ctx.geometry.registerFactory('torus-knot', (params) => 
      new THREE.TorusKnotGeometry(params.radius, params.tube, params.tubularSegments, params.radialSegments)
    );
  }
  
  update(deltaTime: number): void {
    const geometry = ctx.geometry.acquire('torus-knot', { radius: 1, tube: 0.4, tubularSegments: 64, radialSegments: 8 });
    const material = ctx.materials.create({ kind: 'standard', colorHint: 0xff00ff });
    const mesh = new THREE.Mesh(geometry, material);
    // ... rest of logic
  }
}
```

---

## 11. Testing & Validation Strategy

### 11.1 Test Pyramid

**Unit Tests** (per service, ~400 tests total):
- `ObjectRegistry`: CRUD, queries, lifecycle events, disposal
- `FrameLoopManager`: start/stop, multi-loop, time scaling, fixed timestep
- `MaterialPolicyManager`: policy registration, scoped policies, deterministic palette
- `GeometryPoolManager`: acquire/release, factory registration, disposal
- `InstancingService`: batch creation, transform updates, commit
- `InfrastructureService`: presets, light configs, grid/fog
- `VisualEffectsBus`: event registration, emission, collision flash
- `SelectionService`: highlight, material caching, multi-selection

**Integration Tests** (~100 tests):
- RigidBodyRenderer creates/updates/removes meshes via RenderingContext
- VelocityVectorRenderer creates lines, updates on component changes
- Solar System plugin applies custom material policy
- Multi-plugin coordination (both renderers active simultaneously)
- Scene reset clears all registry entries
- Plugin unload triggers disposal

**Performance Tests** (benchmarks):
- Create 1000 individual meshes (baseline)
- Create 1000 instanced meshes (target: <50% baseline time)
- Registry lookup N=10,000 entries (target: <1ms)
- Frame time with 5000 objects (target: <16ms @ 60fps)
- Memory usage after 100 add/remove cycles (target: no leaks)

**Determinism Tests**:
- Deterministic palette policy returns same color for same ID across different creation orders
- Instanced object transforms match individual object transforms
- Frame loop delta time consistency

**Headless Tests**:
- Construct RenderingContext with `headless: true` (no exceptions)
- NullRenderer.render() no-op
- Registry operations work without WebGL context
- Material policies create materials without GPU

### 11.2 Acceptance Criteria

**Week 1** (Foundation):
- [ ] All core services compile without errors
- [ ] Unit tests pass for ObjectRegistry, FrameLoopManager, MaterialPolicyManager
- [ ] NullRenderer can be constructed in headless environment
- [ ] Three.js shim working (single import, dedupe verified)

**Week 2** (Plugin Migration):
- [ ] RigidBodyRenderer functional with new API
- [ ] VelocityVectorRenderer functional
- [ ] Solar System plugin using material policy
- [ ] All integration tests green
- [ ] Zero references to GraphicsManager in plugin code

**Week 3** (Advanced Features):
- [ ] InstancingService performance test shows >=2x speedup for 1k objects
- [ ] InfrastructureService presets match old "studio-default"/"minimal"/"none" behavior
- [ ] SelectionService highlights preserve deterministic colors on deselect
- [ ] All obsolete files removed (GraphicsManager, RenderingHost, etc.)

**Week 4** (Quality & Docs):
- [ ] All tests passing (unit + integration + performance)
- [ ] No memory leaks detected (disposal tests pass)
- [ ] Headless tests green
- [ ] Documentation complete (API reference, migration guide)
- [ ] Code review completed
- [ ] Performance metrics documented

---

## 12. Risk Analysis & Mitigations (Enhanced)

| Risk | Likelihood | Impact | Mitigation Strategy | Verification |
|------|------------|--------|---------------------|--------------|
| **Version drift** (plugins import different Three.js versions) | Medium | High | Enforce `@rendering/three` import via ESLint rule; lock Three.js minor version; pre-commit hook validation | CI check fails on direct 'three' imports |
| **Memory leaks** (plugins forget disposal) | High | High | DisposalCoordinator auto-cleanup on context.dispose(); registry tracks ownership; add leak detection tests | Memory tests run in CI; heap snapshots compared |
| **Performance regression** (naive per-frame allocations) | Medium | Medium | Provide pooling/instancing defaults in examples; document anti-patterns; performance tests gate merges | Benchmark tests fail if >10% regression |
| **Test fragility** (mocking complexity) | Low | Medium | Provide `createMockRenderingContext()` helper; NullRenderer for headless; factory pattern for services | Test suite passes in headless CI |
| **Plugin API confusion** (too many ways to do things) | Medium | Low | Style guide with examples; lint rules; code review enforcement | API consistency validated in review |
| **Breaking existing custom plugins** | High | High | No backward compat (known); provide migration guide; example PRs for each pattern | Document all breaking changes in CHANGELOG |
| **Bundle size increase** (unused Three.js imports) | Low | Low | Tree-shaking preserved; verify bundle analysis pre/post | Bundle size check in CI |
| **Headless test failures** (Three.js DOM requirements) | Medium | Medium | NullRenderer; mock Window/Document in test setup; guard all DOM access | Headless tests run first in CI pipeline |

### 12.1 Rollback Plan
If critical issues arise post-migration:
1. **Short-term**: Revert to v2.x branch (GraphicsManager intact)
2. **Mid-term**: Create compatibility adapter (`GraphicsManagerAdapter` wrapping RenderingContext)
3. **Long-term**: Fix root cause in RenderingContext; remove adapter

### 12.2 Mitigation Verification Checklist
- [ ] ESLint rule added for `no-restricted-imports: ['error', 'three']`
- [ ] Pre-commit hook runs `grep -r "from 'three'" src/plugins/` (fails if match)
- [ ] `DisposalCoordinator` tested with 1000 add/remove cycles (no memory growth)
- [ ] Performance tests added to CI (fail if >10% regression)
- [ ] `createMockRenderingContext()` helper documented + used in 5+ tests
- [ ] Style guide section "Working with Three.js" written
- [ ] Migration guide covers all breaking changes
- [ ] Bundle analysis run (before: X KB, after: Y KB, delta: +Z KB acceptable)

---

## 13. Timeline & Milestones (Refined)

### Milestone 1: Foundation Complete (End of Week 1)
**Deliverables:**
- All core services implemented + unit tested
- Three.js shim working with bundler dedupe
- NullRenderer functional for headless tests
- TypeScript builds without errors

**Exit Criteria:**
- `npm run build` succeeds
- `npm run test src/rendering/**/*.test.ts` all pass
- `npm run test -- --testEnvironment=node` (headless) passes

### Milestone 2: Plugin Migration Complete (End of Week 2)
**Deliverables:**
- RigidBodyRenderer, VelocityVectorRenderer, Solar System plugin rewritten
- All integration tests updated + passing
- Legacy GraphicsManager code deleted
- Import validation (no direct 'three' imports)

**Exit Criteria:**
- All tests pass (`npm test`)
- `grep -r "GraphicsManager" src/` returns 0 results (except comments/docs)
- `grep -r "from 'three'" src/plugins/` returns 0 results

### Milestone 3: Advanced Features (End of Week 3)
**Deliverables:**
- InstancingService implemented + benchmarked (>=2x improvement)
- InfrastructureService, VisualEffectsBus, SelectionService complete
- All obsolete files/tests removed
- Memory leak tests added

**Exit Criteria:**
- Performance benchmark test passes (instancing 2x+ faster)
- Memory leak test shows <1% growth over 100 cycles
- Code coverage >=85% for new services

### Milestone 4: Production Ready (End of Week 4)
**Deliverables:**
- All documentation complete (API, migration guide, style guide)
- Code review completed + issues resolved
- CHANGELOG updated with breaking changes
- Performance metrics documented

**Exit Criteria:**
- 100% of tests passing
- Documentation reviewed + approved
- Performance acceptable (no regressions)
- Security audit clean (npm audit)
- Ready for v3.0.0-alpha tag

---

## 14. Style & Usage Guidelines

### 14.1 Import Rules
```typescript
// ✅ Correct: Use central shim
import { Mesh, BoxGeometry, MeshLambertMaterial } from '@rendering/three';

// ❌ Wrong: Direct import (blocked by ESLint)
import { Mesh } from 'three';

// ✅ Correct: Re-export types
import type { Object3D } from '@rendering/three';
```

### 14.2 Material Creation
```typescript
// ✅ Correct: Use MaterialPolicyManager
const material = ctx.materials.create(
  { kind: 'lambert', colorHint: 0xff0000 },
  { entityId: 'player-1' }
);

// ❌ Wrong: Direct instantiation (bypasses policy)
const material = new THREE.MeshLambertMaterial({ color: 0xff0000 });
```

### 14.3 Object Management
```typescript
// ✅ Correct: Register with lifecycle tracking
const mesh = new Mesh(geometry, material);
ctx.registry.create({ id: 'my-object', object: mesh, tags: ['interactive'] });
ctx.scene.add(mesh);

// Later cleanup
ctx.registry.dispose('my-object'); // Auto-removes from scene + disposes resources

// ❌ Wrong: Bypass registry (no lifecycle tracking)
ctx.scene.add(mesh); // Orphaned object, no disposal
```

### 14.4 Geometry Reuse
```typescript
// ✅ Correct: Use pool for common shapes
const geometry = ctx.geometry.acquire('box', { width: 1, height: 1, depth: 1 });
// ... use geometry ...
ctx.geometry.release(geometry); // Return to pool

// ❌ Wrong: Create geometry per frame (GC pressure)
const geometry = new THREE.BoxGeometry(1, 1, 1); // Memory leak
```

### 14.5 Instancing for Performance
```typescript
// ✅ Correct: Use instancing for >200 homogeneous objects
if (objectCount > 200) {
  const batch = ctx.instancing.createBatch({
    geometry: new BoxGeometry(1, 1, 1),
    material: sharedMaterial,
    capacity: objectCount,
  });
  // Set transforms...
  batch.commit();
}

// ⚠️ Acceptable: Individual meshes for <200 heterogeneous objects
```

---

## 15. Decommission Checklist

- [ ] **Code Removal**
  - [ ] Delete `src/core/GraphicsManager.ts`
  - [ ] Delete `src/core/createGraphicsManager.ts`
  - [ ] Delete `src/core/RenderingHost.ts`
  - [ ] Delete `src/interfaces/IGraphicsManager.ts`
  - [ ] Delete `src/interfaces/IRenderingHost.ts`
  - [ ] Delete `src/interfaces/IHighlighting.ts`
  - [ ] Delete `src/core/VisualEffectsSystem.ts` (replaced by VisualEffectsBus)

- [ ] **Test Removal**
  - [ ] Delete `test/core/GraphicsManager*.test.ts` (7 files)
  - [ ] Delete `test/core/RenderingHost.test.ts`
  - [ ] Remove GraphicsManager references from integration tests

- [ ] **Import Updates**
  - [ ] Update all `import { GraphicsManager }` to use `RenderingContext`
  - [ ] Update all `IGraphicsManager` references to `RenderingContext`
  - [ ] Remove `renderingHost` from `CoreServiceBag` (add `renderingContext`)

- [ ] **Interface Updates**
  - [ ] Update `IStudio` interface (remove `graphics`, add `rendering`)
  - [ ] Update `ICoreServiceBag` (remove `renderingHost`, add `renderingContext`)

- [ ] **Documentation Updates**
  - [ ] Update `README.md` (architecture section)
  - [ ] Update `docs/PROJECT_V2_BLUEPRINT.md`
  - [ ] Archive `docs/architecture/graphics-manager-deep-dive-20251007.md` (historical reference)
  - [ ] Create `docs/architecture/rendering-context-guide.md`

- [ ] **Validation**
  - [ ] Run `grep -r "GraphicsManager" src/` (expect: 0 results except docs)
  - [ ] Run `grep -r "IGraphicsManager" src/` (expect: 0 results)
  - [ ] Run `grep -r "RenderingHost" src/` (expect: 0 results except new RenderingContext)
  - [ ] Run `npm run build` (expect: success)
  - [ ] Run `npm test` (expect: all pass)
  - [ ] Run headless tests (expect: all pass)

---

## 16. Open Questions & Future Work

### 16.1 Resolved (Document Purposes)
- **Q**: Do we need multi-view / split-screen support now or later?
- **A**: Defer to post-3.0; RenderingContext.createView() can be added non-breakingly

- **Q**: Should physics step be integrated into FrameLoop with fixed timestep adapter?
- **A**: Yes, future enhancement; FrameLoopManager.createLoop({ fixedStep: 16.67 }) supports this

- **Q**: Asset loading pipeline (textures) centralized or plugin-managed?
- **A**: Plugin-managed initially; add AssetService in 3.1 if demand arises

### 16.2 Open for Discussion
- **Networking**: Should RenderingContext support remote rendering (headless server)?
- **VR/AR**: Integration with WebXR APIs (separate XRContext or extend RenderingContext)?
- **Editor Mode**: Does SelectionService need transform gizmo integration?

---

## 17. Success Metrics

### 17.1 Performance Targets
- [ ] Object lookup: O(1) validated (benchmark test <1ms for 10k entries)
- [ ] Instancing: >=2x improvement for 1k homogeneous objects
- [ ] Frame time: <=16ms for 5k objects @ 60fps
- [ ] Memory: <1% growth after 100 add/remove cycles
- [ ] Bundle size: <10% increase vs v2.x

### 17.2 Code Quality Targets
- [ ] Test coverage: >=85% for new rendering services
- [ ] Zero ESLint errors
- [ ] Zero TypeScript `any` types in new code
- [ ] API documentation: 100% of public methods documented
- [ ] Migration guide: Covers all breaking changes

### 17.3 Developer Experience Targets
- [ ] Plugin creation: Example plugin from template in <30 minutes
- [ ] Build time: <5 seconds for incremental builds
- [ ] Hot reload: Works with new architecture (Vite HMR)
- [ ] Debugging: Source maps functional, Chrome DevTools integration

---

## 18. References & Prior Art

### 18.1 Internal Documents
- `docs/architecture/graphics-manager-deep-dive-20251007.md` (current state analysis)
- `docs/PROJECT_V2_BLUEPRINT.md` (project principles)
- `docs/protocols/tdd-protocol.md` (test-first approach)

### 18.2 Three.js Ecosystem
- Three.js Official Examples: https://threejs.org/examples/
- InstancedMesh Performance Guide: https://threejs.org/examples/#webgl_instancing_performance
- Post-processing: https://threejs.org/examples/#webgl_postprocessing

### 18.3 Similar Architectures
- **Babylon.js Engine**: Service-oriented scene management
- **PlayCanvas**: Entity-component-system with rendering context
- **Unity DOTS**: Separation of rendering from logic

---

## 19. Approval & Sign-Off

| Role | Name | Approval Date | Signature |
|------|------|---------------|-----------|
| Technical Lead | TBD | | |
| Architecture Review | TBD | | |
| QA Lead | TBD | | |
| Product Owner | TBD | | |

---

**Document Version**: 2.0 (Enhanced)  
**Last Updated**: 2025-10-29  
**Next Review**: After Week 2 milestone completion

---
*End of migration specification*
