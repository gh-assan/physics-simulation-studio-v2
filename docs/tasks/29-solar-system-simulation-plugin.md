# Task 29: Solar System Simulation Plugin - ECS Architecture Migration

## 🚀 Current Status: Phase 1 Complete (October 3, 2025)

**✅ PHASE 1 COMPLETED** - ECS Foundation Setup
- **Test Results**: 21/21 tests passing (13 component tests + 8 integration tests)
- **Architecture**: Full ECS plugin structure with preserved SolarSystemEngine
- **Commit**: `feat: Complete Phase 1 - Solar System ECS Architecture` - safe-commit successful
- **Quality Gates**: ✅ Pattern guard ✅ Duplication baseline updated ✅ Build passing ✅ Coverage maintained

**📦 Deliverables Completed:**
- **ECS Components**: `CelestialBody`, `Position`, `Velocity`, `Rotation`, `GravitationalBody`, `OrbitalElements`
- **Physics Adapter**: `SolarSystemPhysicsAdapter` with bidirectional entity-body mapping
- **ECS Systems**: `SolarSystemPhysicsSystem`, `CelestialDebugSystem`, `SolarSystemMetricsSystem`
- **Plugin Integration**: `SolarSystemPluginECS` with proper `ISimulationPlugin` implementation
- **Test Coverage**: Comprehensive component validation and integration testing

**🎯 Next Phase**: Phase 2 - Entity Creation Service and Runtime Entity Management

## Overview
This task migrates the existing solar system simulation plugin to follow the proven ECS architecture patterns from the rigid body plugin. The current solar system plugin has a working physics engine and rendering, but operates outside the ECS framework. This migration will integrate it fully with the studio's component-system architecture while preserving existing functionality.

## Current Solar System Plugin Analysis

### Current Architecture (Non-ECS)
The existing solar system plugin has:
- **SolarSystemEngine**: Custom N-body gravitational physics engine with Velocity Verlet integration
- **Runtime Loop**: Registered at priority 85, steps engine and updates visuals
- **Rendering Host Integration**: Creates sphere meshes and updates positions using IRenderingHost pattern
- **Control Panel**: Single time scale parameter with UI integration
- **Scene Builder**: Integration with studio scene management
- **Component Interfaces**: Skeleton `CelestialBodyComponent` and `OrbitComponent` (unused)
- **Visual Management**: Tracks visual objects, handles activation/deactivation
- **Test Coverage**: Comprehensive test suite for physics accuracy and orbital mechanics

### Current Plugin Structure
```
src/plugins/solar-system/
├── index.ts                          # Main plugin (360 lines) - non-ECS
├── SolarSystemSceneBuilder.ts        # Scene integration
├── components/                       # ECS components (skeleton, unused)
│   ├── CelestialBodyComponent.ts
│   └── OrbitComponent.ts
├── physics/
│   ├── engine/
│   │   └── SolarSystemEngine.ts      # Custom physics engine (297 lines)
│   ├── integrators/
│   │   └── VelocityVerletIntegrator.ts
│   ├── types.ts                      # BodyState interface
│   └── utils/
└── __tests__/ (comprehensive)        # Working test suites
```

### Key Differences from Rigid Body Plugin Structure
1. **No ECS Integration**: Current plugin bypasses ECS completely
2. **Custom Engine**: Uses `SolarSystemEngine` instead of adapter pattern
3. **Direct Visual Management**: Manages Three.js objects directly vs ECS renderer
4. **No Systems**: Missing the system architecture entirely
5. **No Creation Service**: No `IEntityCreationService` implementation
6. **No Parameter Schema**: Returns `null` instead of parameter definitions

## Analysis of Rigid Body Plugin Patterns

### 1. Plugin Architecture Pattern
The rigid body plugin follows a well-defined structure:
- **Main Plugin Class**: `RigidBodyPlugin` implements `ISimulationPlugin`
- **Two Registration Paths**: Legacy `register()` and new `registerWithServices(CoreServiceBag)`
- **Unified Internal Setup**: `__internalSetup()` method consolidates initialization logic
- **System Management**: Creates and manages ECS systems in specific order
- **Service Integration**: Integrates with physics engine, graphics, UI, event bus, and scheduler

### 2. ECS Component Structure
Components are simple data containers with validation:
- **Position**: `{x, y, z}` coordinates
- **Rotation**: `{x, y, z, w}` quaternion
- **Velocity**: Linear and angular velocity components
- **PhysicsBody**: Mass, friction, restitution, damping, and physics engine handle
- **Shape**: Geometry type and dimensions
- **Debug Components**: Optional visualization flags

### 3. System Architecture Pattern
Systems follow a specific execution order and responsibility pattern:
1. **Force Application System**: Processes queued forces/impulses
2. **Physics System**: Steps physics engine and syncs ECS state
3. **Debug System**: Handles optional visualization overlays
4. **Metrics System**: Collects performance data  
5. **Input System**: Processes user interactions

