# Task 08: Move Plugin Tests

## Objective

To co-locate plugin-specific tests within their respective plugin folders for better organization and maintainability.

## Changes Made

1.  **Created Test Directory:** A `__tests__` subdirectory was created within `src/plugins/rigid-body/`.
2.  **Moved Test Files:** All test files and their subdirectories (`components`, `systems`) related to the `rigid-body` plugin were moved from `test/plugins/rigid-body/` to `src/plugins/rigid-body/__tests__/`.
3.  **Updated Jest Configuration:** The `jest.config.js` file was updated to include the new test location by adding `<rootDir>/src/plugins/**/__tests__/**/*.test.ts` to the `testMatch` array.
4.  **Removed Old Test Directory:** The `test/plugins/rigid-body/` directory was removed.

## Verification

All tests were run (`npm test`) after the changes, and all 41 tests passed, confirming that the refactoring did not introduce any regressions.

## Rationale

Co-locating tests with their source code improves developer experience by making it easier to find, write, and maintain tests alongside the features they cover. This change aligns with common best practices in modern JavaScript/TypeScript projects.