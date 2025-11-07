# AI Self-Review Protocol (Condensed)

> Use this shortened version in prompts to avoid context overload. Full detail: `docs/protocols/ai-self-review.md`.

## 1. Purpose
Create an approved review artifact BEFORE writing implementation code. Artifact defines scope, risks, tests (failing first), and approval gate.

## 2. When Required
- New feature / refactor (> ~50 LOC)
- Architectural change / boundary touch
- Performance–critical or risk mitigation change
- Before any commit that alters core, plugin interfaces, or rendering pipeline

## 3. File & Naming
Location: `docs/reviews/`
Pattern: `review-YYYYMMDD-<branch-or-task>-<short-desc>.md`
Create via task: "📝 Create AI Review".
Validate: "🔍 Validate Review" or `node scripts/validate-review-artifact.js`.

## 4. Minimal Mandatory Sections
1. Executive Summary (intent, LOC estimate, risk level)
2. Change Scope (files to touch + explicit NOT-in-scope list)
3. Design & Architecture (boundary integrity, dependency direction, SOLID check)
4. Functionality & Edge Cases (user impact, failure paths)
5. Test Strategy (failing tests first: list planned test files + scenarios)
6. Risks & Mitigation (rollback plan <5 commands / <2 min)
7. Metrics Impact (coverage, duplication, type safety – estimates OK)
8. Recommendations (P1 blocking, P2 during, P3 follow-up)
9. Approval Gate Decision (`APPROVED_TO_IMPLEMENT` / `REQUIRES_CHANGES` / `BLOCKED`)
10. Deviation / Addendum (only if scope shifts later)

## 5. Critical Quality Checks (Keep Lean)
Design:
- Single responsibility respected
- No forbidden dependency direction
- Interfaces stable / minimal

Functionality:
- Edge cases enumerated (at least 3 if applicable)
- Defined error handling approach

Tests:
- Failing test list enumerated BEFORE code
- Coverage goal >90% new lines OR rationale if lower
- Negative + boundary case included

Risk & Safety:
- Rollback plan concrete
- No P1 unresolved blockers

Performance & Security (quick scan):
- No obvious N^2 where linear feasible
- No unbounded growth structures
- No logging of sensitive data

## 6. Approval Gate (Must Pass All)
- All P1 items resolved or justified deferral without elevating risk
- Test plan covers: happy path + one failure + one boundary
- Architectural boundaries intact (no circular deps / leakage)
- Rollback plan present & actionable
If any fail → mark `BLOCKED`.

## 7. Workflow Summary
1. Read existing code / protocols – NO edits.
2. Create review file via task.
3. Fill mandatory sections (aim 250–500 words; concise > verbose).
4. Run validator task – fix issues.
5. If `APPROVED_TO_IMPLEMENT` → write failing tests first.
6. Implement code minimally to pass tests.
7. If scope changes → Addendum section only (no rewrite).
8. Final safety check & safe commit.

## 8. Commands (Reference)
- Create: task "📝 Create AI Review"
- Validate: task "🔍 Validate Review" or `node scripts/validate-review-artifact.js`
- List recent: task "📋 List Recent Reviews"

## 9. Emergency Bypass
Use only for critical hotfix: `git commit -m "EMERGENCY_BYPASS: <reason>"` then immediately create review documenting justification.

## 10. Recommendation Table Format
| Priority | Area | Recommendation | Rationale | Effort |
|----------|------|---------------|-----------|--------|
P1 = must fix pre-implementation; P2 = fix during; P3 = schedule follow-up.

## 11. Minimal Test Strategy Table
| Test File | Scenario | Edge/Failure Case | Notes |
|-----------|----------|-------------------|-------|

## 12. Example Executive Summary (Template)
```
Intent: Stabilize physics init ordering (race condition on event bus).
Scope: Limit to `PhysicsWorld.ts`, `PluginLoader.ts` – exclude broad refactor.
Risk: Medium (init ordering) – rollback: revert 2 files.
Tests: Add failing ordering test + negative re-init test.
```

## 13. Fast Checklist (Prompt-Friendly)
[ ] Scope clear & bounded
[ ] Failing tests listed
[ ] Edge + failure paths covered
[ ] Rollback defined
[ ] P1 blockers resolved
[ ] Approval set to IMPLEMENT

## 14. Artifact Integrity
Never delete or rewrite—append Addendum for deviations. Preserve history for learning.

---
Condensed protocol v1.0 (2025-11-07)