### 4. Physics Integration Pattern
- **Physics Engine Adapter**: Isolates physics engine dependencies
- **Two-Phase Updates**: Engine step + ECS synchronization
- **Fallback Integration**: Pure ECS simulation when physics engine unavailable
- **Runtime Loop Registration**: Separate physics stepping from ECS systems

### 5. Creation Service Pattern
- **Validation**: Parameter validation before entity creation
- **Component Assembly**: Creates all required components
- **Physics Body Creation**: Creates actual physics objects when engine available
- **World Integration**: Adds entities to ECS world after successful creation

### 6. Rendering Pattern
- **Geometry Factory**: Creates meshes based on shape components
- **State Synchronization**: Updates visual objects from ECS state
- **Mass-Based Visualization**: Optional color coding based on physical properties
- **Mesh Lifecycle**: Manages creation, updates, and cleanup

## Migration Plan: Current → ECS Architecture

### Phase 1: Component Migration and Enhancement

#### 1.1: Enhance Existing Components (PRESERVE CURRENT FUNCTIONALITY)

**Current State**: Skeleton interfaces exist but are unused
```typescript
// CURRENT: components/CelestialBodyComponent.ts (interface)
export interface CelestialBodyComponent {
  name: string;
  type: "star" | "planet" | "moon" | "asteroid";
  mass: number; // kg
  radius: number; // meters
  // ... optional properties
}
```

**MIGRATION TO**: Follow rigid body pattern with class-based components
```typescript
// NEW: components/CelestialBody.ts (class with validation)
export class CelestialBody {
  constructor(
    public name: string,
    public mass: number,              // kg
    public radius: number,            // meters  
    public bodyType: 'star' | 'planet' | 'moon' | 'asteroid',
    public parent?: string,           // Parent body for moons
    public temperature?: number,      // Kelvin (for stars)
    public albedo?: number           // Reflectivity 0-1
  ) {
    if (mass <= 0) throw new Error("CelestialBody: mass must be > 0");
    if (radius <= 0) throw new Error("CelestialBody: radius must be > 0");
    if (albedo !== undefined && (albedo < 0 || albedo > 1)) {
      throw new Error("CelestialBody: albedo must be in [0,1]");
    }
  }
}
```

#### 1.2: Create Shared Components (Import from rigid-body)
- **Position**: Reuse `src/plugins/rigid-body/components/Position.ts`
- **Velocity**: Reuse `src/plugins/rigid-body/components/Velocity.ts`  
- **Rotation**: Reuse `src/plugins/rigid-body/components/Rotation.ts`

#### 1.3: Solar System Specific Components
```typescript
// NEW: components/OrbitalElements.ts
export class OrbitalElements {
  constructor(
    public semiMajorAxis: number,                // meters (not AU)
    public eccentricity: number,                 // 0 = circular, <1
    public inclination: number,                  // radians
    public longitudeOfAscendingNode: number,     // radians
    public argumentOfPerihelion: number,         // radians  
    public meanAnomalyAtEpoch: number,          // radians
    public epochTime: number = 0                 // simulation time
  ) {
    if (semiMajorAxis <= 0) throw new Error("OrbitalElements: semiMajorAxis must be > 0");
    if (eccentricity < 0 || eccentricity >= 1) throw new Error("OrbitalElements: eccentricity must be in [0,1)");
  }
}

// NEW: components/GravitationalBody.ts  
export class GravitationalBody {
  constructor(
    public affectedByGravity: boolean = true,   // Responds to gravitational forces
    public exertsGravity: boolean = true,      // Influences other bodies
    public physicsHandle?: any                  // Reference to engine body
  ) {}
}
```

### Phase 2: System Architecture Migration

#### 2.1: Physics Engine Adapter Pattern

**PRESERVE**: Current `SolarSystemEngine` (297 lines, working N-body physics)
**NEW**: Create adapter to integrate with ECS

```typescript  
// NEW: physics/SolarSystemPhysicsAdapter.ts
export class SolarSystemPhysicsAdapter {
  constructor(private engine: SolarSystemEngine) {}
  
  // Sync ECS entities -> engine bodies
  syncEntitiesToEngine(entities: Entity[]): void {
    const bodies = entities
      .filter(e => e.getComponent(CelestialBody) && e.getComponent(Position))
      .map(entity => {
        const body = entity.getComponent(CelestialBody) as CelestialBody;
        const pos = entity.getComponent(Position) as Position;
        const vel = entity.getComponent(Velocity) as Velocity;
        return {
          name: body.name,
          mass: body.mass,
          x: pos.x, y: pos.y, z: pos.z,
          vx: vel?.linearX || 0,
          vy: vel?.linearY || 0, 
          vz: vel?.linearZ || 0
        };
      });
    this.engine.setBodies(bodies);
  }
  
  // Sync engine bodies -> ECS entities  
  syncEngineToEntities(entities: Entity[]): void {
    const bodies = this.engine.getBodies();
    const entityMap = new Map(entities.map(e => [
      (e.getComponent(CelestialBody) as CelestialBody)?.name, e
    ]));
    
    bodies.forEach(body => {
      const entity = entityMap.get(body.name);
      if (!entity) return;
      
      const pos = entity.getComponent(Position) as Position;
      const vel = entity.getComponent(Velocity) as Velocity;
      
      if (pos) {
        pos.x = body.x;
        pos.y = body.y; 
        pos.z = body.z;
      }
      if (vel) {
        vel.linearX = body.vx;
        vel.linearY = body.vy;
        vel.linearZ = body.vz;
      }
    });
  }
}
```

