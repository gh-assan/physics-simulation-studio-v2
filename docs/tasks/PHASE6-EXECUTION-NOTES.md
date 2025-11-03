
# Phase 6 Execution Notes - Complexity Analysis

**Date**: 2025-11-01  
**Status**: ⚠️ PAUSED FOR REPLANNING  
**Reason**: Animation loop management needs architectural decision

---

## 🔍 Discovery: Animation Loop Challenge

While attempting to execute Phase 6, I discovered that `GraphicsManager` handles more than just wrapping `RenderingContext`:

### GraphicsManager Responsibilities

1. **Scene/Camera/Renderer Management** ✅ Covered by RenderingContext
2. **Animation Loop Management** ⚠️ NOT in RenderingContext
   - `start()` - starts requestAnimationFrame loop
   - `stop()` - cancels animation frame
   - `addRenderCallback()` - registers frame callbacks
   - `removeRenderCallback()` - unregisters callbacks
3. **Visual Effects Attachment** ⚠️ Coupling issue
   - `attachVisualEffects()` - couples GraphicsManager to VisualEffectsSystem

### The Problem

`RenderingContext` is intentionally a **data/service hub**, not an animation loop manager. It doesn't have (and shouldn't have) start/stop/animation methods.

This means removing GraphicsManager requires deciding where the animation loop logic should live.

---

## 🎯 Architectural Decision Needed

### Option 1: Move Animation Loop to Studio
**Pros:**
- Simple, self-contained
- Studio already manages application lifecycle
- No new classes needed

**Cons:**
- Studio becomes responsible for low-level animation timing
- Mixes high-level orchestration with low-level rendering

### Option 2: Create FrameLoopManager Service
**Pros:**
- Clean separation of concerns
- Reusable across projects
- Can be added to RenderingContext as a service

**Cons:**
- New class to maintain
- More refactoring required

### Option 3: Keep GraphicsManager as "AnimationLoop" Wrapper
**Pros:**
- Minimal changes
- Clear separation: RenderingContext (data) + AnimationLoop (timing)

**Cons:**
- Defeats the purpose of Phase 6 (removing GraphicsManager)
- Still have two APIs

---

## 📊 Impact Analysis

### Files That Need Animation Loop Access
1. `src/studio/Studio.ts` - calls `graphics.start()`, `graphics.stop()`
2. `src/studio/frameLoop.ts` - calls `graphics.addRenderCallback()`, `graphics.start()`
3. Potentially others

### Files That Only Need Scene/Camera
1. `src/core/RenderOrchestrator.ts` - only needs scene/camera/renderer
2. `src/core/VisibilityOrchestrator.ts` - only needs scene
3. `src/core/InteractionSystem.ts` - only needs scene/camera
4. `src/core/VisualEffectsSystem.ts` - only needs scene (via meshes)
5. `src/core/PluginRegistry.ts` - only needs RenderingContext for service bag

---

## 💡 Recommended Approach

### High-Level Strategy
Incrementally hollow out `GraphicsManager` leveraging already existing services (`RenderingContext.infrastructure`, `selection`, `effects`, `registry`). Avoid inventing new redundant abstractions. Provide a short-lived compatibility layer only if external callers make phasing risky.

| Responsibility Map (Current → Target Owner)
| Concern | Current | Target (Existing) | Notes |
|---------|---------|-------------------|-------|
| Scene / Camera / Renderer access | GraphicsManager | `RenderingContext` | Already available; mandate context mode only |
| Animation loop (start/stop/callbacks) | GraphicsManager | `FrameLoopManager` | Extracted timing logic (deltaTime aware) |
| Camera controls (OrbitControls) | GraphicsManager | `CameraControlsService` | Already in context; remove duplicate setup |
| Mesh map + observers | GraphicsManager | `ObjectRegistry` | Use registry events (`added`/`removed`); retire local Map |
| Physics object creation helpers | GraphicsManager | Factory + `ObjectRegistry` | Small factory uses deterministic palette + registers object |
| Highlight selection | GraphicsManager | `SelectionService` | Replace legacy branch with direct service calls |
| Collision flash delegation | GraphicsManager | `VisualEffectsBus` | Drop `attachVisualEffects()` indirection |
| Infrastructure + mode & lights | GraphicsManager | `InfrastructureService` | Service already manages modes + light CRUD; delete duplicates |
| Deterministic color palette | Inline hash | `DeterministicPalettePolicy` | Ensure shared usage in physics factory |
| Legacy dual-mode (own scene) | GraphicsManager | Removed | Enforce single RenderingContext path |

