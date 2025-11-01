# Project V2 Blueprint: Physics Simulation Studio

This document serves as a comprehensive blueprint for creating Version 2 of the Physics Simulation Studio. It synthesizes the vision, architecture, key learnings, and established protocols from the original project to guide the development of a cleaner, more robust, and maintainable application.

## 1. Project Overview & Vision

**Vision:** To build a flexible, high-performance, and user-friendly environment where creators can design, simulate, and share a wide array of physical phenomena directly in the browser.

**Core Principles:**
- **Frontend-Only:** The entire application runs in the browser with no required server-side components.
- **Extensible via Plugins:** New simulation types are added as discrete, self-contained modules.
- **High Performance:** Leverages WebAssembly-based physics engines (e.g., Rapier.rs).
- **Data-Driven:** Simulation states should be serializable to/from JSON for saving, loading, and sharing.
- **Decoupled Logic:** Simulation logic must be strictly separated from rendering logic.

## 2. Core Architecture

The architecture for V2 is built on successful patterns developed and refined in V1, with a major evolution to **service-based rendering** introduced in v2.0.0.

### 2.1. Rendering Architecture (v2.0.0+)

#### RenderingContext: Service-Based Architecture

The rendering system is built around **RenderingContext**, a service composition hub that provides specialized rendering services:

```typescript
class RenderingContext {
  readonly scene: Scene;
  readonly camera: Camera;
  readonly renderer: WebGLRenderer;
  
  // Core Services
  readonly registry: ObjectRegistry;           // O(1) object lifecycle
  readonly materials: MaterialPolicyManager;   // Appearance policies
  readonly geometry: GeometryPoolManager;      // Memory efficiency
  readonly infrastructure: InfrastructureService; // Lighting
  readonly selection: SelectionService;        // Interaction
  readonly controls: CameraControlsService;    // Camera
  readonly effects: EffectsCoordinator;        // Visual effects
  readonly instancing: InstanceManager;        // Performance
  
  readonly disposal: DisposalCoordinator;      // Lifecycle
}
```

#### Service Responsibilities

| Service | Responsibility | Key Benefits |
|---------|---------------|--------------|
| **ObjectRegistry** | Object lifecycle management | O(1) lookups vs O(n) scene scanning |
| **MaterialPolicyManager** | Appearance control | Consistent visual policies |
| **GeometryPoolManager** | Geometry pooling | 90% memory reduction for repeated shapes |
| **InfrastructureService** | Lighting & environment | Centralized scene infrastructure |
| **SelectionService** | User interaction | Decoupled selection logic |
| **CameraControlsService** | Camera management | Pluggable control schemes |
| **EffectsCoordinator** | Visual effects | Centralized effect management |
| **InstanceManager** | Instancing optimization | Automatic batching for performance |

#### Design Principles

1. **Service Composition**: Each service has a single, well-defined responsibility
2. **Explicit Lifecycle**: Objects managed via `RegistryHandle` pattern for clear ownership
3. **Performance First**: O(1) lookups, pooling, and instancing by default
4. **Extensible Policies**: Material and lighting policies are pluggable
5. **Type Safety**: Full TypeScript typing throughout all services

#### Migration from GraphicsManager

**GraphicsManager (Deprecated in v2.0.0)**:
- Monolithic class (1000+ lines)
- O(n) scene scanning for object lookups
- Implicit object lifecycle management
- Limited extensibility
- Will be removed in v3.0.0

**RenderingContext (v2.0.0+)**:
- Service composition (8 specialized services)
- O(1) Map-based lookups via ObjectRegistry
- Explicit handle-based lifecycle
- Fully extensible via service composition and policies
- Current standard architecture

See: [Migration Guide](migration/graphicsmanager-to-renderingcontext.md) | [Three.js Exposure Architecture](architecture/three-exposure-migration.md)

#### API Deprecation Timeline

##### v2.0.0 (Current - October 2025)
- ✅ **RenderingContext introduced** with 8 specialized services
- ⚠️ **GraphicsManager deprecated** but fully functional
- ✅ **Dual-mode support** in all core renderers:
  - RigidBodyRenderer
  - VelocityVectorRenderer
  - SolarSystemRenderer
- ✅ **Migration guide available**
- ⚠️ JSDoc deprecation warnings on `addMesh()`, `updateMesh()`, `removeMesh()`

