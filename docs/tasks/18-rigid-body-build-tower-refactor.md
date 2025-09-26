## Task 18: Refactor: Extract `buildTower` into Rigid-Body Plugin

**Status:** ACTIVE  
**Owner:** AI Assistant  
**Created:** 2025-09-27  
**Protocol:** `assistant-protocol.md` (Strict TDD, micro-commits, no speculative code)

---

### 1. The Problem: Hard-Coded Scene Logic

The `Studio` class contains a method `buildTower()`, which directly constructs a physics-based tower scene. This approach has several drawbacks:
- **Violates Single Responsibility Principle:** The core application orchestrator (`Studio`) is burdened with plugin-specific scene creation logic.
- **Poor Extensibility:** Adding new scenes requires modifying the core `Studio` class, making the system rigid and difficult to maintain.
- **Tight Coupling:** `Studio` is tightly coupled to the implementation details of the rigid-body simulation, hindering modularity.

### 2. The Objective: Decouple Scene Creation

This task will refactor the codebase to **completely remove `buildTower` from `Studio`** and relocate the scene-building logic into the `rigid-body` plugin. This will be achieved by introducing an `ISceneBuilder` interface that the plugin will implement. The `Studio` will then delegate scene construction to the active plugin via this abstraction.

The final API will be a single, generic method: `studio.buildScene('tower', params)`.

### 3. In Scope (What Will Be Done)

- **Introduce `ISceneBuilder`:** Define a new, minimal interface in `src/interfaces`.
- **Implement `RigidBodySceneBuilder`:** Create a class within the rigid-body plugin that implements `ISceneBuilder` and contains the tower-building logic.
- **Extend `RigidBodyPlugin`:** Modify the plugin to register its `RigidBodySceneBuilder`.
- **Update `PluginRegistry`:** Add logic to resolve the active scene builder. It will auto-select the first available builder if none is explicitly set.
- **Implement `Studio.buildScene()`:** Add a new method to `Studio` that delegates calls to the `PluginRegistry`.
- **Migrate Consumers:** Update all UI components and tests to use the new `buildScene('tower', ...)` method.
- **Delete `Studio.buildTower`:** Remove the old method and all associated tests.

### 4. Explicitly Out of Scope

- **No Multi-Scene Support:** The builder will only support the 'tower' scene.
- **No UI/Menu Changes:** The UI will be updated to call the new API, but no new menus or scene selection features will be added.
- **No Backward Compatibility:** `buildTower` will be deleted entirely, with no alias or shim.
- **No Performance Optimizations:** The focus is purely on architectural improvement.

### 5. Design Principles

1.  **Abstraction over Concretion:** Core `Studio` must depend on the `ISceneBuilder` abstraction, not a concrete implementation.
2.  **Single Responsibility:** `Studio` orchestrates, plugins implement features.
3.  **Clean Removal:** Legacy code paths must be removed, not just deprecated.
4.  **Minimalism:** The `ISceneBuilder` interface will only contain what is immediately necessary for this refactoring.

### 6. Target Interface

```ts
// src/interfaces/ISceneBuilder.ts
export enum SceneType {
  TOWER = 'tower',
}

export interface SceneBuildParams {
  [key: string]: any;
}

export interface SceneBuildResult {
  success: boolean;
  entityCount: number;
  message?: string;
  error?: string;
}

export interface ISceneBuilder {
  canBuildScene(scene: SceneType | string): boolean;
  buildScene(scene: SceneType | string, params: SceneBuildParams): Promise<SceneBuildResult>;
}
```

### 7. TDD Plan (Step-by-Step)

| Step | Action (RED → GREEN)                                                              | Result                                     |
| :--- | :-------------------------------------------------------------------------------- | :----------------------------------------- |
| 1    | **Interface First:** Add a failing test that imports `ISceneBuilder`.             | Fails to compile (RED).                    |
| 2    | **Create Interface:** Create the `src/interfaces/ISceneBuilder.ts` file.          | Test passes (GREEN).                       |
| 3    | **Registry Test:** Write a failing test for `PluginRegistry.getActiveSceneBuilder()`. | Test fails (RED).                          |
| 4    | **Implement Registry Logic:** Implement the scene builder resolution in the registry. | Test passes (GREEN).                       |
| 5    | **Builder Test:** Write a failing test for `RigidBodySceneBuilder`.               | Test fails (RED).                          |
| 6    | **Implement Builder:** Create and integrate `RigidBodySceneBuilder` in the plugin. | Test passes (GREEN).                       |
| 7    | **E2E Test:** Add a failing end-to-end test for `Studio.buildScene('tower')`.     | Test fails (RED).                          |
| 8    | **Implement `Studio.buildScene`:** Add the method, keeping `buildTower` for now.  | Test passes (GREEN).                       |
| 9    | **Migrate:** Systematically replace all calls to `buildTower` with `buildScene`.  | All tests remain GREEN.                    |
| 10   | **Deletion:** Delete `Studio.buildTower` and its tests. Add a `grep` guard.       | Final GREEN state.                         |

### 8. Acceptance Criteria

1.  **`buildTower` is Gone:** `grep -r "buildTower" src/ test/` must return zero matches.
2.  **Functional Equivalence:** `studio.buildScene('tower', params)` must produce a scene with the exact same number of entities as the legacy implementation. A test will lock in this baseline before deletion.
3.  **Graceful Failure:** `studio.buildScene('unsupported_scene', {})` must return `{ success: false, entityCount: 0 }` and not throw an error.
4.  **No Regressions:** All existing tests, especially for plugin registration and system functionality, must continue to pass.
5.  **Coverage Maintained:** Code coverage must not decrease. New code must be fully tested.
6.  **Clean Commit:** The final commit diff must be clean, focused, and easy to review.

### 9. Hard Constraints (Non-Negotiable)

-   **TDD Protocol:** All changes must strictly follow the Test-Driven Development protocol. A failing test must be written *before* any production code.
-   **Micro-Commits:** Each logical change (e.g., a RED-to-GREEN cycle) must be committed separately using the `npm run safe-commit` script with a good message as paramter to ensure atomicity and a clean history.
-   **Perpetual Green:** The test suite must be passing at all times. No commits are allowed if any test is failing. `npm run pre-change` must pass before starting work.
-   **No Backward Compatibility:** `buildTower` will be deleted entirely. No shims, aliases, or deprecated markers are permitted.
-   **Minimalism:** The `ISceneBuilder` interface must remain minimal. Do not add any features not immediately required for the tower scene.
-   **Registry Integrity:** Changes to `PluginRegistry` must not disrupt existing plugin loading or registration mechanisms.
-   **Code Quality:** All new code must pass linting and safety scripts without any new `any` casts or `console.log` statements.

### 10. Risks and Mitigations

| Risk                          | Mitigation                                                                    |
| :---------------------------- | :---------------------------------------------------------------------------- |
| **Missed `buildTower` Usage** | A `grep` command will be run as a pre-commit check to ensure all references are removed. |
| **Plugin Not Active**         | The `PluginRegistry` will be designed to auto-select the first available scene builder. |
| **Behavioral Regression**     | A baseline test will capture the entity count from the old implementation for comparison. |
| **Over-Engineering**          | Adhere strictly to the minimal interface defined. Reject any proposed additions during code review. |

### 11. Definition of Done

All acceptance criteria are met. The final commit is titled `feat(task-18): refactor(studio) extract buildTower to plugin`. The pull request will include the output of the `grep` command confirming the complete removal of `buildTower`.

---
END OF REFINED TASK 18 SPEC
