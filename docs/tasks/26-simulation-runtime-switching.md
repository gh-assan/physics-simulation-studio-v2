# Task 26 – Simulation Selector & Runtime Switching Framework

Date: 2025-09-29  
Depends On: Task 24 (Core Boundary Hardening), Task 25 (Studio Boundary Hardening)  
Status: **❌ REJECTED - NOT NEEDED**

## ⚠️ CRITICAL ANALYSIS: THIS TASK IS UNNECESSARY

### Problems Analysis
After deep codebase analysis, **the problems this task claims to solve DO NOT EXIST**:

1. **❌ "Hardwired physics runtime"** - FALSE: Studio uses generic `RuntimeScheduler`
2. **❌ "Cannot add new simulation"** - FALSE: `bag.scheduler.register()` already works  
3. **❌ "No lifecycle control"** - FALSE: `initAll()`/`shutdownAll()` exist
4. **❌ "UI locked to first plugin"** - FALSE: `IControlPanelProvider` aggregation works

### Current Reality
```typescript
// Adding new simulation TODAY - no core changes needed:
export class FluidPlugin implements ISimulationPlugin {
  registerWithServices(bag: CoreServiceBag) {
    bag.scheduler?.register({ 
      id: 'fluid', 
      tick: (dt) => this.stepFluid(dt) 
    });
    bag.controlPanelProviders?.push(this.controlProvider);
  }
}
// Run: npm run gen:plugins → Done!
```

### Recommendation: **CLOSE AS UNNECESSARY**
- Existing `RuntimeScheduler` + `IPluginDescriptor` system already solves this
- Task 26 would create **duplicate/competing abstractions**
- Focus efforts on real problems instead

---

## Original Task Content (ARCHIVED)
1. **Runtime Switching**: Switching from physics to mock simulation removes physics-owned entities & panels (unless policy preserves them).  
2. **Overlay Support**: Enabling overlay adds its panels & runtime tick integration without affecting base runtime.  
3. **Clean Deactivation**: No references to removed simulation's renderers remain (verified by diagnostics).  
4. **Snapshot Transfer**: Snapshot path test passes (optional descriptor pair).  
5. **Architecture Compliance**: Architecture and pattern guard tests green.  
6. **Performance Stability**: Existing tests adapted to new events without flakiness (<2% variance in runtime metrics test).
7. **Performance Monitoring**: Per-runtime performance metrics accurately track tick duration with <1ms measurement overhead.
8. **Performance Visualization**: Performance panel shows real-time runtime tick times with color-coded warning indicators.
9. **Performance Alerting**: Warning events triggered when runtime exceeds configured threshold (default 6ms).
10. **Debug Integration**: Debug providers can register overlays and state inspection without conflicting with other runtimes.
11. **Debug Control**: Debug flags toggleable per runtime through control panels with immediate visual feedback.
12. **Resource Cleanup**: Debug overlays and performance monitoring resources properly cleaned up on runtime deactivation.
13. **UI Responsiveness**: Performance and debug panels do not impact main application frame rate (<0.5ms overhead per frame).
14. **Cross-Runtime Coordination**: Multiple active debug runtimes coordinate overlay rendering without visual conflicts.d)

## Objective
Introduce a robust, extensible simulation selection & runtime activation framework that allows:
- Switching between *exclusive* simulations (e.g., rigid-body vs cellular automata) without modifying core/studio code.
- Running *non-exclusive overlay* runtimes (e.g., metrics overlay, debug visualizer) alongside an exclusive base simulation.
- Clean activation/deactivation lifecycles with snapshot & policy-driven scene/entity handling.
- Future scenario: multi-runtime orchestration and hot-swapping of simulation engines.

