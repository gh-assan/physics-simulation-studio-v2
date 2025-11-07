# Phase 4: Plugin System Implementation (TDD)

This phase focuses on the architecture for extensibility, allowing new simulations to be added in a modular way.

- [x] **Parameter Schema System:**
  - [x] Define the structure for the `ParameterSchema`.
  - [x] Write tests for the `PropertyInspectorSystem`.
  - [x] Implement the `PropertyInspectorSystem`.
    - [x] It should read the schema from the currently selected entity's plugin.
    - [x] It should dynamically generate UI controls using the `IUIManager` (Tweakpane).
    - [x] It should handle updating component data when the UI controls are changed.
- [x] **Auto Plugin Registration:**
  - [x] Design the manifest file for plugins (e.g., `plugin.json`).
  - [x] Write tests for the auto-registration mechanism.
  - [x] Implement the startup logic that:
    - [x] Scans the `src/plugins` directory.
    - [x] Reads the manifest from each plugin folder.
    - [x] Automatically registers and initializes each discovered plugin.
