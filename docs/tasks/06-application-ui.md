# Phase 6: Studio Application & UI

This phase involves building the main application entry point and the primary user interface.

- [ ] **Main Application (`main.ts`):**
  - [ ] Set up the main application loop.
  - [ ] Initialize the core systems (ECS, EventBus, Orchestrators).
  - [ ] Run the plugin auto-registration process.
  - [ ] Start the update/render loop.

- [ ] **Scene Setup:**
  - [ ] Initialize the Three.js `Scene`, `Camera`, and `WebGLRenderer`.
  - [ ] Add basic lighting and a grid helper to the scene, managed by the `RenderOrchestrator`.
  - [ ] Implement camera controls (orbit, pan, zoom).

- [ ] **UI Setup:**
  - [ ] Initialize Tweakpane as the main UI panel.
  - [ ] Create sections for:
    - [ ] A dropdown to select the active simulation plugin.
    - [ ] The dynamic property inspector panel.
    - [ ] General application settings (e.g., theme, background color).
  - [ ] Connect UI events to the `ApplicationEventBus` and orchestrators.