## Problems This Solves
| Problem | Current Impact | Target State |
|---------|----------------|--------------|
| Hardwired physics runtime in `Studio` | Cannot add new simulation type | Runtime plug system (descriptor-based) |
| No lifecycle control (activate/deactivate) | Memory leaks, stale entities | Deterministic lifecycle hooks |
| Entity ownership not tracked | Unsafe cleanup on switch | Tagged ownership & policy-based removal |
| UI locked to first plugin | Limits multiple runtime panels | Aggregated panel providers |
| Render orchestrator tied to physics world | Blocks alt engines | Neutral frame update; runtime-managed state |

## Core Concepts
### 1. Simulation Descriptor
```
interface ISimulationDescriptor {
  id: string;
  label: string;
  version?: string;
  exclusive: boolean;          // Exclusive group membership (only one base sim active)
  group?: string;               // Logical grouping (e.g., 'base', 'overlay')
  defaultActive?: boolean;
  priority?: number;            // Runtime tick ordering (lower first)
  provides: {
    runtimes?: IRuntimeLoop[];
    controlPanels?: IControlPanelProvider[];
    entityFactories?: IEntityCreationService[];
    sceneBuilders?: ISceneBuilder[];
    renderers?: IRenderer[];
  };
  hooks?: {
    beforeActivate?(ctx: RuntimeActivationContext): Promise<void>|void;
    afterActivate?(ctx: RuntimeActivationContext): Promise<void>|void;
    beforeDeactivate?(ctx: RuntimeDeactivationContext): Promise<DeactivationPolicy>|DeactivationPolicy;
    afterDeactivate?(ctx: RuntimeDeactivationContext): Promise<void>|void;
  };
  snapshot?: ISnapshotProvider;      // Optional state export
  acceptSnapshot?: ISnapshotConsumer; // Optional state import
}
```

### 2. Runtime Loop Abstraction
From Task 25: `IRuntimeLoop { id; priority?; init?(); tick(dt); shutdown?(); }`.

### 3. Deactivation Policy
```
interface DeactivationPolicy {
  preserveEntities?: boolean;
  preserveGraphics?: boolean;
  transferOwnership?: boolean; // Convert owned entities to unowned pool
  snapshotState?: boolean;     // Trigger snapshot export
}
```

### 4. Ownership Tagging
Add component: `SimulationOwnerComponent(simulationId: string)`; injected when factories create entities under an active descriptor.

### 5. Simulation Manager (New)
```
interface ISimulationManager {
  list(): ISimulationDescriptor[];
  getActive(): string[];
  isActive(id: string): boolean;
  switchExclusive(id: string): Promise<void>;      // swap base runtime
  activate(id: string): Promise<void>;             // overlay enable
  deactivate(id: string): Promise<void>;           // overlay disable
  diagnostics(): SimulationDiagnostics;
}
```

### 6. Lifecycle Phases
1. selection-changed (user intent)
2. switch-start (validated)
3. beforeDeactivate hooks (old exclusive)
4. runtime shutdown + renderer detach + panel removal
5. snapshot (optional)
6. beforeActivate hooks (new exclusive)
7. runtime init + renderer attach + panel add
8. afterActivate hooks
9. switch-complete

### 7. Events
| Event | Payload |
|-------|---------|
| `simulation-selection-changed` | `{ targetId, multi?: boolean }` |
| `simulation-switch-start` | `{ from, to }` |
| `simulation-switch-aborted` | `{ reason }` |
| `simulation-changed` | `{ active, added, removed }` |
| `runtime-paused` / `runtime-resumed` | `{ id }` |
| `runtime-config-changed` | `{ runtimeId, diff }` |
| `runtime-performance-warning` | `{ id, tickMs, threshold }` |

## UI Model
- Exclusive simulations rendered as a radio list (or single select dropdown). Group id (default `base`).
- Overlays rendered as toggle switches.
- Visual state re-synced after every `simulation-changed` event.

