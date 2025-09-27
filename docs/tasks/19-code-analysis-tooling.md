## Task 19: Modern Code Quality Tooling Setup (REVISED)

Status: UPDATED RECOMMENDATIONS  
Owner: AI Assistant (handover to maintainer)  
Created: 2025-09-27  
Revised: 2025-09-27 (Based on 2024-2025 industry research)

Goal: Provide **simple, high-impact** code quality tools for this TypeScript/Vite/Jest physics simulation project. Focus on modern, fast tools with minimal setup overhead.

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

**Biome Setup (if choosing modern path):**
```bash
# Initialize Biome config
npx @biomejs/biome init
```
Edit `biome.json`:
```json
{
  "$schema": "https://biomejs.dev/schemas/1.4.1/schema.json",
  "files": {
    "include": ["src/**/*", "test/**/*"],
    "ignore": ["dist", "coverage", "node_modules"]
  },
  "linter": {
    "enabled": true,
    "rules": {
      "security": { "all": true },
      "complexity": { "all": true },
      "suspicious": { "all": true },
      "correctness": { "all": true },
      "performance": { "all": true }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2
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
### 6. 🎯 Priority Actions (Start Here)

1. **Week 1**: Install & run `knip` → Remove obvious dead code
2. **Week 2**: Set up `type-coverage` → Establish baseline % target
3. **Week 3**: Install `dependency-cruiser` → Fix circular dependencies
4. **Week 4**: Add security scanning → Fix high-priority vulnerabilities
5. **Later**: Consider Biome migration for speed improvements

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
### 9. 📝 Implementation Checklist

**Phase 1: Quick Wins (This Week)**
- [ ] Install knip: `npm i -D knip`
- [ ] Run `npx knip` and remove obvious dead code
- [ ] Install type-coverage: `npm i -D type-coverage`  
- [ ] Establish baseline: `npx type-coverage --detail > baseline.txt`
- [ ] Run `npm audit --audit-level=high` and fix critical vulnerabilities

**Phase 2: Architecture (Next Week)**  
- [ ] Install dependency-cruiser: `npm i -D dependency-cruiser`
- [ ] Generate config: `npx depcruise --init`
- [ ] Check for cycles: `npx depcruise src --output-type err`
- [ ] Fix any circular dependencies found

**Phase 3: Security & Quality (Month 2)**
- [ ] Add ESLint security plugin OR evaluate Biome migration
- [ ] Set up semgrep for advanced security scanning  
- [ ] Create `quality:all` npm script for regular checks
- [ ] Add VS Code extensions for team consistency

**Phase 4: Automation (Later)**
- [ ] Integrate best tools into existing `safety-check` script
- [ ] Set up pre-commit hooks for critical checks
- [ ] Add quality gates to CI/CD if applicable

---
### 10. 🔗 Key Resources

- **Biome**: https://biomejs.dev/ (Modern ESLint+Prettier replacement)
- **knip**: https://knip.dev/ (Find unused code & dependencies) 
- **type-coverage**: https://github.com/plantain-00/type-coverage
- **dependency-cruiser**: https://github.com/sverweij/dependency-cruiser
- **semgrep**: https://semgrep.dev/ (Advanced security scanning)

---
### 11. ✅ Next Steps

1. **Try the immediate impact commands** from Section 6
2. **Pick either Biome (modern) or ESLint enhancement** approach  
3. **Start with Phase 1 checklist** above
4. **Report findings** and adjust tool selection based on your project's specific issues
5. **Gradually integrate** the most valuable tools into your regular workflow

---
END OF REVISED TASK 19 RECOMMENDATIONS
