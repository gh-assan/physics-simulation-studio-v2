## Runtime Performance Optimization

### Overview
This document captures current strategies and instrumentation points for maintaining smooth frame rates as additional simulation runtimes are added.

### Frame Budget Targets
- 60 FPS target ⇒ ~16.67 ms total frame budget.
- Core orchestration (Studio + scheduling) should remain < 1.5 ms.
- Each individual runtime loop ideally < 4 ms (soft), alert at > 6 ms sustained.

### Instrumentation
1. RuntimeScheduler Profiling
   - Wrap each loop `tick(dt)` in timing using `performance.now()`.
   - Maintain per-loop metrics: `lastMs`, `maxMs`, `avgMs` (rolling window), `frames`.
   - Publish aggregated metrics via `eventBus.publish("runtime-performance", { loops, fps })` at a throttle interval.

2. ECS System Timing (Planned)
   - Physics loop adapter will internally time ECS `world.run()` and provide sub-breakdown when enabled (dev flag only).

### Optimization Playbook
| Symptom | Likely Cause | Remediation |
|---------|--------------|------------|
| Spikes in one loop | Large allocations / GC or O(N^2) path | Profile allocations, incrementalize heavy work |
| Uniform slowdown | Too many loops active | Pause / deactivate low-priority loops dynamically |
| High render time | Excess object3D churn | Introduce object pooling / avoid geometry recreation |
| UI input lag | Main thread saturation | Defer non-critical analytics to `requestIdleCallback` |

### Configuration Knobs (Planned)
- `STUDIO_PROFILE_LOOPS=1` environment flag (test & dev) to enable verbose metrics.
- Dev console helper: `__studio.runtimeDiagnostics()` returns current snapshot.

### Future Enhancements
- Web Worker offloading for non-render-critical loops.
- GPU timing via EXT_disjoint_timer_query for renderer cost profiling.
- Automated performance regression test harness (headless time-slicing simulation).

---
Document Status: Draft (will evolve with Task 25+26 runtime abstraction work).
