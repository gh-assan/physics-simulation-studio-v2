# Rigid Body Simulation Plugin

Production-ready plugin providing ECS-integrated rigid body physics with debug overlays, performance metrics, and schema-driven configuration.

## Key Features
- ECS Components: Position, Rotation, Velocity, PhysicsBody, Shape, ForcesQueue, DebugFlags
- Systems: Physics, Force Application, Debug, Metrics Sampler, Input
- Parameter schema driven (no ad-hoc UI wiring)
- Collision event emission with per-frame deduplication
- Performance metrics enrichment (`performance-stats` event)
- Debug overlay zero-cost gating when disabled

## Quick Run
```bash
npm install
npm run dev
# Open http://localhost:5173
```
Static preview:
```bash
npm run build
npm start  # http://127.0.0.1:8080
```

Full running & verification guide:
See `docs/running/rigid-body-simulation.md` (launch checklist, troubleshooting, validation flow).

## Manual Verification Checklist (Condensed)
1. Spawn cube → falls under gravity
2. Spawn second cube → collision observed
3. Adjust restitution → bounce changes
4. Enable debug → velocity vectors appear
5. Disable debug → overlays removed, no extra CPU
6. Metrics panel shows physicsStepMs & bodyCount
7. Apply force/impulse → velocity changes
8. Reset scene → bodies & overlays cleared

## Parameter Schema (Excerpt)
Defined in `parameterSchema.ts` (examples):
```ts
mass, friction, restitution,
linearDamping, angularDamping,
shape (cube|sphere|cylinder), size/radius/height,
initialVelocity { x,y,z },
spawnCount
```

## Events Used / Emitted
| Event | Direction | Purpose |
|-------|-----------|---------|
| collision | emit | Body contact pairs (deduped) |
| performance-stats | enrich | Adds physics metrics |
| rigid-body-debug | emit | Debug overlay stats |
| rigid-body-forces-applied | emit | Force batch count |
| scene-reset | subscribe | Cleanup resources |
| physics-settings-changed | subscribe | Gravity / timestep updates |

## Debug System Gating
When no `DebugFlags` present or all false:
- No overlay objects created
- No per-frame traversal beyond early exit
- Allocation discipline tests enforce stability

## Testing
Run only plugin tests:
```bash
npm test -- --testPathPatterns=src/plugins/rigid-body
```
Performance / threshold test file:
`__tests__/performance/PerformanceThresholds.test.ts`

## Validation (Phase 12)
A dedicated validation plan exists: `docs/tasks/12-rigid-body-validation.md` including:
- Allocation discipline test
- Deterministic gravity scenario
- Event contract enforcement
- Coverage ≥ 90%

## Internal File Map
| Path | Purpose |
|------|---------|
| `index.ts` | Plugin entry & system registration |
| `components/` | ECS component definitions |
| `systems/` | Physics, forces, debug, metrics, input systems |
| `RigidBodyCreationService.ts` | Factory / batch spawning logic |
| `RigidBodyRenderer.ts` | Mesh lifecycle & transform sync |
| `VelocityVectorRenderer.ts` | Debug velocity arrows |
| `parameterSchema.ts` | UI declarative config |
| `__tests__/` | Unit & integration tests |

## Troubleshooting Quick Ref
| Issue | Check |
|-------|-------|
| No gravity | `physics-settings-changed` event / gravity config |
| Missing params | `getParameterSchema()` return value |
| No collisions | Body placement & shape overlap tolerance |
| Metrics empty | `MetricsSamplerSystem.update()` registration order |
| Overlays stuck | Debug flags not toggled off / cleanup path |

## Future Extensions (Out of Scope Here)
- Joints / constraints
- Soft bodies / fluids
- Save/load persistence
- Network sync

---
Maintainer Notes: Keep test-first discipline for any evolution. All new params MUST enter through `parameterSchema.ts` and be covered by negative validation tests.
