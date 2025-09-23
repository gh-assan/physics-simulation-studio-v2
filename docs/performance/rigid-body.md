# Rigid Body Plugin Performance Guide (Planning Draft)

Status: Planning only – update once implementation lands.

## Goals
- Maintain 60 FPS with ≤ 1000 dynamic bodies on mid-tier hardware.
- Physics step average < 4 ms (1000 dynamic bodies scenario).
- Minimize allocations per frame (target zero in tight loops).

## Metrics to Emit (performance-stats extension)
```
{
  fps,
  frameTime,
  totalFrames,
  physicsStepMs,
  bodyCount,
  activeBodies,
  islandCount,
  broadPhasePairs
}
```

## Sampling Strategy
- Collect physics metrics every N frames (default 30) to reduce event pressure.
- Merge into existing `performance-stats` event payload.

## Optimization Practices
- Reuse vector objects for transform sync.
- Lazy instantiate debug helpers.
- Dedupe collision events per frame.
- Avoid traversing ECS entities more than once per frame for related concerns (combine passes where safe).

## Benchmark Scenarios (Planned Tests)
| Scenario | Bodies | Expected | Notes |
|----------|-------:|----------|-------|
| Falling Stack | 200 | Stable stack within 240 frames | Collision stability |
| Particle Drop | 1000 | <4 ms physics step avg | Stress broadphase |
| Sparse Large | 300 large shapes | <3.5 ms step | AABB cost |

## Tooling
- Optional script to run headless physics step timings (future).
- Potential integration with a simple micro-profiler wrapper.

## Open Items
- Decide threshold enforcement (warning vs failing test) for CI.