## Data Flows
| Action | Path |
|--------|------|
| User selects new base sim | UI -> `simulation-selection-changed` -> SimulationManager.switchExclusive |
| Overlay toggled | UI -> `activate` / `deactivate` |
| Panel change | Panel binding -> provider callback -> publish `runtime-config-changed` |
| Runtime tick | Scheduler -> each runtime -> may publish domain events |

## Snapshot Transfer (Optional)
If outgoing `snapshot` + incoming `acceptSnapshot` exist and policy requests `snapshotState: true`, pass snapshot in `beforeActivate`.

## Failure Handling
| Failure | Response |
|---------|----------|
| beforeDeactivate throws | Abort switch, emit `simulation-switch-aborted` |
| snapshot export fails | Log warning, continue (omit transfer) |
| runtime init fails | Roll back: deactivate partially activated runtime(s) |

## Guardrails
- Architecture test: `src/studio` & `src/core` cannot reference descriptor concrete runtime modules by path (only through interfaces / registries).
- Pattern guard: forbid hard-coded shape/physics tokens in SimulationManager.
- Ownership map memory limits: drop LRU if > configurable threshold (safety for runaway spawners during repeated switches).

## Phased Implementation Plan
### Phase A – Scaffolding
1. Add core interfaces (`ISimulationDescriptor`, `SimulationOwnerComponent`, `ISimulationManager`).
2. Implement minimal `SimulationManager` (exclusive swapping only, no overlays yet).
3. Wrap existing physics plugin into descriptor form.
4. Replace `UIManager.setupPluginSelection` callback to use `switchExclusive`.

### Phase B – Overlay Support
5. Extend manager to handle non-exclusive descriptors.
6. Update UI to show toggles for `exclusive:false` group members.
7. Implement additive runtime registration.

### Phase C – Ownership & Policies
8. Add `SimulationOwnerComponent` injection in entity creation wrapper.
9. Implement deactivation policy processing (entity + mesh cleanup paths).

### Phase D – Performance Monitoring Foundation
10. Extend `ISimulationDescriptor` with performance configuration.
11. Implement per-runtime performance tracking in `RuntimeScheduler`.
12. Add `RuntimePerformanceMetrics` collection and `AggregatedPerformanceSnapshot`.
13. Create performance visualization control panel provider.
14. Add performance status indicators to simulation selector UI.

### Phase E – Debug Infrastructure
15. Add `IRuntimeDebugProvider` interface and debug descriptor extensions.
16. Implement debug control panel integration with `IControlPanelProvider`.
17. Create debug inspector panel for runtime state visualization.
18. Add debug overlay management system with conflict prevention.

### Phase F – Snapshot Optionality
19. Introduce snapshot provider/consumer in physics descriptor (initial no-op) + test mock descriptor that echoes snapshot.

### Phase G – Advanced Visualization
20. Implement real-time performance graph overlay.
21. Add cross-runtime debug coordination and diagnostics.
22. Create performance budget visualization and warning system.
23. Add debug state serialization for bug reporting.

### Phase H – Diagnostics & Events
24. Add comprehensive diagnostics API + performance measurement (tick duration per runtime).
25. Add `runtime-performance-warning` and debug-related event emission.
26. Implement performance regression detection and automated testing.

### Phase I – Test & Guardrails
27. Jest tests: base switch, overlay add/remove, snapshot transfer, veto scenario.
28. Performance monitoring tests: per-runtime metrics, warning thresholds, budget tracking.
29. Debug system tests: overlay management, state inspection, conflict resolution.
30. Pattern guard additions & architecture graph assertion.

### Phase J – Cleanup & Docs
31. Remove deprecated `plugin-changed` pathway.
32. Update docs (`plugin-loading.md`, new `runtime-switching.md`, `performance-monitoring.md`, `debug-visualization.md`).

