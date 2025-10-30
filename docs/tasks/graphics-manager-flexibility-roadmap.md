# GraphicsManager Flexibility Enhancement Tasks (2025-10-07)

## Overview
This document outlines actionable tasks to address limitations identified in the GraphicsManager deep-dive analysis. Tasks are prioritized by impact and organized into phases to minimize disruption to existing plugins.

---

## Phase 1: Foundation & Compatibility (Weeks 1-3)

### Task GM-1: DOM-Safe GraphicsManager Constructor
**Priority**: High  
**Effort**: 1-2 days  
**Risk**: Low  

**Problem**: GraphicsManager constructor directly accesses `window.innerWidth/Height` and `document.getElementById("app")`, breaking headless/SSR environments.

**Solution**:
```typescript
interface GraphicsManagerOptions {
  width?: number;
  height?: number;
  container?: HTMLElement;
  deferDOMBinding?: boolean;
}

constructor(options: GraphicsManagerOptions = {}) {
  // Use provided dimensions or defer to start()
  const width = options.width ?? (typeof window !== 'undefined' ? window.innerWidth : 800);
  const height = options.height ?? (typeof window !== 'undefined' ? window.innerHeight : 600);
  
  this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
  this.renderer = new THREE.WebGLRenderer({ antialias: true });
  this.renderer.setSize(width, height);
  
  if (!options.deferDOMBinding) {
    this.attachToDOM(options.container);
  }
}
```

**Acceptance Criteria**:
- [ ] GraphicsManager can be constructed in Node.js environment
- [ ] Existing browser usage remains unchanged (backward compatible)
- [ ] Tests pass in both headless and browser environments
- [ ] Container injection works with custom DOM elements

**Tests Required**:
- Headless instantiation test
- Custom container injection test  
- Backward compatibility test

---

### Task GM-2: RenderingHost Performance Optimization
**Priority**: Medium  
**Effort**: 2-3 days  
**Risk**: Low  

**Problem**: `RenderingHost.getObject(id)` performs O(n) linear scan of scene children, becoming bottleneck for large scenes.

**Solution**:
```typescript
export class RenderingHost implements IRenderingHost {
  private objectIndex: Map<string, THREE.Object3D> = new Map();
  private objectListeners: ((event: 'added' | 'removed', id: string, object?: THREE.Object3D) => void)[] = [];

  addObject(id: string, object: THREE.Object3D): void {
    if (this.objectIndex.has(id)) {
      this.removeObject(id); // Clean up existing
    }
    
    (object.userData ||= {}).renderingHostId = id;
    this.objectIndex.set(id, object);
    this.getScene().add(object);
    
    this.notifyListeners('added', id, object);
  }

  getObject(id: string): THREE.Object3D | null {
    return this.objectIndex.get(id) ?? null;
  }
  
  onObjectLifecycle(listener: (event: 'added' | 'removed', id: string, object?: THREE.Object3D) => void): () => void {
    this.objectListeners.push(listener);
    return () => {
      const index = this.objectListeners.indexOf(listener);
      if (index >= 0) this.objectListeners.splice(index, 1);
    };
  }
}
```

**Acceptance Criteria**:
- [ ] `getObject(id)` is O(1) lookup
- [ ] Object lifecycle events work correctly
- [ ] Batch operations `getObjectIds()`, `exists(id)` are efficient
- [ ] Memory cleanup on object removal
- [ ] Backward compatibility with existing plugin usage

**Performance Target**: 10,000 objects lookup in <1ms

---

## Phase 2: Extensibility (Weeks 4-6)

### Task GM-3: Geometry Factory Registry
**Priority**: High  
**Effort**: 3-4 days  
**Risk**: Medium  

**Problem**: Only cube/sphere/cylinder geometries supported; no extension point for plugin-defined shapes.

