## Task 19: Modern Code Quality Tooling Setup (REVISED)

Status: IN PROGRESS (incremental rollout)  
Owner: AI Assistant (handover to maintainer)  
Created: 2025-09-27  
Revised: 2025-09-27 (initial) / Progress Update: 2025-09-27 (mid-cycle stabilization)

Goal: Provide **simple, high-impact** code quality tools for this TypeScript/Vite/Jest physics simulation project. Focus on modern, fast tools with minimal setup overhead and *incremental adoption to avoid overwhelming noise*.

---
### 🔍 Current Adoption Snapshot (Reality vs Plan)

| Area | Status | Notes |
|------|--------|-------|
| Biome Formatter | ✅ Enabled project-wide | Full formatting + import ordering sweep committed |
| Biome Linter | ✅ Minimal + incremental rules | `correctness.noUnusedVariables`, `correctness.noConstantCondition`, `suspicious.noDoubleEquals`, `suspicious.noDuplicateCase` |
| Biome Full Rule Set | ⏳ Deferred | Will layer in 1–2 low-noise rule groups per cycle (performance/complexity later) |
| ESLint (legacy) | ✅ Retained | Kept for continuity; Biome added additively, not replacing yet |
| knip | ✅ Installed & baseline captured | `knip-baseline.json` created (deferred cleanup) |
| type-coverage | ✅ Threshold ratcheted | Actual ~92.5%; threshold raised from 85% → 90% |
| dependency-cruiser | ✅ Initial check run | No circular dependencies detected; config present |
| semgrep | ⏳ Deferred (not installed) | Pivoted to ESLint security plugin interim; Semgrep baseline deferred |
| Security (ESLint plugin) | ✅ Minimal baseline | `eslint-plugin-security` integrated; noisy rule suppressed in tests |
| Security (npm audit) | ⏳ Ad hoc only | Formal gating not yet added |
| CI Integration | ⏳ Not yet | Will integrate after stabilizing minimal Biome rules |

**Baseline / Quality Artifacts in Repo:**
- `knip-baseline.json` (cleanup deferred)
- `type-coverage.json` (threshold = 90, actual >92%)
- Biome config (`biome.json`) with correctness + suspicious subset
- Generator stabilization: `plugin-descriptors.ts` now emitted in Biome-stable format (no recurring diffs)
- ESLint security plugin + test overrides
- Full formatting + unused variable remediation commits

**Rationale for Incremental Lint Rollout:** Starting Biome with all rule families (`correctness`, `performance`, `complexity`, etc.) would have produced high diagnostic volume and churn. Instead we: (1) normalized formatting/imports first, (2) enabled a *single* correctness rule to establish pipeline safety, (3) validated zero test regressions, (4) prepared a path to gradually add more rules with measured diff size.

---
### 1. 🎯 Essential Tools (High ROI, Low Effort)

**Modern Linting & Formatting:**
- **🔥 Biome** - All-in-one tool (replaces ESLint + Prettier, 35x faster)
- OR **ESLint + Essential Plugins** (if staying with current setup)
  - `eslint-plugin-security` - Security patterns
  - `eslint-plugin-sonarjs` - Code smells, complexity
  - `eslint-plugin-import` - Import/export issues

**Dead Code & Dependencies:**  
- **knip** - Find unused files, exports, dependencies (modern choice)
- **depcheck** - Unused/missing package dependencies

**Type Safety:**
- **type-coverage** - Measure TypeScript strictness %

**Architecture:**
- **dependency-cruiser** - Circular dependencies, architecture rules

**Security:**
- **npm audit** (built-in) - Vulnerability scanning
- **semgrep** - Advanced pattern-based security analysis

---
### 2. 🔧 Quick Setup (Modern Approach)

**Option A: Modern Stack (Recommended)**
```bash
# Replace ESLint + Prettier with Biome (one tool, faster)
npm i -D @biomejs/biome

# Essential analysis tools
npm i -D knip type-coverage dependency-cruiser semgrep
```

**Option B: Enhance Current ESLint Setup**
```bash
# Keep existing ESLint, add quality plugins
npm i -D eslint-plugin-security eslint-plugin-sonarjs eslint-plugin-import

# Analysis tools
npm i -D knip type-coverage dependency-cruiser semgrep
```

---
### 3. 📋 Tool Configurations & Usage

