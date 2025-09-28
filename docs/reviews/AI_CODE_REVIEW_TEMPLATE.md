# AI Code Review Template (Enhanced)

**Task**: [Task ID and Description]  
**Branch**: [Branch name]  
**Reviewer**: AI Assistant  
**Date**: [YYYY-MM-DD]  
**Review Duration**: [X minutes]  

---

## 1. Executive Summary

**Change Intent**: [2-3 sentence description of what's being changed and why]

**Scope Metrics**: 
- Estimated LOC: [X lines]
- Files Modified: [X files]
- Risk Level: [Low/Medium/High]
- Review Time: [X minutes]

**Quick Assessment**: [APPROVED/REQUIRES_CHANGES/BLOCKED]

---

## 2. Change Scope Analysis

### Files to be Modified
| File Path | Purpose | Justification | LOC Estimate |
|-----------|---------|---------------|--------------|
| `src/path/file.ts` | [Brief purpose] | [Why this file needs changes] | [~X lines] |

### Scope Boundaries
**Included in this change**:
- [Item 1]
- [Item 2]

**Explicitly EXCLUDED** (deferred):
- [Item 1 - with rationale]
- [Item 2 - with rationale]

### Dependency Impact Radius
- **Direct Dependencies**: [List files that import changed files]
- **Indirect Dependencies**: [List files that depend on direct dependencies]
- **Test Dependencies**: [List test files that need updates]

---

### System Design Assessment
- [ ] **Single Responsibility**: [Pass/Fail - justification]
- [ ] **Dependency Direction**: [Pass/Fail - justification]
- [ ] **Interface Segregation**: [Pass/Fail - justification]
- [ ] **Open/Closed Principle**: [Pass/Fail - justification]
- [ ] **Plugin Boundaries**: [Pass/Fail - justification]

### Architecture Impact
**Boundaries Affected**: [List architectural boundaries touched]
**Interface Changes**: [List any interface modifications]
**New Dependencies**: [List any new dependencies introduced]

### Design Score: [X/5] ⭐

---

## 4. Functionality Assessment

### User Benefit Analysis
**Primary Benefit**: [How does this help users?]
**Secondary Benefits**: [Additional positive impacts]

### Behavior Verification
- [ ] **Intended Behavior**: [Verified through X method]
- [ ] **Edge Cases**: [List key edge cases to handle]
- [ ] **Error Conditions**: [List error scenarios to test]

### Functionality Score: [X/5] ⭐

---

## 5. Complexity Analysis

### Cognitive Load Assessment
- **Functions >20 lines**: [List with justifications]
- **Nesting >3 levels**: [List with simplification suggestions]
- **Cyclomatic Complexity >10**: [List complex functions]

### Simplification Opportunities
| Location | Current Complexity | Suggested Improvement | Priority |
|----------|-------------------|----------------------|----------|
| [File:Line] | [Description] | [Suggestion] | [P1/P2/P3] |

### Complexity Score: [X/5] ⭐

---

## 6. Test Strategy (TDD-First)

### Test-First Evidence
**Failing Tests to Write First**:
| Test File | Test Case | Failure Scenario | Success Criteria |
|-----------|-----------|------------------|------------------|
| `test/path.test.ts` | `should handle X` | [Expected failure] | [Pass condition] |

### Coverage Plan
- **Positive Cases**: [List happy path scenarios]
- **Negative Cases**: [List error/failure scenarios]  
- **Edge Cases**: [List boundary conditions]
- **Integration Tests**: [List system interaction tests if needed]

### Existing Test Impact
- **Tests to Update**: [List existing tests that need modification]
- **Tests at Risk**: [List tests that might break]

### Test Strategy Score: [X/5] ⭐

---

## 7. Code Quality Standards

### Naming Convention Review
- [ ] **Variables**: Intention-revealing noun phrases
- [ ] **Functions**: Clear verb phrases
- [ ] **Classes**: Single concept nouns
- [ ] **Constants**: SCREAMING_SNAKE_CASE
- [ ] **Booleans**: is/has/can prefix

### Documentation Plan
- **API Documentation**: [List public interfaces to document]
- **Complex Logic**: [List non-obvious code to comment]
- **Examples**: [List usage examples to provide]

### Style Compliance
- [ ] **Formatting**: Consistent with project standards
- [ ] **Import Organization**: Logical grouping and sorting
- [ ] **Magic Numbers**: Replaced with named constants
- [ ] **Console Usage**: Uses logger instead of console.*

### Quality Score: [X/5] ⭐

---

## 8. Risk & Mitigation

### Failure Mode Analysis
| Risk | Probability | Impact | Mitigation Strategy |
|------|-------------|--------|-------------------|
| [Risk description] | [Low/Med/High] | [Low/Med/High] | [How to prevent/handle] |

### Rollback Strategy
**Fast Rollback Commands** (must be <5 commands, <2 minutes):
```bash
# Command 1
# Command 2
# etc.
```

### Safety Nets
- **Invariant Tests**: [List tests that verify system integrity]
- **Smoke Tests**: [List basic functionality tests]
- **Monitoring**: [List metrics to watch post-deployment]

### Risk Score: [X/5] ⭐ (5 = lowest risk)

---

### Coverage Delta
- **Current Coverage**: [X%]
- **Expected Delta**: [+/-X%]
- **New Uncovered Lines**: [Estimated count with justification]

### Duplication Risk
- **Code Patterns**: [List any repeated logic to refactor]
- **Potential Duplication**: [Flag any copy-paste risks]
- **Refactoring Opportunities**: [List consolidation chances]

### Type Safety
- **Type Improvements**: [List explicit typing additions]
- **Any Usage**: [List any remaining implicit anys]

### Performance Impact
- **Build Time**: [Expected change]
- **Runtime Performance**: [Expected impact]
- **Memory Usage**: [Expected impact]

---

## 10. Actionable Recommendations Matrix

### P1 - Blocking Issues (Must Fix Before Implementation)
| Issue | Location | Description | Suggested Fix |
|-------|----------|-------------|---------------|
| [Issue type] | [File:Line] | [Problem description] | [Specific solution] |

### P2 - Important Issues (Should Address During Implementation)  
| Issue | Location | Description | Suggested Fix |
|-------|----------|-------------|---------------|
| [Issue type] | [File:Line] | [Problem description] | [Specific solution] |

### P3 - Future Improvements (Create Follow-up Tasks)
| Improvement | Location | Description | Future Task ID |
|-------------|----------|-------------|----------------|
| [Improvement type] | [File:Line] | [Enhancement description] | [Task-XX] |

---

## 11. Approval Gate Decision

### Overall Assessment
- **Design Quality**: [X/5] ⭐
- **Functionality**: [X/5] ⭐  
- **Complexity**: [X/5] ⭐
- **Test Strategy**: [X/5] ⭐
- **Code Quality**: [X/5] ⭐
- **Risk Management**: [X/5] ⭐

**Overall Score**: [X/30] ⭐

### Decision: [APPROVED_TO_IMPLEMENT / REQUIRES_CHANGES / BLOCKED]

### Conditions for Approval
- [ ] All P1 issues resolved
- [ ] Test-first evidence provided
- [ ] Rollback strategy validated
- [ ] [Additional condition if any]

### Next Steps
1. [Specific action 1]
2. [Specific action 2]
3. [etc.]

---

## 12. Implementation Checklist

- [ ] Write failing tests first
- [ ] Implement minimal code to pass tests
- [ ] Address all P1 recommendations
- [ ] Address P2 recommendations where feasible
- [ ] Create P3 follow-up tasks
- [ ] Update documentation
- [ ] Verify rollback strategy
- [ ] Run full safety check before commit

---

## 13. Follow-Up Tasks

| Task | Priority | Description | Estimated Effort |
|------|----------|-------------|------------------|
| Task-XX | P3 | [Description] | [S/M/L] |

---

## Appendix

### Review Metrics
- **Total Review Time**: [X minutes]
- **Lines of Code Reviewed**: [X LOC]
- **Review Rate**: [X LOC/hour]
- **Critical Issues Found**: [X]
- **Recommendations Generated**: [X P1, X P2, X P3]

---

**Review Completed**: [Timestamp]  
**Ready for Implementation**: [Yes/No with conditions]
