## Task 19: Modern Code Quality Tooling Setup (REVISED)

Status: IN PROGRESS (incremental rollout)  
Owner: AI Assistant (handover to maintainer)  
Created: 2025-09-27  
Revised: 2025-09-27 (initial) / Progress Update: 2025-09-27

Goal: Provide **simple, high-impact** code quality tools for this TypeScript/Vite/Jest physics simulation project. Focus on modern, fast tools with minimal setup overhead and *incremental adoption to avoid overwhelming noise*.

---
### 🔍 Current Adoption Snapshot (Reality vs Plan)

| Area | Status | Notes |
|------|--------|-------|
| Biome Formatter | ✅ Enabled project-wide | Full formatting + import ordering sweep committed |
| Biome Linter | ✅ Minimal rule active | Only `correctness.noUnusedVariables` (underscored intentional unused vars) |
| Biome Full Rule Set | ⏳ Deferred | Will layer in 1 low-noise rule at a time (see Roadmap) |
| ESLint (legacy) | ✅ Retained | Kept for continuity; Biome added additively, not replacing yet |
| knip | ✅ Installed & baseline captured | `knip-baseline.json` created (deferred cleanup) |
| type-coverage | ✅ Baseline captured | 92.50% coverage (`type-coverage-baseline.txt`) target >85% currently satisfied |
| dependency-cruiser | ✅ Initial check run | No circular dependencies detected; config present |
| semgrep | ✅ Installed (not run) | Baseline scan deferred (to avoid noise during tooling transition) |
| Security (npm audit) | ⏳ Ad hoc only | Formal gating not yet added |
| CI Integration | ⏳ Not yet | Will integrate after stabilizing minimal Biome rules |

**Baseline Artifacts in Repo:**
`knip-baseline.json`, `type-coverage-baseline.txt`, dependency-cruiser run (no cycles), full-format commit, unused variable cleanup commit.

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
Current minimal `biome.json` (active):
```json
{
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": false,
      "correctness": { "noUnusedVariables": "error" },
      "style": {}
    }
  },
  "formatter": {
    "enabled": true
  }
}
```
Target future (end-state) rule expansion (illustrative — will be phased, not all-at-once):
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
- [ ] Remove obvious dead code (Deferred – batch with future cleanup PR)
- [x] Install type-coverage: `npm i -D type-coverage`
- [x] Establish baseline: `npx type-coverage --detail > type-coverage-baseline.txt`
- [ ] Run `npm audit --audit-level=high` and fix critical vulnerabilities (Deferred)

**Phase 2: Architecture**
- [x] Install dependency-cruiser: `npm i -D dependency-cruiser`
- [x] Initialize config & run: no cycles detected
- [ ] Enforce architecture rules in CI (Planned)

**Phase 3: Security & Quality**
- [x] Install semgrep
- [x] Adopt Biome formatter (mechanical reformat complete)
- [x] Enable minimal Biome linter rule (`noUnusedVariables`)
- [ ] Add next Biome rule (candidate: `correctness.noConstantCondition`)
- [ ] Semgrep baseline scan & triage
- [ ] Add `quality:all` script (includes knip + type-coverage + depcruise)

**Phase 4: Automation**
- [ ] Integrate selected Biome rules into `safety-check`
- [ ] Introduce pre-commit hook (lint + type-coverage quick check)
- [ ] Add CI quality gates (fail on new unused exports / type regresses / cycles)

**Phase 5: Refinement (New)**
- [ ] Gradually prune unused dependencies (from knip baseline)
- [ ] Raise type coverage target to 93% once stable
- [ ] Replace legacy ESLint fully (when Biome rule set mature) OR keep as safety net intentionally

---
### 10. 🔗 Key Resources

- **Biome**: https://biomejs.dev/ (Modern ESLint+Prettier replacement)
- **knip**: https://knip.dev/ (Find unused code & dependencies) 
- **type-coverage**: https://github.com/plantain-00/type-coverage
- **dependency-cruiser**: https://github.com/sverweij/dependency-cruiser
- **semgrep**: https://semgrep.dev/ (Advanced security scanning)

---
### 11. ✅ Immediate Next Steps (Actionable)

1. Add second low-noise Biome rule (`correctness.noConstantCondition`) and fix any hits
2. Run first semgrep baseline (`--config=p/security-audit --config=p/javascript`) → capture JSON → decide suppressions
3. Add `quality:all` script bundling: `biome check . && knip && type-coverage --detail && depcruise src --output-type err`
4. Decide strategy for dead code removal batch (scope & timing)
5. Plan dependency pruning PR (group related removals to keep history clean)

**Stretch (after above):** Introduce performance/suspicious rule families gradually; wire minimal gating into CI.

---
END OF REVISED TASK 19 RECOMMENDATIONS