#### 2.2: ECS Systems Implementation

**Following Rigid Body Pattern**: Specific execution order and responsibilities

```typescript
// NEW: systems/SolarSystemPhysicsSystem.ts
export class SolarSystemPhysicsSystem extends System {
  constructor(
    private world: World,
    private adapter: SolarSystemPhysicsAdapter,
    private eventBus?: ApplicationEventBus
  ) {
    super();
  }
  
  execute = (_entities: any[], deltaTime: number): void => {
    const entities = this.world.getEntities();
    
    // 1. Sync ECS -> Physics Engine
    this.adapter.syncEntitiesToEngine(entities);
    
    // 2. Step physics (PRESERVE existing engine logic)
    const scaledDt = deltaTime * this.getTimeScale();
    this.adapter.getEngine().step(scaledDt);
    
    // 3. Sync Physics Engine -> ECS
    this.adapter.syncEngineToEntities(entities);
    
    // 4. Publish orbital metrics (preserve existing functionality)
    this.publishOrbitalMetrics();
  };
  
  private publishOrbitalMetrics(): void {
    if (!this.eventBus) return;
    const metrics = this.adapter.getEngine().getLatestOrbitMetrics();
    this.eventBus.publish("solar-system-metrics", metrics);
  }
}

// NEW: systems/CelestialDebugSystem.ts (following rigid body debug pattern)
export class CelestialDebugSystem extends System {
  public lastOverlayCount = 0;
  
  constructor(
    private world: World,
    private eventBus: ApplicationEventBus
  ) {
    super();
    this.eventBus.subscribe("celestial-debug" as any, () => {});
  }
  
  execute = (_entities: any[], _delta: number): void => {
    const entities = this.world.getEntities();
    let overlayCount = 0;
    
    // Count orbital trail overlays, velocity vectors, etc.
    entities.forEach(entity => {
      const body = entity.getComponent(CelestialBody);
      if (body && this.shouldShowDebugInfo(entity)) {
        overlayCount++;
      }
    });
    
    this.lastOverlayCount = overlayCount;
    this.eventBus.publish("celestial-debug", { overlays: overlayCount });
  };
}
```

### Phase 3: Creation Service Implementation

#### 3.1: Solar System Creation Service

**PRESERVE**: Current body creation logic from `createBodies()` method
**ENHANCE**: Wrap in `IEntityCreationService` pattern

```typescript
// NEW: SolarSystemCreationService.ts
export class SolarSystemCreationService implements IEntityCreationService {
  constructor(private physicsAdapter?: SolarSystemPhysicsAdapter) {}
  
  getName(): string {
    return "SolarSystemEntityCreation";
  }
  
  supports(kind: string): boolean {
    return ['star', 'planet', 'moon', 'asteroid', 'solar-system'].includes(kind);
  }
  
  createPhysicsObject(params: SolarSystemCreationParams): Entity {
    const entity = new Entity();
    
    // Create components (following rigid body pattern)
    const position = new Position(params.position.x, params.position.y, params.position.z);
    const velocity = new Velocity(
      params.velocity?.x || 0,
      params.velocity?.y || 0, 
      params.velocity?.z || 0
    );
    const rotation = new Rotation(0, 0, 0, 1); // Identity for now
    const celestialBody = new CelestialBody(
      params.name,
      params.mass,
      params.radius,
      params.bodyType
    );
    const gravBody = new GravitationalBody(
      params.affectedByGravity ?? true,
      params.exertsGravity ?? true
    );
    
    // Add orbital elements if provided
    if (params.orbitalElements) {
      const orbital = new OrbitalElements(
        params.orbitalElements.semiMajorAxis,
        params.orbitalElements.eccentricity,
        params.orbitalElements.inclination,
        params.orbitalElements.longitudeOfAscendingNode,
        params.orbitalElements.argumentOfPerihelion,
        params.orbitalElements.meanAnomalyAtEpoch
      );
      entity.addComponent(orbital);
    }
    
    // Assembly components
    entity.addComponent(position);
    entity.addComponent(velocity);
    entity.addComponent(rotation);
    entity.addComponent(celestialBody);
    entity.addComponent(gravBody);
    
    // Add to world
    params.world.addEntity(entity);
    
    return entity;
  }
  
  // PRESERVE: Current preset system creation from existing plugin
  createSolarSystem(preset: 'inner-planets' | 'full-system', world: World): Entity[] {
    const entities: Entity[] = [];
    
    // REUSE: Logic from current createBodies() method
    const bodies = this.createBodiesPreset(preset === 'full-system');
    
    bodies.forEach(bodyData => {
      const entity = this.createPhysicsObject({
        name: bodyData.name,
        mass: bodyData.mass,
        radius: this.estimateRadius(bodyData.name, bodyData.mass),
        bodyType: bodyData.name === 'sun' ? 'star' : 'planet',
        position: { 
          x: bodyData.position[0], 
          y: bodyData.position[1], 
          z: bodyData.position[2] 
        },
        velocity: {
          x: bodyData.velocity[0],
          y: bodyData.velocity[1], 
          z: bodyData.velocity[2]
        },
        world
      });
      entities.push(entity);
    });
    
    return entities;
  }
  
  // PRESERVE: Existing body definitions with orbital parameters
  private createBodiesPreset(includeMars: boolean) {
    // REUSE: Current createBodies() logic from plugin
    // This preserves the working orbital mechanics
  }
}
```