##### v2.x (Transition Period - Nov 2025 - Q2 2026)
- Both APIs fully supported (no breaking changes)
- Migration encouraged via documentation and examples
- Runtime deprecation warnings in development mode
- Active migration support via GitHub issues

##### v3.0.0 (Planned - Q3 2026)
- ❌ **GraphicsManager removed entirely**
- ❌ Dual-mode code paths removed from all renderers
- ❌ `renderingHost` property removed from `CoreServiceBag`
- ✅ **RenderingContext as sole rendering API**
- ✅ Cleaner codebase (~400 lines removed)
- ✅ Improved performance (no legacy overhead)

##### Migration Support
- **Documentation**: [Migration Guide](migration/graphicsmanager-to-renderingcontext.md)
- **Examples**: See `src/plugins/*/` for dual-mode implementations
- **Support**: GitHub issues tagged `migration-support`

#### RenderingContext Service Composition

```
┌─────────────────────────────────────────────────────────────┐
│                      RenderingContext                        │
│  (Facade providing unified access to rendering services)    │
└──────────────────┬──────────────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
        ▼                     ▼
┌───────────────┐    ┌────────────────┐
│ ObjectRegistry│    │ MaterialPolicy │
│   (Lifecycle) │    │   (Appearance) │
└───────────────┘    └────────────────┘
        │                     │
        ▼                     ▼
┌───────────────┐    ┌────────────────┐
│ GeometryPool  │    │Infrastructure  │
│   (Memory)    │    │   (Lighting)   │
└───────────────┘    └────────────────┘
        │                     │
        ▼                     ▼
┌───────────────┐    ┌────────────────┐
│ Selection     │    │ CameraControls │
│(Interaction)  │    │   (Camera)     │
└───────────────┘    └────────────────┘
        │                     │
        ▼                     ▼
┌───────────────┐    ┌────────────────┐
│ Effects       │    │ Instance       │
│ (Visuals)     │    │ (Performance)  │
└───────────────┘    └────────────────┘
```

**Object Lifecycle Flow**:
```
1. Create:     const handle = registry.create({ id, object });
2. Track:      this.handles.set(id, handle);
3. Query:      const obj = registry.get(id);  // O(1) lookup
4. Update:     handle.update({ position, quaternion });
5. Dispose:    handle.dispose();  // Removes from registry + scene
```

**Performance Benefits**:
- **Registry**: O(1) lookups vs O(n) scene.children scan (10-100x faster)
- **Geometry**: Pooling reduces allocations by 90% for repeated shapes
- **Material**: Policy caching eliminates redundant material creation
- **Instancing**: Automatic batching for identical objects

### 2.2. Primary Pattern: ECS + Plugins

- **Entity-Component-System (ECS):** The runtime core of the application. It favors composition over inheritance, providing a performant and flexible way to manage the state and behavior of simulated objects.
    - **Entities:** Simple identifiers.
    - **Components:** Raw data.
    - **Systems:** Pure logic that operates on components.
- **Plugin-Based Architecture:** Sits atop ECS to provide extensibility. Each simulation (e.g., rigid-body, flag, water) is a self-contained **Plugin** that registers its own components and systems with the core ECS world. A future expansion (Phase 11) will evolve the current baseline rigid body plugin into an instrumented, performance-aware module (see `docs/tasks/11-rigid-body-simulation.md`).

### 2.2. Centralized Orchestration (Key V1 Learning)

A major lesson from V1 was to avoid scattered logic. V2 must adopt a centralized orchestration pattern from the start.

- **`VisibilityOrchestrator`:** A master coordinator for ALL visibility in the application. It manages the visibility of both UI panels and 3D objects in the scene, ensuring they are synchronized.
- **`RenderOrchestrator`:** A centralized manager for all 3D rendering. It is responsible for:
    - Registering and managing individual `IRenderer` implementations (e.g., `FlagRenderer`, `GridRenderer`).
    - Coordinating scene clearing and render requests to optimize performance.
    - Managing persistent scene objects like lights and grids.

### 2.3. Plugin-Owned Parameter System (Key V1 Learning)

V1's evolution proved that a decentralized, plugin-owned parameter system is vastly superior.

