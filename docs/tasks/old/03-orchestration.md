# Phase 3: Orchestrator Implementation (TDD)

This phase focuses on creating the centralized coordinators for rendering and visibility, as mandated by the V2 blueprint.

- [x] **Render Orchestrator:**
  - [x] Write tests for the `RenderOrchestrator`.
  - [x] Implement the `RenderOrchestrator` class.
    - [x] It should manage a list of `IRenderer` implementations.
    - [x] It should have a method to register/unregister renderers.
    - [x] It should have a central `update` method that calls `update` on all registered renderers.
    - [x] It should manage scene clearing and render requests.

- [x] **Visibility Orchestrator:**
  - [x] Write tests for the `VisibilityOrchestrator`.
  - [x] Implement the `VisibilityOrchestrator` class.
    - [x] It should manage the visibility state of UI panels and 3D objects.
    - [x] It should provide methods to show/hide elements by an identifier.
    - [x] It should ensure that UI and scene visibility are synchronized based on application state.