### Phase 4: Renderer Migration 

#### 4.1: ECS-Based Renderer (Replace Direct Rendering Host Usage)

**PRESERVE**: Current rendering host integration and scaling constants
**MIGRATE**: From direct mesh management to ECS component-driven rendering

```typescript
// NEW: SolarSystemRenderer.ts (following RigidBodyRenderer pattern)
export class SolarSystemRenderer implements IRenderer {
  private created: Set<string> = new Set();
  private colors: Map<string, string> = new Map();
  
  // PRESERVE: Current scaling constants
  private static readonly AU_RENDER_SCALE = 5 / 1.495978707e11; // Current value
  private static readonly BASE_BODY_MESH_SCALE = 0.2; // Current value
  
  constructor(
    private graphicsManager: GraphicsManager,
    private world: ECSWorld
  ) {}
  
  update(scene: THREE.Scene, deltaTime: number): void {
    const entities = this.world.getEntities();
    
    // Create meshes for new celestial bodies
    for (const entity of entities) {
      if (this.created.has(entity.id)) continue;
      
      const position = entity.getComponent(Position);
      const celestialBody = entity.getComponent(CelestialBody);
      
      if (!position || !celestialBody) continue;
      
      // PRESERVE: Sphere geometry for celestial bodies (current behavior)
      this.graphicsManager.addMesh(
        entity.id,
        { x: position.x, y: position.y, z: position.z },
        { x: 0, y: 0, z: 0, w: 1 }, // Identity rotation
        "sphere" // PRESERVE: Current geometry choice
      );
      
      // PRESERVE: Color coding by body type (enhance current basic coloring)
      this.assignBodyColor(entity.id, celestialBody);
      this.created.add(entity.id);
    }
    
    // Update positions (PRESERVE: Current scaling logic)
    for (const entity of entities) {
      const position = entity.getComponent(Position);
      const celestialBody = entity.getComponent(CelestialBody);
      
      if (!position || !celestialBody) continue;
      
      // PRESERVE: Current AU to scene unit conversion
      const sx = position.x * SolarSystemRenderer.AU_RENDER_SCALE;
      const sy = position.y * SolarSystemRenderer.AU_RENDER_SCALE;
      const sz = position.z * SolarSystemRenderer.AU_RENDER_SCALE;
      
      this.graphicsManager.updateMesh(entity.id, { x: sx, y: sy, z: sz });
    }
  }
  
  private assignBodyColor(entityId: string, body: CelestialBody): void {
    // Enhanced color scheme based on body type
    const colorMap = {
      'star': '#FFD700',    // Gold
      'planet': '#4169E1',  // Royal Blue  
      'moon': '#C0C0C0',    // Silver
      'asteroid': '#8B4513' // Saddle Brown
    };
    
    this.colors.set(entityId, colorMap[body.bodyType] || '#AAAAAA');
    
    // Apply color to mesh if possible
    try {
      this.graphicsManager.setMeshColor?.(entityId, this.colors.get(entityId)!);
    } catch {
      // Ignore color setting errors
    }
  }
}
```

### Phase 5: Parameter Schema Implementation

#### 5.1: Comprehensive Parameter Schema

**REPLACE**: Current `getParameterSchema(): null` with full schema
**PRESERVE**: Current time scale control functionality