- **No Central Registry:** Eliminate any central parameter registry.
- **Plugin-Defined Schema:** Each plugin is responsible for defining and exposing its own parameter schema. This includes component properties, their types, ranges, and UI groupings.
- **Dynamic UI Generation:** A single, simple `PropertyInspectorSystem` reads the parameter schema from the currently selected entity's plugin and dynamically generates the UI controls (using Tweakpane).
- **Benefits:** This approach dramatically reduces boilerplate, improves modularity, and makes plugins truly self-contained.

## 3. Key Interfaces & Contracts

A minimal, well-defined set of interfaces is crucial for enforcing architectural boundaries.

- **`IStudio`:** The main application facade, providing access to core managers.
- **`ISimulationPlugin`:** The contract for all simulation plugins. Must include methods for:
    - `getName(): string`
    - `register(world, context)`
    - `getSystems(): System[]`
    - `getParameterSchema()`
- **`IRenderer`:** A standardized interface for all renderers, managed by the `RenderOrchestrator`.
    - `update(world, deltaTime)`
    - `clear()`
    - `dispose()`
- **`IGraphicsManager`:** Abstracts the underlying 3D rendering library (e.g., Three.js).
- **`IPhysicsEngine`:** Abstracts the physics engine (e.g., Rapier.rs).
- **`IUIManager`:** Abstracts the UI framework (e.g., Tweakpane).
- **`IApplicationEventBus`:** For decoupled communication between systems.

## 4. Key Learnings & Postmortems (For V2)

These are critical lessons from V1 that must be applied to V2 to avoid repeating mistakes.

### 4.1. Testing Environment Setup

- **Problem:** Jest failed to handle ES modules from libraries like Three.js, causing `SyntaxError: Cannot use import statement outside a module`.
- **V2 Solution:** Configure Jest correctly from the start to transform required modules.
  ```javascript
  // jest.config.js
  module.exports = {
    transformIgnorePatterns: [
      "node_modules/(?!(three)/)" // Or other ESM modules
    ],
    // ... other ESM-related settings
  };
  ```
- **Protocol:** When testing components with heavy external dependencies (like graphics), prefer creating lightweight mocks (`MockGraphicsManager`) for integration tests to improve speed and reduce setup complexity.

### 4.2. Code Quality & Console Pollution

- **Problem:** `console.log` statements used for debugging were left in the codebase, polluting the console and making it hard to track real issues.
- **V2 Solution:**
    - **Implement a Logger:** Use a proper logging utility (`ILogger`) with different levels (debug, info, warn, error).
    - **TDD for Cleanup:** Use tests to assert that no unexpected console output occurs during operations.
    - **Strict Linting:** Enforce a "no-console" linting rule in production code.

### 4.3. File & Project Structure

- **Problem:** Test files were placed in incorrect directories (`src/tests/`), which were not included in the `tsconfig.json`, leading to linting and build errors.
- **V2 Solution:** Establish a clear and consistent directory structure and enforce it.
    - **`src/`:** For all source code.
    - **`test/`:** For all test files.
    - **`tsconfig.json`:** The `"include"` property must be the single source of truth for which files are part of the project.

## 5. Engineering & Development Protocols

A disciplined engineering culture is non-negotiable. The following protocols are mandatory for all contributors, including AI assistants.

### 5.1. Test-Driven Development (TDD)
All functional code must be developed following the Red-Green-Refactor cycle. No feature or bug fix is considered complete without corresponding automated tests that prove its correctness.

### 5.2. Change Control Protocol
- **Start Clean:** Before beginning any work, the developer must run the `npm run pre-change` script to ensure the codebase is stable and passing all checks.
- **Atomic Commits:** Commits must be small, logical, and self-contained. Each commit should represent a single piece of work and must have a clear, descriptive message.
- **Commit Safe:** The `npm run safe-commit` script, which bundles safety checks with the commit process, is the preferred method for committing changes.
- **Emergency Rollback:** In case of a critical error after a change, developers should be prepared to use `git checkout -- .` to revert files to their last known good state.

### 5.3. Code Quality and Style
- **Automated Formatting:** All code will be automatically formatted using the project's designated tool (e.g., Prettier, `gts fix`). This is not optional and will be enforced by pre-commit hooks.
- **Linting:** All code must pass the project's linting rules (`npm run lint`) before it can be merged. Linters check for common errors, style issues, and potential bugs.
- **Styling Conventions:** All new CSS and component styles must adhere to the BEM (Block-Element-Modifier) naming convention to ensure scalability and prevent style conflicts.