**Biome Setup (Chosen Path - Incremental):**
```bash
# Initialize Biome config
npx @biomejs/biome init
```
Current `biome.json` (active subset):
```jsonc
{
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": false,
      "correctness": {
        "noUnusedVariables": "error",
        "noConstantCondition": "error"
      },
      "suspicious": {
        "noDoubleEquals": "error",
        "noDuplicateCase": "error"
      },
      "style": {}
    }
  },
  "formatter": { "enabled": true }
}
```
Target (illustrative end-state – phased):
```jsonc
{
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": false,
      "correctness": { "all": true },
      "suspicious": { "all": true },
      "performance": { "all": true },
      "complexity": { "noExcessiveCognitiveComplexity": "warn" }
    }
  }
}
```

**ESLint Enhancement (if keeping current setup):**
Add to existing `.eslintrc.json`:
```jsonc
{
  "plugins": ["security", "sonarjs", "import"],
  "extends": [
    "./node_modules/gts/",
    "plugin:security/recommended-legacy",
    "plugin:sonarjs/recommended",
    "plugin:import/typescript"
  ],
  "rules": {
    "security/detect-object-injection": "off",  // too noisy
    "sonarjs/cognitive-complexity": ["warn", 15],
    "import/no-unused-modules": "error"
  }
}
```

**knip Configuration:**
```json
{
  "$schema": "https://unpkg.com/knip/schema.json",
  "entry": ["src/index.ts", "vite.config.ts", "jest.config.js"],
  "project": ["src/**/*.ts", "test/**/*.ts"],
  "ignore": ["dist/**", "coverage/**"],
  "ignoreDependencies": ["@types/*"]
}
```

**dependency-cruiser Quick Setup:**
```bash
npx depcruise --init
```
Minimal `.dependency-cruiser.js`:
```js
module.exports = {
  options: { 
    tsConfig: { fileName: 'tsconfig.json' },
    progress: { type: 'cli-feedback' }
  },
  forbidden: [
    { name: 'no-circular', from: {}, to: { circular: true } },
    { name: 'no-core-to-plugins', from: { path: '^src/core' }, to: { path: '^src/plugins' } }
  ]
};
```

**type-coverage Setup:**
```json
{
  "atLeast": 85,
  "detail": true,
  "ignoreFiles": ["**/*.test.ts", "**/*.d.ts"]
}
```

---
### 4. 🚀 Quick Start Commands

**Daily Quality Check:**
```bash
# Modern stack (Biome)
npx @biomejs/biome check --write ./src
npx knip
npx type-coverage --detail
npm audit --audit-level=high

# Or with ESLint
npx eslint . --fix
npx knip
npx type-coverage --detail  
npm audit --audit-level=high
```

**Weekly Deep Analysis:**
```bash
npx depcruise src --output-type err
semgrep --config=p/security-audit --config=p/javascript src/
npx depcheck
```

**One-Time Setup Verification:**
```bash
# Check what each tool finds initially
npx knip --reporter json > knip-baseline.json
npx type-coverage --detail > type-coverage-baseline.txt
npx depcruise src --output-type json > dependency-analysis.json
```

---
### 5. 🔧 Integration with Existing Workflow

**Add to package.json scripts:**
```json
{
  "scripts": {
    "quality:check": "biome check .",
    "quality:fix": "biome check --write .",
    "quality:unused": "knip",
    "quality:types": "type-coverage --detail",
    "quality:deps": "depcruise src --output-type err",
    "quality:security": "npm audit --audit-level=high && semgrep --config=p/security-audit",
    "quality:all": "npm run quality:check && npm run quality:unused && npm run quality:types && npm run quality:deps"
  }
}
```

**VS Code Integration (.vscode/extensions.json):**
```json
{
  "recommendations": [
    "biomejs.biome",
    "ms-vscode.vscode-typescript-next"
  ]
}
```

---
### 6. 🎯 Priority Actions (Planned vs Completed)

| Phase | Planned | Actual Status | Notes |
|-------|---------|---------------|-------|
| Week 1 | Install & run knip; remove dead code | Partially Done | Installed + baseline saved; cleanup deferred to avoid noisy PR |
| Week 2 | Add type-coverage baseline | Done | Baseline 92.50% (>85% threshold) |
| Week 3 | Add dependency-cruiser & fix cycles | Done (no cycles) | Config in place; enforcing later in CI |
| Week 4 | Security scanning (audit + semgrep) | Partial (tools installed) | Semgrep baseline not yet executed |
| Later | Consider Biome migration | In Progress | Formatter + first linter rule active |

