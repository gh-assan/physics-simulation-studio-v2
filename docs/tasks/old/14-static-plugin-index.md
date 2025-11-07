# Task 14: Static Plugin Index Generation

Status: 🆕 Proposed (Dynamic discovery path fully removed — clean replacement for Task 13 remaining scope)
Owner: AI Assistant
Depends On: (none) — prior dynamic discovery & fallbacks are deprecated and will be deleted
Supersedes: All dynamic discovery & readiness/event surfaces from Task 13 (`import.meta.glob`, manifest loaders, fallback registration)

## 1. Objective
Provide a deterministic, build-time generated static plugin index that:
- Eliminates runtime dynamic discovery complexity (dynamic system is fully removed, not retained as fallback)
- Guarantees compile-time failure for invalid exports
- Requires **zero manual code edits** when adding a new plugin folder (script generation only)
- Supplies plugin factories so constructor dependencies (physics/world/studio) are injected uniformly
- Establishes a clear readiness boundary immediately after static registration
- Enforces a clean codebase: all obsolete dynamic discovery code paths and files are deleted in this task (no deprecation layering)

## 2. Problem (Why Pivot)
Dynamic discovery + manifest loaders introduced unnecessary runtime surface area (events, readiness indirection, error aggregation) before business value is realized. With a small, curated plugin set, the cost exceeded the benefit. We now adopt a strict, static generation approach and permanently remove the dynamic code. Build-time static code generation provides:
- Deterministic ordering & reproducibility
- Early failure surfacing (TypeScript compile, not runtime throw)
- Simpler testability (import a list, assert contents)
- Reduced runtime branching (no fallback, no glob path risk)
- Cleaner surface: zero vestigial dynamic types or loader abstractions

## 3. Architecture Overview
### 3.1 Generated Descriptor File
`src/plugins/__generated__/plugin-descriptors.ts` (auto-generated – do not edit):
```ts
/* AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY
   Run: npm run gen:plugins
*/
import { RigidBodyPlugin } from '../rigid-body';
import { IPluginDescriptor } from '../../interfaces/IPluginDescriptor';

export const GENERATED_PLUGINS: IPluginDescriptor[] = [
  {
    id: 'rigid-body',
    displayName: 'Rigid Body Physics',
    exportName: 'RigidBodyPlugin',
    factory: ({ physicsEngine, world }) => new RigidBodyPlugin(physicsEngine, world)
  }
];
```

### 3.2 Descriptor Interface
`IPluginDescriptor`:
```ts
interface IPluginDescriptor {
  id: string;
  displayName: string;
  exportName: string;
  factory: (deps: { physicsEngine: PhysicsEngine; world: World; studio: IStudio }) => ISimulationPlugin;
}
```

### 3.3 Registry Loading
`PluginRegistry` gains (replacing prior auto discovery logic entirely):
```ts
registerGenerated(descriptors: IPluginDescriptor[]) {
  for (const d of descriptors) {
    const instance = d.factory({ physicsEngine: this.studio.physics, world: this.studio.world, studio: this.studio });
    this.registerPlugin(instance);
  }
  this.ready = true; // readiness established immediately after static registration
}
```

### 3.4 Generation Script
`scripts/generate-plugin-index.js` responsibilities:
1. Scan `src/plugins/*/` (exclude `__tests__`, `__generated__`).
2. Read optional `manifest.json` or `plugin.json` for explicit `main`, `exportName`, `displayName`.
3. Fallback inference:
   - main: `index.ts`
   - exportName: PascalCase(folder) + 'Plugin'
   - displayName: Title Case
4. Validate existence of entry file.
5. Produce stable, alphabetically ordered descriptor array.
6. Only rewrite file if content changes (avoid dirty working tree noise).
7. Fail (exit 1) on duplicate IDs, missing entry, or conflicting export definitions.
8. (Cleanup Guard) Verify no obsolete dynamic discovery files reappear (optional hash check / CI script may enforce removal).

Add npm script hooks:
```json
"scripts": {
  "gen:plugins": "node scripts/generate-plugin-index.js",
  "prebuild": "npm run gen:plugins"
}
```

## 4. Implementation Steps (TDD)
1. RED: Add `GeneratedPlugins.structure.test.ts` expecting non-empty array (Rigid Body present) & descriptor shape.
2. RED: Add `PluginRegistry.registerGenerated.test.ts` verifying:
   - Services wired & registry ready.
   - Deterministic order preserved.