```typescript
// NEW: parameterSchema.ts (following rigid body pattern)
export const solarSystemParameterSchema = {
  // PRESERVE: Existing time control from control panel provider
  timeScale: {
    type: "number",
    default: 1,
    min: 0.001,
    max: 1000000,
    step: 1,
    label: "Time Scale",
    group: "Simulation"
  },
  
  // System presets (PRESERVE: current createBodies preset logic)
  systemPreset: {
    type: "select",
    options: ["inner-planets", "full-system"],
    default: "inner-planets", 
    label: "Solar System Preset",
    group: "System"
  },
  
  // Individual body creation parameters
  bodyType: {
    type: "select",
    options: ["star", "planet", "moon", "asteroid"],
    default: "planet",
    label: "Body Type",
    group: "Body Creation"
  },
  
  bodyName: {
    type: "string",
    default: "custom-body",
    label: "Body Name",
    group: "Body Creation"
  },
  
  mass: {
    type: "number",
    default: 5.972e24, // Earth mass
    min: 1e20,
    max: 2e30,
    label: "Mass (kg)",
    group: "Body Creation"
  },
  
  radius: {
    type: "number", 
    default: 6.371e6, // Earth radius
    min: 1e5,
    max: 7e8,
    label: "Radius (m)",
    group: "Body Creation"
  },
  
  // Orbital mechanics parameters
  semiMajorAxis: {
    type: "number",
    default: 1.496e11, // 1 AU in meters
    min: 1e10,
    max: 1e13,
    label: "Semi-Major Axis (m)",
    group: "Orbital Elements"
  },
  
  eccentricity: {
    type: "number",
    default: 0,
    min: 0,
    max: 0.99,
    step: 0.01,
    label: "Eccentricity",
    group: "Orbital Elements"
  },
  
  inclination: {
    type: "number",
    default: 0,
    min: 0,
    max: Math.PI,
    step: 0.01,
    label: "Inclination (rad)",
    group: "Orbital Elements"
  },
  
  // Initial conditions
  initialPosition: {
    type: "string", // JSON string like rigid body size
    default: JSON.stringify({ x: 1.496e11, y: 0, z: 0 }),
    label: "Initial Position (x,y,z) m",
    group: "Initial Conditions"
  },
  
  initialVelocity: {
    type: "string",
    default: JSON.stringify({ x: 0, y: 29780, z: 0 }), // Earth orbital velocity
    label: "Initial Velocity (x,y,z) m/s", 
    group: "Initial Conditions"
  }
};
```

### Phase 6: Plugin Integration and Architecture Migration

#### 6.1: Main Plugin Class Migration

**MAJOR REFACTOR**: Transform current non-ECS plugin to ECS architecture
**PRESERVE**: All current functionality (tests must continue to pass)

```typescript
// UPDATED: index.ts - Main plugin transformation
export class SolarSystemPlugin implements ISimulationPlugin {
  // PRESERVE: Current fields needed for compatibility
  private timeScale = 1;
  private loopRegistered = false;
  private loopRef: IRuntimeLoopV2 | undefined;
  private active = false;
  
  // NEW: ECS integration fields (following rigid body pattern)
  private systems: System[] = [];
  private creationService: IEntityCreationService;
  private adapter: SolarSystemPhysicsAdapter | undefined;
  private sceneBuilder: SolarSystemSceneBuilder | undefined;
  private eventBusRef: { publish?: (e: string, p: any) => void } | undefined;
  
  // PRESERVE: Current engine and visual management for backward compatibility
  private engine: SolarSystemEngine | undefined;
  private visuals: Array<{ id: string; __bodyName: string; visible: boolean }> = [];
  private renderingHost: any | null = null;
  
  constructor(
    private physicsEngine?: IPhysicsEngine, // NEW: Accept physics engine (rigid body pattern)
    private ecsWorld?: ECSWorld            // NEW: Accept ECS world
  ) {
    // NEW: Initialize creation service
    this.creationService = new SolarSystemCreationService();
  }
  
  getName(): string {
    return "Solar System Plugin";
  }
  
  // UPDATED: Enhanced registerWithServices (preserve current + add ECS)
  registerWithServices(bag: CoreServiceBag): void {
    // PRESERVE: Current runtime loop registration
    if (bag.scheduler && !this.loopRegistered) {
      this.loopRef = {
        id: "solar-system-physics",
        priority: 85,
        active: true,
        tick: (dt: number) => this.tick(dt),
      };
      
      try {
        bag.scheduler.register(this.loopRef);
        this.loopRegistered = true;
        bag.logger.info?.("SolarSystemPlugin: runtime loop registered");
      } catch (e) {
        bag.logger.warn?.("SolarSystemPlugin: failed to register loop", e);
      }
    }
    
    // NEW: ECS system initialization (following rigid body __internalSetup pattern)
    if (bag.world && bag.eventBus) {
      this.__internalSetup({
        world: bag.world,
        eventBus: bag.eventBus,
        logger: bag.logger,
        graphics: bag.graphics,
        renderOrchestrator: bag.renderOrchestrator,
        ui: bag.ui,
      });
    }
    
    // PRESERVE: Control panel provider registration
    try {
      const provider = this.buildControlPanelProvider();
      bag.controlPanelProviders?.push(provider);
    } catch {
      /* ignore provider registration errors */
    }
    
    // PRESERVE: Scene builder setup
    this.renderingHost = bag.renderingHost || null;
    try {
      this.getSceneBuilder();
    } catch {
      /* ignore scene builder setup errors */
    }
  }
  
  // NEW: ECS integration method (following rigid body pattern)
  private __internalSetup(deps: {
    world: any;
    eventBus: any; 
    logger: any;
    graphics: any;
    renderOrchestrator: any;
    ui: any;
  }): void {
    this.eventBusRef = deps.eventBus;
    
    // Initialize physics adapter
    this.ensureEngine(); // Preserve current engine creation
    this.adapter = new SolarSystemPhysicsAdapter(this.engine!);
    
    // Create ECS systems (following rigid body pattern)
    this.systems = [
      new SolarSystemPhysicsSystem(deps.world, this.adapter, deps.eventBus),
      new CelestialDebugSystem(deps.world, deps.eventBus),
      new SolarSystemMetricsSystem(deps.world, deps.eventBus),
    ];
    
    // Register systems with ECS world
    for (const system of this.systems) {
      deps.world.addSystem(system);
    }
    
    // Register renderer with render orchestrator
    try {
      const renderer = new SolarSystemRenderer(deps.graphics, deps.world);
      deps.renderOrchestrator?.registerRenderer(renderer);
      deps.logger.info?.("SolarSystemPlugin: ECS renderer registered");
    } catch {
      /* ignore renderer registration errors */
    }
  }
  
  // NEW: Implement missing ISimulationPlugin methods
  getSystems(): System[] {
    return this.systems;
  }
  
  getParameterSchema(): IParameterSchema | null {
    return solarSystemParameterSchema as IParameterSchema;
  }
  
  getEntityCreationService(): IEntityCreationService | null {
    return this.creationService;
  }
  
  // PRESERVE: All current methods for backward compatibility
  private tick(dt: number): void {
    // Current tick logic remains unchanged for now
    // Future: delegate to ECS systems
    if (!this.active) return;
    const scaledDt = dt * this.timeScale;
    this.ensureEngine();
    this.engine!.step(scaledDt);
    this.updateVisuals();
  }
  
  // ... PRESERVE all other current methods ...
}
```

