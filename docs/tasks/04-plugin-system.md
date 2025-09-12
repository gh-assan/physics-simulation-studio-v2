# Phase 4: Plugin System Implementation (TDD)

This phase focuses on the architecture for extensibility, allowing new simulations to be added in a modular way.

- [ ] **Parameter Schema System:**
  - [ ] Define the structure for the `ParameterSchema`.
  - [ ] Write tests for the `PropertyInspectorSystem`.
  - [ ] Implement the `PropertyInspectorSystem`.
    - [ ] It should read the schema from the currently selected entity's plugin.
    - [ ] It should dynamically generate UI controls using the `IUIManager` (Tweakpane).
    - [ ] It should handle updating component data when the UI controls are changed.

- [ ] **Auto Plugin Registration:**
  - [ ] Design the manifest file for plugins (e.g., `plugin.json`).
  - [ ] Write tests for the auto-registration mechanism.
  - [ ] Implement the startup logic that:
    - [ ] Scans the `src/plugins` directory.
    - [ ] Reads the manifest from each plugin folder.
    - [ ] Automatically registers and initializes each discovered plugin.
