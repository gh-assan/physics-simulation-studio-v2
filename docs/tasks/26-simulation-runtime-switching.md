# Task 26 – Simulation Selector & Runtime Switching Framework

Date: 2025-09-29  
Depends On: Task 24 (Core Boundary Hardening), Task 25 (Studio Boundary Hardening)  
Status: Draft (Generated)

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
1. Add interfaces (`ISimulationDescriptor`, `SimulationOwnerComponent`, `ISimulationManager`).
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

### Phase D – Snapshot Optionality
10. Introduce snapshot provider/consumer in physics descriptor (initial no-op) + test mock descriptor that echoes snapshot.

### Phase E – Diagnostics & Events
11. Add diagnostics API + performance measurement (tick duration per runtime).
12. Add `runtime-performance-warning` emission if tick > threshold.

### Phase F – Test & Guardrails
13. Jest tests: base switch, overlay add/remove, snapshot transfer, veto scenario, performance warning.
14. Pattern guard additions & architecture graph assertion.

### Phase G – Cleanup & Docs
15. Remove deprecated `plugin-changed` pathway.
16. Update docs (`plugin-loading.md`, new `runtime-switching.md`).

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

## Implementation Notes
- Use a simple ordered array for runtimes; insertion cost negligible for projected counts (<10).
- Consider future plugin manifest field: `capabilities: { providesPhysicsWorld: true }` to drive downstream renderer adaptation (defer).
- Maintain a `Map<simulationId, Set<entityId>>` updated on entity spawn/remove to accelerate cleanup.

## Open Questions
- Should we allow partial activation failure rollback beyond logging? (Initial: best-effort, log, continue.)
- Do we require transactional scene switching? (Deferred unless user workflow demands.)

---
Generated by AI Assistant – pending human review.