3. Implement `IPluginDescriptor` + generator script (write failing tests first).
4. Implement `registerGenerated` in `PluginRegistry` (replace and physically remove prior dynamic auto discovery & fallback code — no retained compatibility branch).
5. Update `Studio.start()` to import generated descriptors and call `registerGenerated` (remove `autoRegisterPlugins` dynamic method usage entirely).
6. GREEN: Make tests pass.
7. Remove obsolete files and interfaces (see Section 7 Cleanup) in same changeset to guarantee no regress path.
8. Update docs (Task 13 supersedence + new README segment for adding plugins).

## 5. Acceptance Criteria
| Criterion | Requirement |
|-----------|-------------|
| Static generation | `gen:plugins` creates/updates `plugin-descriptors.ts` deterministically |
| Zero manual edits | Adding plugin folder + (optional) manifest then running script suffices |
| Early failure | Missing export/entry yields non-zero exit code in script |
| Deterministic order | Alphabetical by `id`; test asserts ordering |
| Registry readiness | `registerGenerated` sets `isReady()` true immediately |
| Coverage | ≥90% for static registration path & generator logic |
| Graceful empty set | If no plugins, registry ready emits single WARN (still no dynamic fallback) |
| Dynamic code removal | All dynamic discovery & manifest loader code deleted (verified in tests/CI) |

## 6. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Developer forgets to run generator | Prebuild hook + CI check that generated file is up to date |
| Stale descriptor file in PR | CI re-runs generator and fails on diff |
| Future bundle size growth | Future enhancement: lazy/dynamic import per descriptor (opt-in) |
| Factory dependency drift | Type signatures ensure compile-time detection |
| Accidental reintroduction of dynamic loader | Add test asserting absence of obsolete filenames & interfaces |

## 7. Cleanup & Rollback Strategy
### 7.1 Immediate Cleanup (Enforced This Task)
Delete the following obsolete dynamic discovery artifacts:
- `src/infrastructure/BrowserPluginManifestLoader.ts`
- `src/infrastructure/NodePluginManifestLoader.ts`
- `src/interfaces/IPluginManifestLoader.ts`
- `src/interfaces/IPluginManifest.ts`
- Any `PluginDiscovery` or related dynamic scanning utilities (if present)
- Remove dynamic importer & `autoRegisterPlugins()` logic from `PluginRegistry`

Tests/CI will assert these paths no longer exist. Any future need for dynamic loading would be implemented fresh, not by restoring deprecated code.

### 7.2 Rollback (If Absolutely Required)
Rollback would reintroduce dynamic discovery via a new task; we intentionally do NOT maintain a latent compatibility branch. Minimal rollback: re-create removed files from VCS history and swap `registerGenerated` calls back to a reintroduced `autoRegisterPlugins` method.

## 8. Follow-Up (Optional) Enhancements
- Add `enabled` flag in manifests.
- Add `priority` numeric field for custom ordering beyond alphabetical.
- Lazy plugin factory returning `Promise<ISimulationPlugin>` for heavy modules.
- Watch mode generation (`npm run gen:plugins -- --watch`).

## 9. Definition of Done
- All acceptance criteria satisfied.
- CI build fails if generator would produce a different file (consistency guard).
- Documentation updated (Task 13 references Task 14; README quickstart for adding a plugin).
- Code owners approve removal of dynamic runtime discovery.

## 10. Hard Constraints & Must-Do Requirements (Non-Negotiable)
Each item must be enforced (script/test). Failure blocks completion.

1. Static Path Supremacy: Only static generation path exists; dynamic discovery code removed.
2. Deterministic Generation: Same input FS -> identical file bytes (no timestamps or non-deterministic ordering).
3. Zero Manual Edits: Adding a plugin folder + running `npm run gen:plugins` is the only required step.
4. Duplicate ID Failure: Generation aborts on duplicate IDs with clear message.
5. Export Integrity: Missing or mismatched exportName triggers non-zero exit with remediation hint.
6. Alphabetical Ordering Guarantee: Enforced & tested.
7. One-Pass Registration: Each factory invoked exactly once; readiness flips only after success.
8. Coverage ≥90%: Static registration path + generator logic + cleanup guard tests.
9. No Core Plugin Knowledge: Core (other than generated descriptors) contains zero plugin class name literals.
10. Graceful Empty Set: Single WARN emitted; no dynamic fallback attempt.
11. Idempotent Script: Two consecutive runs without FS change produce zero diff.
12. Logger-Only Runtime Messages: No raw `console.*` in registration or factory code.
13. Clean Removal: Obsolete dynamic files absent; tests assert absence.
14. No Global State Leakage: Generated file exports constants only; no side effects.
15. Factory Purity: Factories perform only construction—no external mutations pre-registration.
16. CI Guard: Build fails if generator output outdated or removed files reappear.

---
Prepared: 2025-09-25