## Acceptance Criteria
1. Switching from physics to mock simulation removes physics-owned entities & panels (unless policy preserves them).  
2. Enabling overlay adds its panels & runtime tick integration without affecting base runtime.  
3. No references to removed simulation’s renderers remain (verified by diagnostics).  
4. Snapshot path test passes (optional descriptor pair).  
5. Architecture and pattern guard tests green.  
6. Existing tests adapted to new events without flakiness (<2% variance in runtime metrics test).  

## Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Complex race conditions during fast user switching | Queue switch requests; reject while `inProgress` |
| Memory leak from orphaned meshes | Ownership tagging + structured cleanup + test asserting scene child count delta |
| UI flicker on rebuild | Panel diffing & state retention map |
| Performance regression from multi-runtime | Per-runtime timing & warning threshold |
| Debug overlay visual conflicts between runtimes | Central overlay manager with z-index management and conflict detection |
| Performance monitoring overhead impacting frame rate | Use performance.now() wrapping with minimal allocations; disable in production |
| Debug state inspection causing privacy/security issues | Sanitize debug state output; limit inspection scope per runtime |
| Performance metrics accuracy degradation | Use high-resolution timers; validate against known benchmark scenarios |
| Debug panel complexity overwhelming users | Progressive disclosure UI; collapsible sections; contextual help |
| Memory pressure from debug/performance data retention | Circular buffers with configurable limits; automatic cleanup policies |

## Implementation Notes
- Use a simple ordered array for runtimes; insertion cost negligible for projected counts (<10).
- Consider future plugin manifest field: `capabilities: { providesPhysicsWorld: true }` to drive downstream renderer adaptation (defer).
- Maintain a `Map<simulationId, Set<entityId>>` updated on entity spawn/remove to accelerate cleanup.
- **Performance Monitoring**: Use WeakMap for runtime-to-metrics association to prevent memory leaks.
- **Debug Overlays**: Implement z-index layering system with runtime priority-based ordering.
- **Event Bus Integration**: Batch performance events to prevent event bus flooding during high-frequency updates.
- **Panel Management**: Use virtual scrolling for large debug state trees to maintain UI responsiveness.
- **Metrics Retention**: Default to 100-frame rolling window for performance metrics; configurable via environment variable.
- **Development vs Production**: Debug providers disabled in production builds; performance monitoring minimal overhead only.

## Open Questions
- Should we allow partial activation failure rollback beyond logging? (Initial: best-effort, log, continue.)
- Do we require transactional scene switching? (Deferred unless user workflow demands.)

---

## Performance & Debugging Visualization Integration

### Performance Monitoring Architecture

#### Current State Analysis
The existing `PerformanceTracker` provides global FPS/frame time metrics and a basic DOM panel. For the runtime switching framework, we need granular per-runtime performance tracking with visual indicators and alerts.

#### Enhanced Performance Requirements

##### 1. Per-Runtime Performance Tracking
```typescript
interface RuntimePerformanceMetrics {
  runtimeId: string;
  label: string;
  tickDurationMs: number;
  averageTickMs: number;    // Rolling window
  maxTickMs: number;        // Since activation
  tickCount: number;
  active: boolean;
  priority: number;
  warningThreshold: number; // Configurable per runtime
}

interface AggregatedPerformanceSnapshot {
  totalFrameTime: number;
  fps: number;
  runtimes: RuntimePerformanceMetrics[];
  warnings: Array<{
    runtimeId: string;
    type: 'threshold-exceeded' | 'allocation-spike' | 'gc-pressure';
    value: number;
    timestamp: number;
  }>;
}
```

##### 2. Visual Performance Indicators
- **Runtime Performance Panel**: Shows tick times for each active runtime in a bar chart format
- **Performance Status Icons**: Traffic light indicators (green/yellow/red) next to runtime names in the simulation selector
- **Real-time Performance Graph**: Optional overlay showing runtime tick times over time
- **Performance Budget Visualization**: Shows how each runtime contributes to the 16.67ms frame budget