**Solution**:
```typescript
interface GeometryFactory {
  create(params: any): THREE.BufferGeometry;
  dispose?(geometry: THREE.BufferGeometry): void;
}

interface GeometryRegistry {
  register(kind: string, factory: GeometryFactory): void;
  create(kind: string, params: any): THREE.BufferGeometry;
  getSupportedKinds(): string[];
}

// Usage in plugins:
graphics.getGeometryRegistry().register('capsule', {
  create: (params: { radius: number; height: number }) => 
    new CapsuleGeometry(params.radius, params.height)
});

// Enhanced addMesh API:
addMeshWithGeometry(id: string, geometryKind: string, geometryParams: any, 
                   position: Vec3, rotation: Quaternion): void
```

**Acceptance Criteria**:
- [ ] Plugin can register custom geometry types
- [ ] Default factories for cube/sphere/cylinder
- [ ] Memory management with disposal hooks
- [ ] Backward compatibility with existing `addMesh("cube"|"sphere")`
- [ ] Type safety for geometry parameters

**Migration Path**: 
1. Introduce new API alongside existing
2. Update plugins to use registry gradually  
3. Deprecate old API in future version

---

### Task GM-4: Material Policy Strategy
**Priority**: Medium  
**Effort**: 3-4 days  
**Risk**: Medium  

**Problem**: Material creation is hardcoded; plugins must mutate materials post-creation.

**Solution**:
```typescript
interface MaterialPolicy {
  createMaterial(hints: MaterialHints): THREE.Material;
  shouldOverride(existingPolicy: string): boolean;
}

interface MaterialHints {
  entityId: string;
  geometryKind: string;
  pluginContext?: string;
  customProperties?: Record<string, any>;
}

// Plugin usage:
const stellarPolicy: MaterialPolicy = {
  createMaterial: (hints) => new THREE.MeshStandardMaterial({
    color: getStellarColor(hints.entityId),
    emissive: getStellarEmissive(hints.entityId),
    emissiveIntensity: 0.3
  }),
  shouldOverride: (existing) => existing === 'core-default' // Only override default
};

graphics.registerMaterialPolicy('stellar', stellarPolicy);
graphics.setMaterialPolicy('stellar'); // or per-entity hint
```

**Acceptance Criteria**:
- [ ] Plugins can define material creation strategies
- [ ] Per-entity material hints supported
- [ ] Policy precedence and override rules work correctly
- [ ] Existing appearance policies ('core-default', 'neutral') preserved
- [ ] Performance impact is minimal

---

## Phase 3: Performance & Scale (Weeks 7-9)

### Task GM-5: Instancing API
**Priority**: Medium  
**Effort**: 4-5 days  
**Risk**: High  

**Problem**: No API for efficiently rendering many similar objects (e.g., 1000+ rigid bodies).

**Solution**:
```typescript
interface InstancedRenderGroup {
  id: string;
  geometryKind: string;
  materialHints: MaterialHints;
  maxInstances: number;
}

interface InstanceData {
  transform: Matrix4;
  color?: Color;
  userData?: any;
}

// GraphicsManager API:
createInstancedGroup(group: InstancedRenderGroup): string;
updateInstancedGroup(groupId: string, instances: InstanceData[]): void;
removeInstancedGroup(groupId: string): void;

// Plugin usage:
const groupId = graphics.createInstancedGroup({
  id: 'rigid-bodies',
  geometryKind: 'cube',
  materialHints: { pluginContext: 'physics' },
  maxInstances: 1000
});

graphics.updateInstancedGroup(groupId, entities.map(e => ({
  transform: e.transform,
  color: e.color
})));
```

**Acceptance Criteria**:
- [ ] Can render 1000+ similar objects efficiently
- [ ] Instance data updates are performant
- [ ] Integrates with existing material policies
- [ ] Memory usage is optimal
- [ ] Fallback to individual meshes for small counts

**Performance Target**: 5000 cubes at 60fps

---

### Task GM-6: Asset Management System
**Priority**: Low  
**Effort**: 3-4 days  
**Risk**: Medium  

**Problem**: No centralized texture/asset pipeline; plugins implement their own (e.g., Solar System MaterialManager).