### 5.4. AI Assistant Collaboration
AI assistants are valuable tools but must operate within the project's established protocols. Any code generated by an AI must be treated as if it were written by a junior developer: it must be fully understood, tested, and vetted by the human developer before being committed. AI assistants are required to follow the TDD workflow and are subject to the same quality standards as any other contributor.

### 5.5. Protocol Enforcement
These are not just guidelines; they are rules. Where possible, protocols will be enforced through automation, such as:
- **Git Hooks:** Pre-commit hooks will run linters, formatters, and safety checks to prevent bad code from ever entering the repository.
- **Continuous Integration (CI):** The CI pipeline will run the full suite of tests on every proposed change, automatically blocking any changes that break the build or fail tests.

## 6. Technology Stack & Configuration

- **Language:** TypeScript
- **Physics:** @dimforge/rapier3d-compat
- **Rendering:** Three.js
- **UI Controls:** Tweakpane
- **Build/Dev:** Vite
- **Testing:** Jest
- **Linting:** ESLint, Stylelint, `gts` (Google TypeScript Style)
- **`tsconfig.json`:**
    - Set up path aliases (`@core/*`, `@plugins/*`) for clean imports.
    - Ensure `include` is correctly configured to cover all `src` and `test` files.
- **`vite.config.ts`:** Configure Vite to resolve the same path aliases used in `tsconfig.json`.

## 7. Project Structure (Recommended)

```
/
|-- /src/
|   |-- /core/          # Core, reusable logic (ECS, EventBus, Orchestrators)
|   |-- /studio/        # Main application logic, UI, entry point (main.ts)
|   |-- /plugins/       # Self-contained simulation plugins
|   |   |-- /flag-simulation/
|   |   |-- /water-simulation/
|   |-- /interfaces/    # All core interface definitions (IStudio.ts, etc.)
|-- /test/
|   |-- /core/
|   |-- /plugins/
|   |-- /mocks/         # Mock implementations for testing
|-- package.json
|-- tsconfig.json
|-- vite.config.ts
|-- jest.config.js
```

## 8. Build & Automation Scripts (`package.json`)

V2 should include a rich set of scripts to automate development tasks.

- **`test`:** `jest` - Runs the test suite.
- **`build`:** `vite build` - Creates a production build.
- **`dev`:** `vite` - Starts the development server with hot reloading.
- **`lint`:** Runs ESLint, Stylelint, and other code quality checks.
- **`format`:** Automatically formats code according to project standards.
- **`safety-check`:** A script that runs `lint`, `build`, and `test` in sequence.
- **`pre-change`:** A script to be run before any code change, likely an alias for `safety-check`.

## 9. Non-Technical Explanations of Core Concepts

This section explains the main ideas of the simulation studio in simple, non-technical terms.

### Parameters
Think of **parameters** as the "dials and sliders" on a control panel. They are the settings you can change to affect how a simulation behaves. For example, in a simulation of a falling ball, the parameters might be:
- **Gravity:** A slider to make the ball fall faster or slower.
- **Bounciness:** A dial to control how high the ball bounces.
- **Color:** A color picker to change the ball's appearance.
Each simulation plugin (like the flag or water simulation) has its own unique set of parameters you can tweak.

### Algorithm
An **algorithm** is the "recipe" or "set of rules" that the simulation follows. It's the core logic that tells the computer what to do at each step.
- For the **flag simulation**, the algorithm is the recipe that calculates how each point on the flag's cloth should move based on the wind's strength, the flag's weight, and how it's attached to the pole.
- For a **solar system simulation**, the algorithm would be the laws of gravity that dictate how planets orbit the sun.

### Rendering
**Rendering** is the process of "drawing" the simulation on the screen. The physics simulation calculates where everything is (the position of a ball, the shape of a flag), but it doesn't know how to draw it. The rendering engine takes that information and creates the visual image that we see. It's like an artist who takes data and turns it into a picture. This separation allows us to change the art style (e.g., from realistic to cartoonish) without changing the physics rules.

### Viewport
The **viewport** is the "window" or "viewing area" on your screen where the simulation is visible. It's the rectangular box that contains the 3D world. You can think of it as the stage where the simulation performs.