##### 3. Performance Event Integration
```typescript
// Extended simulation descriptor for performance monitoring
interface ISimulationDescriptor {
  // ... existing properties
  performance?: {
    warningThreshold?: number;        // Milliseconds (default: 6ms)
    criticalThreshold?: number;       // Milliseconds (default: 10ms)
    enableDetailed?: boolean;         // Enable allocation tracking
    budgetWeight?: number;            // Priority for frame budget allocation
  };
}

// New events for performance monitoring
export interface IStudioEventMap {
  // ... existing events
  "runtime-performance-detailed": AggregatedPerformanceSnapshot;
  "runtime-performance-warning": { runtimeId: string; threshold: number; actual: number };
  "runtime-performance-critical": { runtimeId: string; impact: 'frame-drop' | 'cascade-delay' };
  "runtime-budget-exceeded": { totalBudget: number; actualTime: number; contributors: RuntimePerformanceMetrics[] };
}
```

### Debugging Visualization Architecture

#### Current State Analysis
The existing debug system (`RigidBodyDebugSystem`) provides entity-level debug overlays with conditional processing. For the runtime switching framework, we need runtime-level debugging with state inspection and interactive controls.

#### Enhanced Debugging Requirements

##### 1. Runtime Debug Inspector
```typescript
interface IRuntimeDebugProvider {
  getRuntimeId(): string;
  getDebugState(): Record<string, unknown>;
  getDebugVisualization?(): {
    overlays: Array<{
      id: string;
      type: 'wireframe' | 'vector' | 'text' | 'marker';
      position?: [number, number, number];
      data: unknown;
    }>;
    metrics: Record<string, number>;
  };
  setDebugFlag?(flag: string, enabled: boolean): void;
}

// Extended simulation descriptor for debugging
interface ISimulationDescriptor {
  // ... existing properties
  debug?: {
    provider?: IRuntimeDebugProvider;
    defaultFlags?: Record<string, boolean>;
    inspectable?: boolean;           // Show in debug inspector
    overlayCapable?: boolean;        // Can render debug overlays
  };
}
```

##### 2. Debug Control Panel Integration
- **Runtime Debug Panel**: Toggle debug flags per runtime, shows current debug state
- **Debug Inspector Panel**: Tree view of runtime internal state with expandable sections
- **Debug Overlay Manager**: Central control for all debug visualizations from active runtimes
- **Cross-Runtime Debug Coordination**: Prevent overlay conflicts when multiple runtimes provide debug visualization

##### 3. Interactive Debug Features
```typescript
interface IDebugControlDescriptor {
  id: string;
  label: string;
  type: 'toggle' | 'slider' | 'button' | 'dropdown';
  runtimeId: string;
  handler: (value: unknown) => void;
  currentValue?: unknown;
  options?: { min?: number; max?: number; step?: number; choices?: string[] };
}

// Integration with IControlPanelProvider
interface IParameterGroupDescriptor {
  // ... existing properties
  debugControls?: IDebugControlDescriptor[];
}
```

##### 4. Debug Event Integration
```typescript
export interface IStudioEventMap {
  // ... existing events
  "runtime-debug-flag-changed": { runtimeId: string; flag: string; enabled: boolean };
  "runtime-debug-state-updated": { runtimeId: string; state: Record<string, unknown> };
  "debug-overlay-conflict": { conflictingRuntimes: string[]; overlayType: string };
  "debug-inspector-focus": { runtimeId: string; path?: string };
}
```

### UI/UX Integration Strategy

#### 1. Enhanced Simulation Selector
- Performance indicators next to runtime names (color-coded dots)
- Debug status indicators (debug icon when debug mode active)
- Quick performance metrics on hover/tooltip
- Warning badges for performance issues

#### 2. Expandable Debug/Performance Panels
- **Performance Dashboard**: Collapsible panel showing runtime performance graphs and metrics
- **Debug Control Center**: Panel for managing debug flags and inspecting runtime state
- **Cross-Runtime Diagnostics**: Shows interactions and conflicts between active runtimes