**Solution**:
```typescript
interface AssetManager {
  loadTexture(url: string, options?: TextureOptions): Promise<THREE.Texture>;
  loadModel(url: string, format?: 'gltf' | 'obj'): Promise<THREE.Object3D>;
  preloadAssets(urls: string[]): Promise<void>;
  getLoadingProgress(): { loaded: number; total: number };
  dispose(asset: THREE.Texture | THREE.Object3D): void;
}

// Integration with material policies:
const policy: MaterialPolicy = {
  createMaterial: async (hints) => {
    const texture = await graphics.assets.loadTexture(getTextureUrl(hints.entityId));
    return new THREE.MeshLambertMaterial({ map: texture });
  }
};
```

**Acceptance Criteria**:
- [ ] Centralized texture loading with caching
- [ ] Progress tracking for large asset loads
- [ ] Memory management and disposal
- [ ] Format support (common image types, GLTF models)
- [ ] Integration with existing material workflows

---

## Phase 4: Advanced Features (Weeks 10-12)

### Task GM-7: Render Pipeline Hooks
**Priority**: Low  
**Effort**: 5-6 days  
**Risk**: High  

**Problem**: No access to advanced rendering features (post-processing, multiple passes, custom shaders).

**Solution**:
```typescript
interface RenderPassHook {
  priority: number;
  execute(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
}

interface RenderPipeline {
  addPass(name: string, hook: RenderPassHook): void;
  removePass(name: string): void;
  setEnabled(name: string, enabled: boolean): void;
}

// Plugin usage:
graphics.renderPipeline.addPass('bloom', {
  priority: 100,
  execute: (renderer, scene, camera) => {
    // Custom bloom effect implementation
  }
});
```

**Acceptance Criteria**:
- [ ] Plugin can inject custom render passes
- [ ] Pass ordering and priority system works
- [ ] Performance impact is controllable
- [ ] Integration with existing render loop
- [ ] Documentation and examples for common effects

---

## Implementation Guidelines

### Code Quality Standards
- All new APIs must have comprehensive TypeScript types
- Minimum 80% test coverage for new functionality
- Performance benchmarks for scalability features
- Backward compatibility maintained for at least 2 versions

### Plugin Migration Support
- Provide adapter utilities for common migration patterns
- Create migration guides with before/after examples
- Offer deprecation warnings with clear upgrade paths
- Maintain compatibility shims during transition periods

### Testing Strategy
- Unit tests for each API in isolation
- Integration tests with existing plugins
- Performance tests for scalability features
- Cross-browser compatibility tests
- Headless environment tests

### Risk Mitigation
- Feature flags for experimental APIs
- Gradual rollout with opt-in mechanisms
- Comprehensive rollback procedures
- Regular plugin compatibility audits

---

## Success Metrics

### Technical Metrics
- **Performance**: 5000+ objects rendered at 60fps
- **Memory**: <10MB heap growth for 1000 object scenes
- **API Adoption**: 90% of plugins use new extension points within 6 months
- **Compatibility**: Zero breaking changes for existing plugins

### Developer Experience
- **Documentation**: Complete API docs with examples
- **Migration Time**: <1 day to adopt new APIs for typical plugin
- **Learning Curve**: New developers can extend graphics in <1 week
- **Error Handling**: Clear error messages with actionable guidance

### Ecosystem Health
- **Plugin Diversity**: Support for 5+ different simulation types
- **Community Contributions**: External geometry/material contributions
- **Maintenance Burden**: <20% increase in core maintenance time
- **Stability**: <1 graphics-related bug per month in production

---

## Dependencies and Coordination

### External Dependencies
- Three.js version compatibility (currently using compatible API)
- WebGL feature support across target browsers
- TypeScript compiler version for advanced type features

### Internal Coordination
- ECS World integration for component-driven rendering
- Plugin Registry service injection updates
- Studio lifecycle coordination for new initialization phases
- UI framework integration for graphics configuration panels

### Documentation Updates
- API reference documentation
- Plugin development guides
- Migration tutorials
- Performance optimization guides
- Troubleshooting and debugging guides

---

*Document Status: Ready for review and task prioritization*  
*Next Review: 2025-10-14*  
*Owner: Graphics Architecture Team*