### Phase Breakdown

#### Phase 6A – Frame Loop Extraction (NEW)
Objective: Move animation timing out of GraphicsManager.
Actions:
- Introduce / finalize `FrameLoopManager` (already present in repo) with deltaTime logic.
- Instantiate in `Studio` and wire existing frame callbacks (`frameLoop.ts`).
- Replace all direct `graphics.start/stop/addRenderCallback` calls with `frameLoop` equivalents.
- Keep GraphicsManager pass-through methods (deprecated) for transitional compatibility.
Exit Criteria:
- No non-deprecated code calls GraphicsManager for loop control.
Tests:
- Frame start/stop idempotency; deltaTime monotonic increase.
- Studio integration: starting Studio starts loop.
Rollback:
- Revert to previous GraphicsManager loop methods (adapter preserved).

#### Phase 6B – Remove Duplicated Infrastructure & Light Logic
Objective: Delete GraphicsManager `ensureInfrastructure`, light CRUD, and mode tracking (now redundant).
Actions:
- Replace calls to `graphics.ensureInfrastructure()` with proper `infrastructure.setMode()` or explicit `applyConfig`.
- Swap any direct light manipulation via GraphicsManager with `infrastructure.addLight/removeLight/updateLight`.
- Remove `infrastructureMode` field and related branching.
Tests:
- Mode switching and light CRUD verified through InfrastructureService only.
Exit Criteria:
- No invocation of GraphicsManager infrastructure/light methods in code or tests.
Rollback:
- Revert commit (low risk—pure deletion).

#### Phase 6C – Mesh Map Migration to ObjectRegistry
Objective: Replace internal `meshes: Map` + observer logic with `ObjectRegistry`.
Actions:
- Introduce a `createPhysicsMesh(id, type, position, size)` helper that builds geometry+material and registers via `registry.create` (tags optional).
- Replace `getMesh/removePhysicsObject/updateObjectTransform` usages with registry equivalents.
- Convert observer notifications to registry lifecycle events (`on("added")`, `on("removed")`).
Tests:
- Registry emits events on physics object creation/removal.
- Color determinism across differing creation orders (failing test becomes green).
Exit Criteria:
- No references to `graphics.getMesh()` or local `meshes` Map.
Rollback:
- Reinstate Map logic (captured in git) if unforeseen registry constraints arise.

#### Phase 6D – Highlight & Visual Effects Finalization
Objective: Remove highlighting and visual effects coupling.
Actions:
- Replace `highlightSelection` calls with `selection.select/deselect`.
- Remove `attachVisualEffects` + ensure direct bus usage.
Tests:
- Selection toggles highlight state (material or metadata) deterministically.
- Collision flashes lifecycle unaffected (duration decay).
Exit Criteria:
- No references to GraphicsManager highlight or attachVisualEffects.
Rollback:
- Reintroduce deprecated methods forwarding to services.

#### Phase 6E – Physics Object Factory Finalization
Objective: Consolidate physics object creation into helper factory + registry usage.
Actions:
- Ensure factory uses `DeterministicPalettePolicy` for base color assignment.
- Remove residual creation/update/remove helpers from GraphicsManager.
Tests:
- Geometry correctness & transform propagation through registry handle update.
Exit Criteria:
- No physics methods remain on GraphicsManager prototype.
Rollback:
- Re-add helpers pointing to factory if needed.

#### Phase 6F – Legacy Adapter / Deprecation Layer
Objective: Provide temporary compatibility layer.
Actions:
- Introduce `LegacyGraphicsAdapter` implementing `IGraphicsManager` but delegating to new services.
- Mark all methods `@deprecated` with removal target version.
- Update consumer imports to use services directly where feasible.
Tests:
- Adapter calls underlying services (spy verification).
Exit Criteria:
- Minimal or zero adapter usage in current code (only external integrators if any).
Rollback:
- Continue using adapter until stable.

#### Phase 6G – Full Removal
Objective: Delete GraphicsManager + interface.
Actions:
- Remove `src/core/GraphicsManager.ts` and `IGraphicsManager` (or reduce to aliasing service types if external API contract matters).
- Clean docs, migration guides, changelog entry.
- Update `IStudio` to expose explicit service properties (`frameLoop`, `renderingHost`, `meshRegistry`, `lighting`, `infrastructure`, `selection`, `effects`).
Tests:
- Full suite green; type coverage not regressed.
Exit Criteria:
- No imports or symbol references remain.
Rollback:
- Restore adapter from git tag (phase-6F) if regression discovered.