### Camera
The **camera** is your set of "eyes" inside the 3D world. It determines your perspective on the simulation. You can control the camera to:
- **Pan:** Move your view left, right, up, or down.
- **Zoom:** Move closer to or further away from the objects.
- **Orbit/Rotate:** Circle around an object to see it from different angles.
Just like a film director choosing a camera shot, you use the camera to focus on the most interesting parts of the simulation.

### General Settings
**General settings** are the controls for the entire Physics Simulation Studio application, not for one specific simulation. These are options that affect the overall user experience, such as:
- Changing the theme from light mode to dark mode.
- Showing or hiding performance graphs (like frames-per-second).
- Adjusting the background color of the 3D world.
- Managing saved projects or user preferences.

### Event Bus
An **Event Bus** is like a "public announcement system" or a town crier for the application. When something important happens (e.g., "the user clicked the Play button"), a message (an "event") is broadcast on the bus. Any other part of the application can "listen" for these announcements and react to them. This is powerful because the different parts don't need to know about each other; they only need to listen to the central bus. This keeps the application modular and easy to manage.

### State Management
**State Management** refers to managing the application's "official memory." The "state" is a single, reliable source of truth that holds all the important information at any given moment, such as:
- Is the simulation currently playing or paused?
- Which simulation is currently loaded?
- What is the current value of the gravity parameter?
By centralizing all this information, we can ensure the entire application is consistent. When the state changes (e.g., the simulation is paused), every part of the UI updates automatically.

### Flux-Type Commands
**Flux-type commands** are a way to make changes to the application's "official memory" (the state) in a predictable way. Instead of letting any part of the application change the memory directly, components must issue a formal request, called a "command" or "action." For example, instead of telling the simulation to "play," a button sends a `PLAY_SIMULATION` command. This command is processed by a central authority that updates the state. This creates a strict, one-way flow of data that makes the application much easier to debug and understand.

### Auto Plugin Registration
This is a "plug-and-play" system for adding new simulations. When the application starts, it automatically looks inside a specific `plugins` folder. It reads a small manifest from each folder it finds and automatically adds that simulation to the user interface. This means a developer can create a brand new simulation and simply drop its folder into the `plugins` directory. The next time the application starts, the new simulation will appear in the menu, with no extra code changes needed in the main application.

### Parameter Schema
A **Parameter Schema** is a "blueprint for a control panel." For each simulation plugin, the developer creates a file that describes all of its unique parameters. This blueprint defines everything about each parameter: its name (like "Wind Speed"), its type (e.g., a slider, a color picker, a checkbox), its default value, and its minimum/maximum range. The main application reads this schema and uses it to automatically build the sliders, dials, and buttons for the side panel. This way, every plugin can have a rich, custom control panel without the developer having to manually write any UI code.

### Learnings (Postmortems)
This refers to the practice of keeping a "captain's log" or a "book of lessons learned" for the project. Whenever a significant mistake is made, a bug is fixed, or a complex problem is solved, the team writes a "postmortem" entry. This note explains what happened, why it happened, and what steps should be taken to avoid the problem in the future. Before starting new work, developers (and AI assistants) review this log to benefit from past experience and avoid repeating the same errors.

### Scripts
**Scripts** are "automated helpers" or "shortcuts" that make development easier. Instead of developers needing to remember and type long, complex terminal commands, we create simple aliases for them in the `package.json` file. For example:
- `npm run dev`: A simple shortcut to start the local development server.
- `npm test`: A one-word command to run the entire test suite.
- `npm run safety-check`: A powerful helper that automatically runs a whole sequence of quality checks (like checking for code errors, building the project, and running all tests) to ensure the project is in a good state.

### Documentation Structure
This is the project's "library" or "filing cabinet." Instead of documents and notes being scattered in random places, all project information is organized into a clear folder structure within the `docs` directory. There are specific folders for architectural diagrams, how-to guides, analysis reports, and more. This makes it easy for any team member to find the exact information they need, ensuring that important knowledge is preserved and accessible.

### Integration Tests
These tests check how different parts of the application work *together*. Think of it like building a car. You can test the lightbulb on its own (a "unit test"), but you also need to test if the lightbulb turns on when you flip the switch on the dashboard. This second test is an **integration test**—it checks that the switch, the wiring, and the bulb are all "integrated" correctly.

In our project, an integration test might verify that when the user clicks the "Play" button, the physics engine starts, and the 3D model on the screen begins to move as expected. These tests are crucial for making sure the application works as a complete system.