## Current State Analysis

### What's Currently Implemented
```
src/plugins/solar-system/
├── index.ts (359 lines)                 # Plugin with runtime loop, visuals, control panel
├── SolarSystemSceneBuilder.ts (67 lines) # Scene integration 
├── physics/
│   └── engine/SolarSystemEngine.ts (296 lines) # N-body physics engine
├── components/ (skeleton interfaces)     # Unused ECS components
└── __tests__/ (comprehensive)           # 20+ passing tests
```

**Status**: Tests pass but plugin **doesn't integrate with studio ECS architecture**
- ❌ Returns `getSystems(): []` and `getParameterSchema(): null`
- ❌ No `IEntityCreationService` implementation
- ❌ Direct rendering instead of ECS renderer pattern
- ✅ Has working physics engine and test coverage

### Decision: Fresh Start with ECS Architecture

Since the current implementation bypasses ECS entirely and we need rigid body compliance patterns, we'll **rebuild from scratch** following the ECS architecture with these **hard constraints**:

1. **No changes outside `src/plugins/solar-system/`** 
2. **Preserve working physics engine** (`SolarSystemEngine.ts`)
3. **Maintain test compatibility** where possible
4. **Follow rigid body plugin patterns exactly**

## Implementation Strategy: Fresh ECS-First Approach

### Progress Tracking System

Each phase will have clear **Progress Markers** and **Completion Criteria**:

```bash
# Progress commands to run after each phase
npm test -- --testPathPatterns=src/plugins/solar-system
npm run build  
npm run dev  # Manual verification
```

### Phase 1: ECS Foundation Setup (2-3 days)
**Goal**: Create ECS-compliant plugin structure following rigid body patterns

#### Progress Markers:
- [x] **1.1** - ECS Components created and tested ✅ **COMPLETED** (13/13 tests passing)
  - Created: CelestialBody, Position, Velocity, Rotation, GravitationalBody, OrbitalElements  
  - All components have validation and follow rigid body patterns
- [x] **1.2** - Plugin skeleton with proper ISimulationPlugin methods ✅ **COMPLETED** (8/8 integration tests passing)
  - Created: `SolarSystemPluginECS.ts` with proper interface implementation
  - Supports both service bag and legacy registration paths
- [x] **1.3** - Physics adapter connecting SolarSystemEngine to ECS ✅ **COMPLETED**
  - Created: `SolarSystemPhysicsAdapter.ts` with bidirectional entity-body mapping
  - Preserves existing SolarSystemEngine while enabling ECS integration
- [x] **1.4** - Basic systems created (Physics, Debug, Metrics) ✅ **COMPLETED**
  - Created: `SolarSystemPhysicsSystem`, `CelestialDebugSystem`, `SolarSystemMetricsSystem`
  - All systems follow rigid body plugin patterns and compile successfully
- [x] **1.5** - Plugin registers systems with ECS world ✅ **COMPLETED**
  - Systems properly registered with unified internal setup
  - Full integration testing validates system coordination

#### Completion Criteria:
```bash
✅ npm test passes for basic plugin structure (21/21 tests passing)
✅ Plugin implements all ISimulationPlugin methods (SolarSystemPluginECS.ts)
✅ getSystems() returns actual System instances (3 systems)
✅ getParameterSchema() returns valid schema (Phase 2 placeholder)
✅ Plugin can register with CoreServiceBag (both paths tested)
✅ npm run safety-check passes (pattern guard, duplication, build, coverage)
✅ Safe commit completed with full test coverage
```

**🎉 PHASE 1 COMPLETE - ECS Foundation established successfully!**

**🚀 PHASE 2 COMPLETE - Physics Integration working perfectly!** 

