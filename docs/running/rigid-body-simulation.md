# Running the Rigid Body Simulation (Phase 11 / Validation Phase 12)

This guide helps you launch the Physics Simulation Studio in the browser, verify that the Rigid Body Simulation Plugin is active, and confirm that debugging, performance metrics, and parameter controls are functioning.

## 1. Prerequisites
- Node.js (LTS 18+ recommended)
- Clean install:
  ```bash
  npm install
  ```
- All tests passing (optional but recommended):
  ```bash
  npm test
  ```

## 2. Start the Development Server
Use Vite for hot-reload development:
```bash
npm run dev
```
Default URL:
```
http://localhost:5173
```
If port is occupied, Vite will choose another and log it.

### Alternative: Static Preview
To serve the built output (after `npm run build`):
```bash
npm run build
npm start
```
Then open:
```
http://127.0.0.1:8080
```

## 3. Launch Verification Checklist
Once the page loads, verify in order:
1. Scene renders (default camera, background, any initial grid / environment objects)
2. UI panels (parameter inspector, performance stats panel) are visible
3. No console errors in DevTools (open Console tab)
4. Plugin registered (see below for diagnostics)

## 4. Verifying the Rigid Body Plugin Loaded
Open DevTools Console and type (if a global diagnostics helper exists—otherwise rely on UI feedback). For now rely on UI interactions:
- Create a physics entity via the creation UI (Position, Shape, PhysicsBody appear in inspector)
- Adjust mass / friction / restitution → observe changes in behavior (e.g., bouncier restitution)
- Add multiple entities (spawnCount parameter if supported)

## 5. Parameter Schema UI Validation
The parameter inspector should expose (or via creation dialog):
- mass, friction, restitution
- linearDamping, angularDamping
- shape (cube/sphere/cylinder) + conditional size / radius / height inputs
- initialVelocity (vector fields)
- spawnCount (batch creation)
If a field is missing:
- Confirm `parameterSchema.ts` defines it
- Ensure schema consumer (UI system) calls plugin's `getParameterSchema()` after plugin registration

## 6. Basic Physics Behavior Test (Manual)
1. Spawn a cube above origin (e.g., y=5)
2. It should fall under gravity
3. Spawn a second cube slightly offset → they should collide (observe separation)
4. Increase restitution → collisions become bouncier
5. Apply an impulse (if force UI or debug action exists) → body trajectory changes

## 7. Collision Event Visibility
If there is a collision/highlight or console diagnostic (depends on implementation):
- Entities may flash or be outlined (if highlighting integrated)
- If a performance or debug panel logs collisions, verify an increment

If not visible:
- Check tests confirm collision event emission (`collision` event)
- Optionally add temporary log in `RigidBodyPhysicsSystem` for debugging (remove after)

## 8. Performance Metrics Panel
Metrics should update periodically (every N frames):
Expected physics fields (from `MetricsSamplerSystem`):
- physicsStepMs
- bodyCount
- activeBodies
- islandCount (if available)
- broadPhasePairs

Troubleshooting:
- If metrics missing physics fields: ensure metrics sampler system is registered before or alongside debug system
- Verify event name: `performance-stats`

## 9. Debug Overlays
Enable debug mode (via debug UI toggle or adding a `DebugFlags` component through UI if exposed):
- Velocity vectors should appear for bodies (arrows)
- Disable debug → overlays disappear & no updates should occur

Zero-cost gating check (manual approximation):
- Open Performance Profiler (Chrome DevTools > Performance)
- Record a short capture with debug off → note scripting time
- Toggle debug on → overlays appear → small scripting delta expected
- Toggle debug off → returns near baseline

## 10. Force / Impulse Application
If an Input or Force Application control is exposed:
- Select an entity
- Apply force/impulse via UI button or debug action
- Verify change in linear velocity direction/magnitude

## 11. Scene Reset
Trigger scene reset (if UI button available):
- All spawned rigid bodies removed
- Performance counts reset
- No orphaned overlays

## 12. Common Issues & Fixes
| Symptom | Likely Cause | Resolution |
|---------|--------------|-----------|
| UI missing physics parameters | Schema not returned or UI not refreshing | Check `getParameterSchema()` and inspector system init order |
| No bodies falling | Physics system not registered or gravity zero | Confirm plugin `register()` invoked, verify gravity settings |
| Collision not observed | Bodies not contacting or collision events ignored | Drop bodies closer; add temporary logging in physics system |
| Metrics fields missing | Metrics system not sampling or event not merged | Ensure `MetricsSamplerSystem.update()` called and event bus subscription correct |
| Debug overlays never appear | Debug flags never set | Add entity with `DebugFlags` or enable via UI toggle |
| High per-frame allocations | Debug mode left on or object reuse missing | Run allocation discipline test; ensure overlays gated |

## 13. Automated Test Cross-Check
Before manual run you can rely on:
```bash
npm test -- --testPathPatterns=src/plugins/rigid-body
```
To specifically re-run performance thresholds:
```bash
npm test -- --testPathPatterns=PerformanceThresholds.test.ts
```

## 14. Recommended Dev Workflow
1. Run dev server (`npm run dev`)
2. Keep tests in watch mode in another terminal (optional):
   ```bash
   npx jest --watch --testPathPatterns=rigid-body
   ```
3. Iterate on UI/behavior
4. Periodically run full suite before commits:
   ```bash
   npm run safety-check
   ```

## 15. Next (Phase 12) Validation Hooks
During the validation phase you’ll add:
- Allocation instrumentation (macro result in validation report)
- Deterministic scenario harness for reproducibility
- Event whitelist assertion test

## 16. Quick Sanity Script (Optional)
If you add a small diagnostic script (future idea) you could expose:
```ts
(window as any).rbDiag = () => ({ /* counts, recent step time */ });
```
Then in console:
```js
rbDiag()
```

## 17. Support & Logging
- All logging should route through shared logger abstraction
- If silent failure: temporarily elevate log level to DEBUG

---
**Goal:** After following this guide you visually confirm physics, collisions, debug overlays, and performance metrics without modifying core plugin code.