Incremental Biome adoption moved earlier than original “Later” because formatting normalization was a low-risk mechanical win.

**Immediate Impact Commands:**
```bash
# Find dead code (5 min setup)
npm i -D knip && npx knip

# Check TypeScript coverage (2 min)
npm i -D type-coverage && npx type-coverage --detail

# Security scan (3 min)
npm audit --audit-level=moderate
```

---
### 7. 📊 Success Metrics

- **Unused Code**: < 5 unused exports (track with `knip`)
- **Type Safety**: > 85% type coverage (track with `type-coverage`)
- **Architecture**: 0 circular dependencies (track with `dependency-cruiser`)
- **Security**: 0 high/critical vulnerabilities (track with `npm audit`)
- **Dependencies**: All dependencies actually used (track with `depcheck`)

---
### 8. ⚠️ Common Pitfalls & Solutions

**Problem**: Too many false positives  
**Solution**: Start with conservative configs, gradually tighten

**Problem**: Tools conflict with existing setup  
**Solution**: Use tool-specific ignore patterns, not global disables

**Problem**: Slow CI builds  
**Solution**: Run heavy analysis (semgrep) weekly, not on every commit

**Problem**: Team resistance  
**Solution**: Show before/after metrics, fix issues incrementally

---
### 9. 📝 Implementation Checklist (Updated With Progress)

**Phase 1: Quick Wins**
- [x] Install knip: `npm i -D knip`
- [x] Capture knip baseline: `npx knip --reporter json > knip-baseline.json`
- [x] Remove obvious dead code (initial pass: deleted `IFileSystemService.ts`, pruned `LoggerInstance` re-export, removed `MASS_COLOR_FLAG`)
  - Remaining flagged types/exports (e.g., reflective interface scaffolding like `ISceneBuilderContract`, serialization contracts) intentionally retained pending broader refactors.
  - Fresh scan (`knip-fresh.json`) confirms removed file gone; next step will be adding a gating script to fail only on *new* unused exports vs baseline.
- [x] Install type-coverage: `npm i -D type-coverage`
- [x] Establish baseline: `npx type-coverage --detail > type-coverage-baseline.txt`
- [ ] Run `npm audit --audit-level=high` and fix critical vulnerabilities (Deferred)

**Phase 2: Architecture**
- [x] Install dependency-cruiser: `npm i -D dependency-cruiser`
- [x] Initialize config & run: no cycles detected
- [ ] Enforce architecture rules in CI (Planned)

**Phase 3: Security & Quality**
- [x] Adopt Biome formatter (mechanical reformat complete)
- [x] Enable unused variable rule
- [x] Add second correctness rule (`noConstantCondition`)
- [x] Add initial suspicious rules (`noDoubleEquals`, `noDuplicateCase`)
- [x] Add `quality:all` script (biome + knip + type-coverage + depcruise)
- [x] Integrate ESLint security plugin interim
- [ ] Semgrep baseline (deferred / evaluate necessity)

**Phase 3.5: Editor & Workflow Enhancements (NEW)**
- [x] Add VS Code extension recommendations (`.vscode/extensions.json`)
- [x] Integrate Biome run into `safety-check` pipeline
- [x] Add individual quality scripts: `quality:unused`, `quality:types`, `quality:deps`, `quality:security`
- [x] Add GitHub Actions workflow `quality.yml` (non-fatal security audit for now)

**Phase 4: Automation**
- [x] Integrate selected Biome rules into `safety-check` (done: `lint:biome` added)
- [x] Introduce pre-commit hook enhancement (Biome quick check + knip gate before safety-check)
- [ ] Add CI quality gates (fail on new unused exports / type regresses / cycles)
  - Implemented locally: `scripts/knip-gate.js` ensures no NEW unused files.
  - CI gating next: replicate gate logic in workflow & enforce when noise level stable.

**Phase 5: Refinement (Updated)**
- [ ] Prune unused dependencies & devDependencies (guided by knip)
- [ ] Remove unused exports / types (or justify & add inline comments)
- [ ] Raise type coverage gate to 93% (after removing dead types)
- [ ] Evaluate removal or minimization of legacy ESLint (keep only security / niche rules if any remain)
- [ ] Introduce selective performance/complexity rules (e.g., `performance.noAccumulatingSpread`, eventual complexity guard)

---
### 10. 🔗 Key Resources