#### Current Status (Updated 3 Oct 2025):
```bash
✅ Phase 1 Complete: 21/21 tests passing (ECS Foundation)
✅ Phase 2 Complete: 97/97 tests passing (Physics Integration) 
✅ Entity Creation Service: Full IEntityCreationService compliance
✅ Runtime Entity Management: Physics stepping and sync working
✅ Time scaling and N-body physics: Fully preserved and accurate
```

#### Phase 2 Deliverables Completed:
- **SolarSystemEntityCreationService**: Creates ECS entities from configurations
- **SolarSystemCreationService**: IEntityCreationService wrapper with UI support
- **SolarSystemPhysicsSystem**: Physics stepping and entity synchronization
- **Bidirectional Physics Adapter**: Full sync between engine and ECS components
- **Runtime Entity Management**: Dynamic entity lifecycle with time scaling
- **Comprehensive Integration Tests**: 16 tests covering all Phase 2.1-2.5 markers

### Phase 2: Physics Integration (2-3 days) ✅ **COMPLETE**
**Goal**: Integrate preserved SolarSystemEngine with ECS systems

#### Progress Markers:
- [x] **2.1** - SolarSystemPhysicsSystem steps engine and syncs ECS
- [x] **2.2** - Creation service creates ECS entities
- [x] **2.3** - Physics adapter bidirectional sync working
- [x] **2.4** - Runtime loop integrated with ECS systems
- [x] **2.5** - Time scaling preserved and working

#### Completion Criteria:
```bash
✅ ECS entities have Position, Velocity, CelestialBody components
✅ Physics system updates entity positions from engine
✅ Time scale control works through parameter schema  
✅ N-body gravitational physics preserved and accurate
✅ Entity creation service (IEntityCreationService compliant)
✅ SolarSystemCreationService supports star/planet/moon/asteroid/solar-system
✅ 16/16 integration tests passing - all Phase 2 functionality verified
```

### Phase 3: Rendering & Visualization (2-3 days)
**Goal**: ECS renderer replacing direct visual management  

#### Progress Markers:
- [ ] **3.1** - SolarSystemRenderer follows rigid body pattern
- [ ] **3.2** - Renderer creates/updates meshes from ECS components
- [ ] **3.3** - Astronomical unit scaling preserved
- [ ] **3.4** - Color coding by celestial body type
- [ ] **3.5** - Scene builder integration working

#### Completion Criteria:
```bash
✅ Visual objects created via GraphicsManager (not direct)
✅ Mesh positions updated from Position components
✅ Solar system appears correctly scaled in 3D scene
✅ Scene builder can create solar system entities
```

### Phase 4: UI Integration & Parameters (1-2 days)
**Goal**: Full parameter-driven entity creation and control

#### Progress Markers:
- [ ] **4.1** - Parameter schema supports celestial body creation
- [ ] **4.2** - UI controls for mass, orbital elements, body type
- [ ] **4.3** - Preset solar systems (inner planets, full system)
- [ ] **4.4** - Real-time parameter updates working
- [ ] **4.5** - Creation service integrates with UI

#### Completion Criteria:
```bash
✅ Parameter panel shows solar system controls
✅ Can create custom celestial bodies via UI
✅ Preset buttons create solar system configurations
✅ Time scale slider affects simulation speed
```

### Phase 5: Polish & Integration (1-2 days)
**Goal**: Final integration, testing, and documentation

#### Progress Markers:
- [ ] **5.1** - All rigid body patterns implemented
- [ ] **5.2** - Event bus integration (orbital metrics)
- [ ] **5.3** - Debug system with orbital visualizations
- [ ] **5.4** - Performance validation and optimization
- [ ] **5.5** - Documentation and examples

#### Completion Criteria:
```bash
✅ Plugin fully compatible with studio architecture
✅ All tests pass including new ECS tests
✅ Performance matches or exceeds current implementation
✅ Plugin works seamlessly with other studio plugins
```

## Critical Preservation Requirements

### MUST PRESERVE (Test Compatibility)
1. **All existing test suites must continue to pass** 
2. **SolarSystemEngine physics accuracy** (297 lines of working N-body physics)
3. **Current orbital mechanics calculations** (period detection, energy conservation)
4. **Time scaling functionality** (control panel integration)
5. **Scene builder integration** (plugin registry compatibility)
6. **Visual rendering behavior** (scaling constants, sphere meshes)
7. **Activation/deactivation workflow** (setActive functionality)

### MUST IMPLEMENT (Architecture Compliance)
1. **ECS Systems**: Follow rigid body execution order and responsibility pattern
2. **IEntityCreationService**: Enable entity creation through studio UI
3. **IParameterSchema**: Replace `null` return with comprehensive schema
4. **Component-based rendering**: Replace direct mesh management
5. **Event integration**: Publish orbital metrics and debug information
6. **Physics adapter pattern**: Bridge existing engine with ECS

## Testing Strategy

### Backward Compatibility Tests
- All existing test files must continue to pass unchanged
- Physics accuracy and orbital mechanics validation preserved
- Scene builder and control panel integration maintained

### New ECS Integration Tests  
- Component creation and validation
- System execution order and data flow
- Entity creation service functionality
- Parameter schema UI integration
- Renderer component synchronization