### Test Plan Summary (Updated)
Key new / adjusted tests:
- 6A: FrameLoop deltaTime accuracy; multiple callbacks ordering.
- 6B: InfrastructureService only path (mode switch, light CRUD); ensure no legacy duplicates.
- 6C: ObjectRegistry lifecycle events (added/removed); deterministic color order test.
- 6D: SelectionService highlighting vs previous legacy pathway; VisualEffectsBus collision flash restore.
- 6E: Physics factory geometry & transform update via registry handle.
- 6F: (Optional) Compatibility wrapper if retained; spy delegation tests.
- 6G: Negative import (GraphicsManager removed) + API surface snapshot.
Edge Cases:
- Headless / NullRenderer contexts: infrastructure & effects no-op safely.
- Rapid start/stop loop idempotency.
- Registry remove non-existent id silent.
- Visual effect duration restore exactly once.

### Risks & Mitigations (Revised)
| Risk | Mitigation | Detection |
|------|------------|-----------|
| Missed hidden usage of removed GraphicsManager APIs | Grep + temporary warning stubs during phase removal | CI log / grep report |
| Loop timing regression (deltaTime instability) | Add tolerance assertions & perf micro benchmark | Automated test threshold |
| Color determinism regression | Single dedicated test (order variation) | Test failure early |
| Double infrastructure setup | Remove duplicate calls; assert expected light/grid counts | Infrastructure assertion test |
| Visual effects update not called post-loop extraction | Ensure FrameLoop registers `effects.update(deltaTime)` | Integration test (collision flash restore) |

### Rollback Checkpoints
Tags: `phase-6A-done`, `phase-6B-done`, ..., `phase-6F-adapter`. Each phase merges only after green tests & safety checks. Reverting means checking out last stable tag.

### Immediate Next Actions
1. Implement Phase 6A wiring (`FrameLoopManager` in `Studio`; deprecate loop methods in GraphicsManager).
2. Add deltaTime frame loop test + update failing color determinism test (Phase 6C prep).
3. Run safety tasks: `npm run pre-change` then targeted test subset.
4. Commit with `npm run safe-commit` (tag `phase-6A-done`).

### Decision Record
Selected Option: Option 2 (FrameLoopManager Service) → Enables future reuse & clean separation.
Reason: Reduces `Studio` bloat; makes GraphicsManager removal tractable; aligns with existing service direction.

### Deprecation Policy
- All GraphicsManager methods replaced receive `@deprecated` JSDoc with scheduled removal (Phase 6G).
- Lint rule (optional) to flag new imports of `GraphicsManager` after Phase 6C.

### Documentation Tasks
- Add `frame-loop.md` deep dive (existing services already documented).
- Update migration guide `graphicsmanager-to-renderingcontext.md` with actual service mapping (Registry replaces mesh map).
- Remove references to non-existent future services (LightingService, EntityMeshRegistry) from any earlier docs.
- Changelog entry on Phase 6G removal.

---

---

## 🚦 Current Status

### Completed
- ✅ IStudio interface updated (local, not committed)
- ✅ Identified animation loop challenge
- ✅ Documented architectural decision needed

### Blocked
- ⚠️ Cannot proceed with atomic commit until animation loop is handled
- ⚠️ `safe-commit` requires passing build
- ⚠️ Current changes cause 4 build errors

### Next Steps
1. **DECISION REQUIRED**: Choose animation loop approach (Option 1, 2, or 3)
2. Implement chosen approach
3. Then proceed with GraphicsManager removal

---

## 🔄 Alternative: Simpler Approach

### Keep GraphicsManager, Rename to RenderingHost
Instead of removing GraphicsManager entirely:
1. Keep the class but simplify it
2. Have it own RenderingContext + animation loop
3. Rename to `RenderingHost` or `RenderingCoordinator`
4. Clear API: RenderingContext (services) + RenderingHost (lifecycle)

This acknowledges that animation loop management is a legitimate concern that needs a home.

---

## 📝 Recommendation to User

Phase 6 as originally conceived needs refinement. The discovery that GraphicsManager handles animation loop management means we need an architectural decision before proceeding.

**Options:**
1. **Pause Phase 6**, create Phase 6A (extract animation loop), then resume
2. **Simplify Phase 6** to keep GraphicsManager but clean it up
3. **Pivot** to a different phase that's less risky

**My recommendation**: Pause and create a FrameLoopManager first. This gives us clean separation and makes the eventual GraphicsManager removal trivial.

---

**Waiting for user input on preferred approach.**

> Updated: Architectural decision logged (FrameLoopManager path). Proceeding with Phase 6A implementation next unless overridden.