- **Biome**: https://biomejs.dev/ (Modern ESLint+Prettier replacement)
- **knip**: https://knip.dev/ (Find unused code & dependencies) 
- **type-coverage**: https://github.com/plantain-00/type-coverage
- **dependency-cruiser**: https://github.com/sverweij/dependency-cruiser
- **semgrep**: https://semgrep.dev/ (Advanced security scanning)

---
### 11. ✅ Immediate Next Steps (Actionable)

1. (Done) Second correctness + initial suspicious rules
2. Monitor CI `quality.yml` workflow stability (adjust to fail on quality deltas later)
3. Decide Semgrep vs stick with ESLint security until broader rule set matured
4. Prune unused deps & exports (batch PR with clear before/after stats)
5. Enforce architectural + coverage + lint gates in CI (convert audits from informative → failing when stable)
6. Add performance/complexity rule subset (start with warnings) – monitor noise
7. Ratchet type coverage 90% → 93% (only after dead code purge)
8. Optional: Introduce flake monitor script to detect intermittently failing tests
9. Document “generator-stabilized” policy for any new generated sources

**Stretch (after above):** Introduce performance/suspicious rule families gradually; wire minimal gating into CI.

---
END OF REVISED TASK 19 RECOMMENDATIONS

---
### 12. 🧬 Duplication & Complexity (Incremental Addition)

Added (Date: 2025-09-27, incremental after initial rollout):

| Capability | Tool | Status | Notes |
|------------|------|--------|-------|
| Duplicate Code Detection | jscpd | ✅ Integrated | Baseline + gating script (new-only) |
| Cognitive Complexity Warnings | eslint-plugin-sonarjs | ✅ Active | `sonarjs/cognitive-complexity` (warn @ 15) |
| Identical Function Detection | sonarjs | ✅ Active | `sonarjs/no-identical-functions` (error) |

Rationale: We treat existing duplication and high complexity as legacy debt; *we only fail builds or commits when NEW duplication appears* (same strategy as unused code). This avoids blocking unrelated work while preventing regression.

Implementation Artifacts:
1. `devDependencies`: `eslint-plugin-sonarjs`, `jscpd`
2. ESLint config (`.eslintrc.json`) updated with:
  - `plugins: ["security", "sonarjs"]`
  - Rules: 
    - `sonarjs/cognitive-complexity: ["warn", 15]`
    - `sonarjs/no-identical-functions: "error"`
3. `package.json` scripts:
  - `dup:scan`: runs jscpd across `src` + `test` with JSON+HTML reporters
  - `dup:baseline`: captures current report as `duplication-baseline.json`
  - `dup:gate`: executes gating script
4. Gate Script: `scripts/duplication-gate.js`
  - Re-runs jscpd (JSON only) → loads baseline → fingerprints duplicate pairs → fails on any new fingerprint
5. Baseline File: `duplication-baseline.json` (checked in after first capture)
6. Pre-Commit Hook Update (`.githooks/pre-commit`): runs duplication gate after knip gate

Fingerprint Strategy:
```
<fileA>:<startLine>-<endLine> | <fileB>:<startLine>-<endLine> (sorted lexicographically for order independence)
```

Why Not Enforce Absolute Threshold Yet:
- Existing complexity hotspots (e.g., `PhysicsSystem.ts` cognitive complexity ~191) would create immediate blockers.
- Incremental approach ensures *no further entropy* while allowing planned refactors to chip away.

Refactor Targets (High Cognitive Complexity):
- `RigidBodyCreationService` (61)
- `RigidBodyRenderer` (52)
- `Studio` orchestration logic (47)
- `RigidBodySceneBuilder` (26)
- `PhysicsSystem` (191) – candidate for decomposition into smaller systems or strategy objects.

Planned Follow-ups:
- Add HTML duplication report artifact to CI (non-blocking) for visibility.
- Track duplication % trend (extract from `jscpd-report.json`).
- After refactors reduce major offenders, optionally introduce a soft threshold (warn) then eventual failing threshold (error) for total duplication ratio.

Usage Flow:
```
# Refresh scan (local exploration)
npm run dup:scan

# Establish / refresh baseline after intentional cleanup
npm run dup:baseline

# Gating (pre-commit & CI planned)
npm run dup:gate
```

Risk Mitigation:
- Gate only on NEW duplication → no legacy churn
- Baseline versioned → deliberate updates require explicit audit
- Report stored under `reports/duplication` for inspection

Next CI Step:
- Mirror duplication gate in `quality.yml` (pending stabilization and first accepted baseline)

---
