# AI Self-Review Protocol (Enhanced Manual Process)

> Prompt-Friendly Version Available: Use `docs/protocols/ai-self-review-condensed.md` when including this protocol in AI assistant contexts to reduce token load. This file remains the full, canonical reference.

## Purpose
Establish a comprehensive, manual AI-driven code review process that creates detailed, actionable review artifacts before any code implementation.

## Storage & Traceability
- Each review file becomes an immutable artifact committed BEFORE implementation changes
- Multiple reviews per day/task supported with flexible naming: `review-YYYYMMDD-*`
- Git hook searches recent reviews (7 days) matching branch name, task ID, or date
- If changes needed after start, append "Amendment" section rather than rewriting history
- All review artifacts stored in `docs/reviews/` for historical analysis and learning

## Smart Review Discovery
The enforcement system uses multiple strategies to find relevant reviews:
1. **Date Matching**: Reviews from today (`review-YYYYMMDD-*`)
2. **Branch Matching**: Reviews containing current branch name
3. **Task Matching**: Reviews containing task ID patterns (`task-XX`)
4. **Recency**: Most recently modified review files (within 7 days)
5. **Content Validation**: Ensures review is complete and approved

## Validation Criteria
Automated validation checks for:
- ✅ All 11 mandatory sections present
- ✅ `APPROVED_TO_IMPLEMENT` decision exists
- ✅ No `BLOCKED` or `REQUIRES_CHANGES` status
- ✅ Overall score ≥24/30 (if scoring used)
- ✅ No P1 blocking issues remaining
- ✅ Adequate content length (>500 words)
- ✅ Sufficient test strategy discussion
- ✅ Minimal placeholder/TODO content. **Pre-Implementation**: Create review artifact using template in `docs/reviews/`
2. **Naming Convention**: `review-YYYYMMDD-<branch>-<description>.md` or `review-YYYYMMDD-task-XX-<desc>.md`
3. **Complete Review**: Fill all mandatory sections, ensure approval decision is set
4. **Validation**: Run `node scripts/validate-review-artifact.js` to verify completeness
5. **Implementation**: Proceed with TDD (failing tests first) per review plan
6. **Commit**: Git pre-commit hook automatically validates review exists and is approved
7. **Post-Implementation**: Add addendum if scope deviated from original plan

## Enforcement Mechanism
The AI self-review process is **automatically enforced** via:

### Git Pre-Commit Hook
- **Location**: `.githooks/pre-commit`
- **Trigger**: Any commit with source code changes
- **Requirements**: 
  - Review artifact exists (within 7 days, matching branch or date)
  - Review contains `APPROVED_TO_IMPLEMENT` decision
  - Review passes validation checks (if validator script present)

### VS Code Integration
- **Create Review**: `Ctrl+Shift+P` → "Tasks: Run Task" → "📝 Create AI Review"
- **Validate Review**: `Ctrl+Shift+P` → "Tasks: Run Task" → "🔍 Validate Review"
- **List Reviews**: `Ctrl+Shift+P` → "Tasks: Run Task" → "📋 List Recent Reviews"

### Emergency Bypass
For urgent fixes only: `git commit -m "EMERGENCY_BYPASS: <reason>"`
- Skips review requirement
- Must create review artifact immediately after
- Use sparingly and document reason protocol follows industry best practices from Google, SmartBear, and TDD methodologies to ensure high-quality, maintainable code that aligns with project principles.

## Core Review Dimensions (Based on Google Code Review Guidelines)
1. **Design**: Well-designed and appropriate for the system
2. **Functionality**: Behaves as intended and benefits users
3. **Complexity**: Code is as simple as possible while meeting requirements
4. **Tests**: Correct and well-designed automated tests (TDD-first)
5. **Naming**: Clear names for variables, classes, methods
6. **Comments**: Clear and useful documentation
7. **Style**: Follows established style guides and patterns
8. **Architecture**: Maintains boundary integrity and dependency direction
9. **Performance**: No unnecessary performance degradation
10. **Security**: No security vulnerabilities introduced

## Review Scope Guidelines (Based on SmartBear Research)
- **Maximum**: 400 lines of code per review session
- **Optimal**: 200-300 lines for 70-90% defect discovery rate
- **Time Limit**: Maximum 60 minutes per review session
- **Inspection Rate**: Under 500 LOC per hour for quality

## When to Perform the Review
| Phase | Trigger | Output | Time Limit |
|-------|---------|--------| ----------|
| Pre-Implementation | After reading existing code & protocols | Full Review Artifact | 45-60 min |
| Mid-Implementation | After TDD cycle completion (>100 LOC added) | Progress Review Addendum | 15-30 min |
| Pre-Finalization (MANDATORY) | Before final implementation submission | Complete Review + Approval Gate | 30-45 min |
| Post-Refactor | After cleanup/optimization pass | Deviation Analysis | 15-20 min |

