# Object Registry Extension Plan

## Current State
`ObjectRegistry` provides id-based lifecycle for `THREE.Object3D` instances with event emission (`added`, `removed`, `disposed`). Consumers occasionally need typed meshes and future batch queries.

## Goal
Evolve registry in incremental phases during Phase 6C migration from `GraphicsManager.meshes` to a central service without destabilizing existing tests.

## Roadmap
### Phase 6C.1: Mesh Accessor
Add:
```ts
getMesh(id: string): THREE.Mesh | undefined {
  const obj = this.get(id);
  return obj instanceof THREE.Mesh ? obj : undefined;
}
```
Tests:
- returns mesh when underlying object is Mesh
- returns undefined for non-mesh object
- deterministic with repeated calls

### Phase 6C.2: VisualEffectsSystem Migration
- Replace direct `graphics.getMesh()` with `registry.getMesh()`.
- Add test: collision flash effect still applies & decays.

### Phase 6C.3: InteractionSystem Migration
- Replace optional graphics dependency with registry usage; fallback preserved for legacy adapter.

### Phase 6C.4: Removal & Cleanup
- Delete GraphicsManager mesh map & related observers.
- Update adapter to warn when legacy access attempted.

## Event Hooks (Future)
Introduce `onAdd` / `onRemove` typed hooks after stabilization to avoid tight coupling.

## Query API (Deferred)
Potential method: `find(predicate: (obj: Object3D) => boolean): string[]` for batch operations. Deferred to avoid premature complexity.

## Risks & Mitigations
| Risk | Mitigation |
|------|-----------|
| Accidental logic divergence | Keep determinism policy centralized |
| Visual effects timing regression | Integration test post-migration |
| Performance overhead from instanceof checks | Micro-benchmark; negligible vs creation cost |
| Adapter confusion | Clear deprecation warning with doc link |

## Testing Requirements
- Mesh accessor parity with previous GraphicsManager.getMesh usage.
- Effects & interaction tests green after each sub-phase.
- No leftover references to GraphicsManager.meshes by Phase 6C.4.

## Rollback Strategy
Rollback per sub-phase tag: `phase-6C1-done`, etc. Revert single commit if accessor causes instability.