#### 3. Context-Sensitive Visualization
- Debug overlays only visible when corresponding runtime is active
- Performance warnings contextual to current simulation workload
- Smart overlay management to prevent visual clutter

### Integration with Existing Architecture

#### 1. Control Panel Provider Enhancement
```typescript
interface IControlPanelProvider {
  // ... existing methods
  getPerformanceMetrics?(): RuntimePerformanceMetrics;
  getDebugProvider?(): IRuntimeDebugProvider;
}
```

#### 2. Simulation Manager Extension
```typescript
interface ISimulationManager {
  // ... existing methods
  getPerformanceSnapshot(): AggregatedPerformanceSnapshot;
  enableDebugMode(runtimeId: string, flags?: Record<string, boolean>): void;
  disableDebugMode(runtimeId: string): void;
  getDebugState(runtimeId?: string): Record<string, Record<string, unknown>>;
}
```

#### 3. Event Bus Pattern Consistency
All performance and debug events follow existing event bus patterns with strongly-typed payloads and consistent naming conventions.

### Implementation Considerations

#### 1. Performance Impact
- Debug providers use lazy initialization and conditional processing
- Performance monitoring uses minimal overhead techniques (performance.now() wrapping)
- Optional detailed tracking only enabled in development builds

#### 2. Memory Management
- Debug overlay lifecycle tied to runtime lifecycle
- Performance metrics use circular buffers with configurable retention
- Automatic cleanup of debug resources on runtime deactivation

#### 3. Developer Experience
- Debug panels collapsible and dockable
- Performance metrics exportable for profiling
- Debug state serializable for bug reports

#### 4. Testing Strategy
- Mock debug providers for testing overlay management
- Performance regression tests for runtime switching overhead
- Debug event integration tests

---

## Summary & Recommendation

### Key Findings from Codebase Analysis

1. **Studio is ALREADY runtime-agnostic** via `RuntimeScheduler`
2. **Plugin system ALREADY supports multiple simulations** via descriptor generation
3. **Control panels ALREADY aggregate from multiple providers** 
4. **Runtime loops ALREADY have lifecycle management** (init/shutdown/register/unregister)
5. **Performance monitoring ALREADY exists** per-runtime via `RuntimeScheduler.getDiagnostics()`

### Evidence

**Runtime Switching Already Works:**
```typescript
// src/core/RuntimeScheduler.ts - EXISTING CODE
register(loop: IRuntimeLoopV2): void { /* adds any runtime */ }
unregister(id: string): void { /* removes runtime */ }
tick(dt: number): void { /* runs all active runtimes */ }
getDiagnostics(): { loops: Array<{id, priority, active, timing}> }
```

**Plugin Addition Already Works:**
```bash
# Current process - NO CORE CHANGES NEEDED:
mkdir src/plugins/my-simulation
echo "export class MySimPlugin { ... }" > src/plugins/my-simulation/index.ts  
npm run gen:plugins  # Auto-generates descriptors
# → New simulation available automatically
```

**Control Panel Aggregation Already Works:**
```typescript  
// src/studio/bootstrap.ts - EXISTING CODE
const providers = plugins.map(p => p.getControlPanelProvider()).filter(Boolean);
studio.ui.setupControlPanelsAggregated(providers); // Automatic aggregation
```

### Conclusion: **REJECT TASK 26**

This task proposes building complex infrastructure (`ISimulationDescriptor`, `SimulationManager`, ownership tagging, lifecycle hooks) to solve problems that:

1. **Don't exist** (Studio is not hardcoded to physics)
2. **Are already solved** (RuntimeScheduler handles multiple runtimes)  
3. **Would create duplication** (competing with existing PluginDescriptor system)

**Recommendation: Close this task and focus on real user problems.**

---
Generated by AI Assistant - Task analysis complete. Recommend closure.
