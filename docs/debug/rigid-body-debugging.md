# Rigid Body Debugging Guide (Planning Draft)

Status: Planning only – revise after implementation.

## Debug Features (Planned)
- Toggle overlay (publishes `rigid-body-debug-toggled`).
- Velocity vectors (Three.js ArrowHelper pool).
- AABB wireframes.
- Center of mass sphere markers.
- Collision flash highlight (subscribe to `collision`).

## Event Bus Usage
| Event | Direction | Usage |
|-------|-----------|-------|
| rigid-body-debug-toggled | UI -> Systems | Enables/Disables overlay work |
| collision | Physics -> UI | Triggers highlight & possible sound/log |
| performance-stats | Metrics -> Panel | Show physics-specific fields |
| scene-reset | Global -> Plugin | Clear meshes, bodies, debug artifacts |

## Inspecting Events
Use `ApplicationEventBus.getDiagnosticsSnapshot()` to see subscriber counts; exposed in a future diagnostics panel.

## Debug Workflow Example
1. Enable overlay (UI sets flag, emits `rigid-body-debug-toggled`).
2. Run simulation; overlay system draws vectors/AABBs every frame or every N frames.
3. Observe collisions – entities briefly tinted.
4. Disable overlay – system stops updating and disposes transient helpers.

## Common Issues & Remedies (Anticipated)
| Symptom | Likely Cause | Remedy |
|---------|--------------|--------|
| Bodies not moving | Physics system not registered or gravity zero | Verify plugin systems & gravity event |
| No collision events | Dedup logic too aggressive | Inspect pair key generation in test harness |
| Performance drop when debug on | Excess allocations of helpers | Implement pooling & frame skipping |
| Mesh drift vs physics | Transform sync order wrong | Ensure sync occurs post physics step |

## Logging Conventions
Prefix rigid-body logs with `RB:` (e.g., `RB: collision a=E1 b=E2`). Avoid verbose per-frame logs unless debug flag active.

## Future Enhancements
- Narrow-phase contact visualization.
- Joint constraint debug lines.
- Per-entity inspector linking Rapier body properties.