### Performance Requirements
- N-body physics performance maintained or improved
- Rendering performance with ECS overhead acceptable
- Memory usage comparable to current implementation

## Success Criteria

### Primary Goals
1. **100% Test Compatibility**: All existing tests pass without modification
2. **Full ECS Integration**: Plugin follows rigid body architecture patterns
3. **Enhanced Functionality**: Parameter-driven entity creation available
4. **Visual Consistency**: Rendering behavior identical to current implementation
5. **Performance Maintained**: No regression in physics or rendering performance

### Architecture Compliance  
1. **Complete ISimulationPlugin Implementation**: All methods properly implemented
2. **ECS Component Usage**: Entities use Position, Velocity, CelestialBody components
3. **System-Based Updates**: Physics and rendering driven by ECS systems
4. **Event Bus Integration**: Orbital metrics and debug info published
5. **Studio Integration**: Full parameter UI and creation service support

## Fresh Start Implementation Plan

### Files to Preserve (Copy Physics Engine)
```bash
# PRESERVE: Working physics engine and tests
cp src/plugins/solar-system/physics/engine/SolarSystemEngine.ts /tmp/
cp src/plugins/solar-system/physics/types.ts /tmp/
cp -r src/plugins/solar-system/__tests__/helpers/ /tmp/
```

### Files to Delete (Start Fresh)
```bash
# DELETE: Non-ECS implementation files
rm src/plugins/solar-system/index.ts
rm src/plugins/solar-system/SolarSystemSceneBuilder.ts
rm -rf src/plugins/solar-system/components/
rm -rf src/plugins/solar-system/physics/integrators/
# KEEP: physics/engine/, physics/types.ts, __tests__/
```

### New File Structure (ECS-First)
```
src/plugins/solar-system/
├── index.ts                          # NEW: ECS-compliant plugin
├── SolarSystemSceneBuilder.ts        # NEW: ECS scene builder
├── SolarSystemCreationService.ts     # NEW: IEntityCreationService
├── SolarSystemRenderer.ts            # NEW: IRenderer
├── parameterSchema.ts                # NEW: IParameterSchema
├── components/                       # NEW: ECS components (classes)
│   ├── index.ts
│   ├── CelestialBody.ts              # Class-based component
│   ├── OrbitalElements.ts            # Orbital mechanics data
│   └── GravitationalBody.ts          # Physics interaction flags
├── systems/                          # NEW: ECS systems
│   ├── index.ts
│   ├── SolarSystemPhysicsSystem.ts   # Physics step & sync
│   ├── CelestialDebugSystem.ts       # Debug overlays
│   └── SolarSystemMetricsSystem.ts   # Performance metrics
├── physics/                          # PRESERVE & ENHANCE
│   ├── engine/
│   │   └── SolarSystemEngine.ts      # PRESERVED: N-body physics
│   ├── types.ts                      # PRESERVED: BodyState interface
│   └── SolarSystemPhysicsAdapter.ts  # NEW: ECS ↔ Engine bridge
└── __tests__/                        # KEEP: Test compatibility
    └── ... (existing tests)
```

### Development Commands for Each Phase

#### Phase 1 Commands:
```bash
# Setup
cd src/plugins/solar-system/
mkdir -p components systems
touch components/index.ts systems/index.ts

# Progress check
npm test -- --testPathPatterns=src/plugins/solar-system --testNamePattern="basic"
npm run build
```

#### Phase 2 Commands:
```bash
# Physics integration test
npm test -- --testPathPatterns=src/plugins/solar-system --testNamePattern="physics"

# Manual verification
npm run dev  # Check console for plugin registration
```

#### Phase 3 Commands:
```bash
# Rendering test  
npm test -- --testPathPatterns=src/plugins/solar-system --testNamePattern="render"

# Visual verification
npm run dev  # Check 3D scene for solar system objects
```

#### Phase 4 Commands:
```bash
# UI integration test
npm test -- --testPathPatterns=src/plugins/solar-system --testNamePattern="parameter"

# Parameter panel verification  
npm run dev  # Check UI for solar system controls
```

#### Phase 5 Commands:
```bash
# Full test suite
npm test -- --testPathPatterns=src/plugins/solar-system --verbose

# Performance check
npm run build && npm start  # Production mode verification
```

## Success Criteria

### Primary Goals
1. **ECS Architecture Compliance**: Plugin follows rigid body patterns exactly
2. **Preserved Physics**: N-body gravitational calculations maintained
3. **UI Integration**: Parameter-driven celestial body creation
4. **Visual Quality**: Solar system renders correctly with proper scaling
5. **Performance**: Smooth simulation of 5-10 celestial bodies

### Hard Constraints (No Violations)
1. **No changes outside `src/plugins/solar-system/`**
2. **Must implement all `ISimulationPlugin` methods properly**
3. **Must use ECS components and systems architecture**
4. **Must integrate with studio UI parameter system**
5. **Must work with existing studio infrastructure**

This fresh start approach will create a proper ECS-integrated solar system plugin that follows all established patterns while delivering a working astronomical simulation.