## Required Output Files
- **Location**: `docs/reviews/` (create folder if absent)
- **Primary**: `review-<YYYYMMDD>-<task-id>-<short-desc>.md`
- **Template**: `docs/reviews/AI_CODE_REVIEW_TEMPLATE.md` (reference structure)
- **Iterations**: Append `-v2`, `-v3` for same-day updates

## Mandatory Review Sections (Google + SmartBear Enhanced)
1. **Executive Summary**
   - Change intent in 2-3 sentences
   - Lines of code estimate
   - Risk level (Low/Medium/High)
   - Review time spent

2. **Change Scope Analysis**
   - Files to be modified (with justification for each)
   - Scope containment strategy (what's explicitly NOT included)
   - Dependency impact radius

3. **Design Review (Google Standards)**
   - System design appropriateness
   - Architectural boundary preservation
   - Interface contracts maintained
   - SOLID principles adherence

4. **Functionality Assessment**
   - User benefit analysis
   - Edge case coverage
   - Error handling strategy
   - Performance implications

5. **Complexity Analysis**
   - Cognitive load assessment (functions >20 lines flagged)
   - Nesting depth review (>3 levels flagged)  
   - Future maintainability score
   - Simplification opportunities

6. **Test Strategy (TDD-First)**
   - Test-first evidence (failing tests identified)
   - Test coverage plan (positive/negative/edge cases)
   - Test maintainability assessment
   - Existing test preservation

7. **Code Quality Standards**
   - Naming convention compliance
   - Comment/documentation adequacy
   - Style guide adherence
   - Dead code elimination plan

8. **Risk & Mitigation**
   - Failure mode analysis
   - Rollback strategy (<5 commands, <2 minutes)
   - Safety net validation
   - Performance regression prevention

9. **Metrics Impact Forecast**
   - Coverage delta estimate
   - Duplication risk assessment
   - Type safety improvements
   - Build time impact

10. **Actionable Recommendations Matrix**
   - P1 (blocking): Must fix before implementation
   - P2 (important): Should address during implementation
   - P3 (future): Create follow-up tasks

11. **Approval Gate Decision**
   - `APPROVED TO IMPLEMENT` with conditions
   - `REQUIRES CHANGES` with specific actions
   - `BLOCKED` with blocking issues listed

## Comprehensive Quality Checklists (Industry Best Practices)

### Design Quality (Google Standards)
- [ ] **Single Responsibility**: Each class/function has one clear purpose
- [ ] **Dependency Direction**: No forbidden imports (core←plugins, UI←physics)
- [ ] **Interface Segregation**: Interfaces are minimal and focused
- [ ] **Open/Closed Principle**: Extensible without modification
- [ ] **Dependency Injection**: Testable, loosely coupled design
- [ ] **Plugin Boundaries**: Self-contained with clear contracts

### Functionality (Google Standards)
- [ ] **User Benefit**: Clear value to end users
- [ ] **Intended Behavior**: Code does what author intended
- [ ] **Error Handling**: Graceful failure modes
- [ ] **Input Validation**: Defensive programming practices
- [ ] **Side Effects**: No unintended consequences
- [ ] **Performance**: No unnecessary performance degradation

### Complexity (Cognitive Load Minimization)
- [ ] **Function Size**: <20 lines preferred, >40 requires justification
- [ ] **Nesting Depth**: ≤3 levels deep
- [ ] **Cyclomatic Complexity**: ≤10 per function
- [ ] **Parameter Count**: ≤4 parameters per function
- [ ] **Abstraction Level**: Consistent throughout function
- [ ] **Understandability**: Junior developer could understand

### Test Strategy (TDD Excellence)
- [ ] **Test First**: Failing test written before production code
- [ ] **Test Coverage**: >90% line coverage for new code
- [ ] **Edge Cases**: Boundary conditions tested
- [ ] **Negative Tests**: Error conditions tested
- [ ] **Test Clarity**: Tests document expected behavior
- [ ] **Test Maintainability**: Tests are DRY and focused

### Naming (Clarity Standards)
- [ ] **Variables**: Noun phrases, intention-revealing
- [ ] **Functions**: Verb phrases, clear action
- [ ] **Classes**: Noun phrases, single concept
- [ ] **Constants**: SCREAMING_SNAKE_CASE
- [ ] **Boolean Variables**: is/has/can prefix
- [ ] **Domain Language**: Uses established project terminology

### Comments & Documentation
- [ ] **Why Not What**: Comments explain reasoning, not obvious code
- [ ] **API Documentation**: Public interfaces documented
- [ ] **Complex Logic**: Non-obvious algorithms explained
- [ ] **TODOs**: Include ticket references or future removal plan
- [ ] **Code Examples**: Complex usage patterns demonstrated
- [ ] **No Dead Comments**: Remove commented-out code

### Style & Standards
- [ ] **Formatting**: Consistent with project style
- [ ] **Import Organization**: Grouped and sorted logically
- [ ] **Magic Numbers**: Replaced with named constants
- [ ] **String Literals**: Extracted to constants when reused
- [ ] **Console Usage**: Uses logger instead of console.*
- [ ] **File Organization**: Logical structure and grouping

### Architecture (Boundary Integrity)
- [ ] **Layer Respect**: UI↔Core↔Plugins boundaries maintained
- [ ] **Circular Dependencies**: None introduced
- [ ] **Interface Contracts**: No leaking implementation details
- [ ] **Plugin Isolation**: Plugins don't directly couple
- [ ] **Core Stability**: Core interfaces remain stable
- [ ] **Migration Path**: Backward compatibility considered

### Security (Basic Checks)
- [ ] **Input Sanitization**: User inputs validated
- [ ] **XSS Prevention**: No direct DOM manipulation with user data
- [ ] **Data Exposure**: No sensitive data in logs/errors
- [ ] **Resource Limits**: No unbounded resource usage
- [ ] **Error Information**: No stack traces exposed to users

### Performance (Efficiency)
- [ ] **Algorithm Complexity**: Appropriate Big-O characteristics
- [ ] **Memory Usage**: No memory leaks introduced
- [ ] **Resource Cleanup**: Proper disposal of resources
- [ ] **Lazy Loading**: Heavy operations deferred when possible
- [ ] **Caching Strategy**: Appropriate for data access patterns

## Test Strategy Template
| New Test File | Scenario | Edge Cases | Failure Mode Covered |
|---------------|----------|-----------|----------------------|
| `<path>` | `<what is validated>` | `<list>` | `<e.g., invalid config handled>` |

Additional Required Items:
- List invariants (e.g., “Simulation start never mutates shared state X before initialization complete”).
- Provide at least 1 negative test per new branch of logic.

## Actionable Recommendations Table (Format)
| Priority (P1..P3) | Area | Recommendation | Rationale | Effort (S/M/L) |
|-------------------|------|----------------|-----------|----------------|

Rules:
- P1 = must resolve before implementation.
- P2 = strongly recommended during implementation/refactor pass.
- P3 = create follow-up task.

## Approval Gate Logic
Implementation may proceed ONLY if:
1. All P1 items are either resolved or explicitly deferred with rationale AND deferment does not increase production risk.
2. Test strategy covers: happy path, at least one failure path, boundary/time-based behavior if relevant.
3. No architectural boundary violation predicted.
4. Rollback plan is concrete and fast (<5 commands / <2 minutes).

If any fail → set decision to `BLOCKED – ACTION REQUIRED` and list blocking items.

## Manual Review Workflow (Assistant Responsibilities)
1. Gather Inputs: read relevant source + protocols (no code modifications yet).
2. Draft Review File (initial version) – store in `docs/reviews/`.
3. Present summary to user (optional) – but file is source of truth.
4. If user accepts → proceed to write tests (failing first) referencing plan.
5. Before writing implementation ensure no scope creep (update “Change Scope” section if drift occurs).
6. After implementation & refactor pass, append “Addendum” summarizing any deviations from original plan.

## Prohibited Shortcuts
- Skipping rationale or test mapping.
- Bundling unrelated refactors into same change scope.
- Adding new dependency direction without justification section update.

## Example Snippet (Overview Section)
```
## 1. Overview / Intent
Goal: Fix simulation start race condition causing plugin init ordering inconsistency (Task 16).
Root Cause (hypothesis): Event bus emits before physics world fully constructed.
Constraints: Do not modify plugin public interface. Maintain existing tests green.
```

## Follow-Up Task Seeding Guidance
If actionable recommendation is P3 create an entry for a future task (Task 22+) referencing file + short title.

## Storage & Traceability
- Each review file becomes an immutable artifact committed BEFORE implementation changes.
- If changes are needed after start, append an “Amendment” section rather than rewriting history.

## FAQ
Q: What if coverage / duplication metrics unavailable yet?  
A: State explicitly “Metric not sampled this iteration” and add P2 recommendation to capture baseline.

Q: What if test already covers new path?  
A: Reference test name & assert block location; still add reasoning under “Test Strategy”.

Q: What if multiple related fixes?  
A: Split into clearly enumerated sub-scopes; if >3, create separate task.

---
Status: Manual Protocol (Active)
Owner: (Assign)
First Created: 2025-09-28
Last Updated: 2025-09-28
