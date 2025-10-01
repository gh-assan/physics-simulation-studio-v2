# Task 27: Quality & Commit Pipeline Optimization

## 1. Context / Problem Statement
The current quality and commit workflow has become slower and performs duplicate work. Key friction points:
- Multiple lint/format passes (format -> lint -> biome -> style) within `safety-check` and `safe-commit`.
- Tests run numerous times across commands: `pre-change` (baseline), `safety-check`, coverage guard (may re-run jest), pre-commit hook indirectly (safety-check), and potentially manual runs.
- Ordering inside `safety-check` triggers slow operations (format, full lint) before the fastest structural gates (pattern, dependency, duplication, unused detection) causing wasted cycles when early cheap failures could abort sooner.
- Desire to consolidate on `biome` for lint+format to reduce invocation count and remove redundant `gts` + stylelint overlap for fast feedback loops.
- Coverage guard can spawn a coverage run if artifacts missing, duplicating previous `npm test` execution.
- Pre-commit hook runs `safety-check` which itself runs lint/tests/build; we can avoid executing needless steps when only docs or markdown change.

## 2. Current Pipeline Components
- `pre-change`: protocol file existence, git status, linter (`npm run lint`), tests, build.
- `safety-check`: `format && lint && lint:biome && pattern:guard && test && build && coverage:guard`.
- `safe-commit`: `style && safety-check && git add . && git commit` where `style` = `quality:check` (biome) alias.
- Pre-commit hook: TDD presence check, AI self-review validation, quick biome check, knip-gate, duplication-gate, then full `safety-check`.

## 3. Identified Issues
| # | Issue | Impact |
|---|-------|--------|
| 1 | Duplicate Jest runs (baseline, safety-check, coverage fallback) | Slower commits
| 2 | Redundant lint chains (gts lint + biome + style) | Increased CPU/time
| 3 | Format before validation (mutating code early) | Harder to see failing diffs, slower fail fast
| 4 | Pattern guard after expensive lint/format | Late failure, wasted time
| 5 | Coverage guard may self-trigger coverage run | Hidden extra full test pass
| 6 | No change-type awareness (docs-only commits) | Unnecessary full pipeline runs
| 7 | Build after tests (maybe fine), but could skip if only non-runtime files changed | Wasted build time
| 8 | Pre-change script runs linter & tests though developer may immediately write new failing test (TDD red phase) | Slows iteration
| 9 | `gts` and biome responsibilities overlap; biome can cover style + lint | Tool duplication
| 10 | Lack of environment switches for partial fast mode | Hard to experiment locally

## 4. Guiding Principles
- Fail fast: cheapest, highest-signal checks first (static structural validations, protocol presence, changed-file classification).
- Single-source-of-truth for formatting & lint (Biome) while keeping stylelint for CSS only.
- Never run Jest more than once per pipeline unless coverage and test sets differ (they do not).
- Make coverage guard a pure comparison step (consume existing artifacts only) and require caller to ensure coverage artifacts exist.
- Make pipeline adaptive based on changed file set (docs-only, config-only, code changes).

## 5. Proposed New Command Structure
### 5.1 New / Updated Scripts (conceptual)
- `quality:fast`: biome check (no write) , pattern guard, knip gate (delta), duplication gate (delta).
- `quality:fix` (keep): biome write + stylelint fix (if configured) then maybe gts removal later.
- `test:coverage`: `jest --coverage` (single canonical command to produce coverage artifacts).
- `safety-check` (refactored order):
  1. biome check (no write) - do not fail
  2. pattern:guard
  3. knip-gate
  4. duplication-gate
  5. type check / build (tsc)
  6. jest --coverage (single run producing coverage artifacts)
  7. coverage:guard (assumes artifacts present, no auto-run)

- `pre-change` lighten:
  - Protocol file existence
  - Git status
  - biome check (fast)
  - full test

- `safe-commit` simplified:
  - auto-format (biome write)
  - Run `safety-check`
  - keep existing behavior

### 5.2 Removal / De-emphasis
- Eliminate separate `gts lint` if biome parity confirmed (migrate rules if missing).
- Avoid running `npm run format` inside safety-check (non-mutating pipeline for verification). Formatting should be an explicit user action or part of `safe-commit` pre-step.
- Remove linter invocation from `pre-change` 

## 6. Ordering Rationale (Fail Fast)
1. File presence / protocol docs (<5ms)
2. Biome check (fast incremental) ~sub-second (no fails)
3. Pattern & structural gates (fast Node scripts)
4. Unused / duplication gates (fast JSON comparisons)
5. Type check / build (tsc) moderate cost
6. Tests with coverage (single heavy step) most expensive
7. Coverage compare (cheap)

## 7. Detailed Change List (Phase 1)
- Refactor `safety-check` script value.
- Modify `coverage-guard.js`: remove auto run of coverage; fail with instruction if artifacts absent.
- Update `pre-change-check.js` to drop lint/test/build
- Update pre-commit hook: make biome quick fix 

## 8. Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| Miss lint errors if removing gts prematurely | Run biome parity audit first (Phase 0) before removal |
| Coverage guard fails due to missing artifacts | Clear error message instructing to run `jest --coverage` |
| Developers rely on pre-change test baseline | Provide optional flag to still run tests: `PRE_CHANGE_RUN_TESTS=1` |
| Adaptive gating hides regression in docs-only commit that accidentally changes code (edge) | Default adaptive off unless explicitly enabled |
| Formatting drift grows if not enforced | Encourage `npm run quality:fix` before commits; optionally auto-run on `safe-commit` |

## 9. Acceptance Criteria (Phase 1)
- Running `npm run safety-check` executes tests exactly once.
- Removing jest invocation from any other step (no hidden reruns) except explicit user calls.
- `coverage-guard` does not spawn Jest; errors out if no summary present.
- Reduced script chain in `safety-check` (new order) implemented.
- Pre-commit still blocks on TDD rule & review artifacts.
- End-to-end commit on small change shows measurable time reduction (qualitative note added).

## 10. Out-of-Scope / Later Phases
- CI pipeline differentiation (fast local vs full CI).
- Security audit segregation to CI only.
- Test impact analysis / affected test running.
- Parallelization optimization.

## 11. Implementation Plan (Phase 1 Steps)
1. Adjust `coverage-guard.js` (remove auto coverage run block).
2. Update `package.json` scripts: add `test:coverage`, refactor `safety-check`, add `quality:fast`.
3. Modify `pre-change-check.js` to fast mode (protocol + git + biome) with env gated extras.
4. Update `.githooks/pre-commit` ordering and remove redundant quick biome if not needed (or set skip flag before calling safety-check).
5. Document env toggles in README (or dedicated protocol doc section).
6. Validate by running sequence: `npm run safety-check` once, ensure single Jest run (observe logs), commit small change.


---
Prepared: 2025-10-01
Author: AI Assistant
Status: PROPOSED
