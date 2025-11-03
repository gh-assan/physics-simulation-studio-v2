# Phase 6 Performance Watchlist

Metrics sampled weekly or per phase exit to ensure refactors do not degrade rendering or physics stability.

## Core Metrics
| Metric | Target | Notes |
|--------|--------|-------|
| Frame time p50 | < 17ms | 60 FPS baseline |
| Frame time p95 | < 25ms | Avoid jank spikes |
| Physics tick duration avg | < 5ms | Headless test harness |
| Effects update duration avg | < 2ms | Collision flash decay & visual effects |
| Registry size vs mesh count diff | == 0 | No orphaned entries |
| Light count | Stable per infrastructure mode | No duplication |

## Sampling Plan
- Lightweight instrumentation behind flag `ENABLE_PHASE6_METRICS`.
- Snapshot every 60 frames; log with prefix `PHASE6_METRICS:`.
- CI parser (future) to assert thresholds.

## Alert Thresholds
- p95 > 30ms for 3 consecutive snapshots → investigate
- Physics tick > 8ms avg → inspect integrators / loop changes
- Registry diff ≠ 0 → leak or cleanup regression
- Light count > expected for mode → duplicate infrastructure

## Tooling
Add helper in `test/helpers/performanceHelpers.ts` for frame sampling & summary stats.

## Future Enhancements
- Perf dashboard artifact per phase.
- Memory usage sampling (GC pause durations) if needed.
- Distinguish CPU vs GPU time once WebGL profiling accessible.
