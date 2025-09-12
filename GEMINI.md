# Gemini AI Assistant Guide: Physics Simulation Studio V2

This document provides a comprehensive guide for the Gemini AI assistant to effectively understand and contribute to the Physics Simulation Studio V2 project.

## 1. Project Overview

The Physics Simulation Studio is a frontend-only, browser-based application designed to provide a flexible, high-performance, and user-friendly environment for creating, simulating, and sharing a wide array of physical phenomena.

*   **Core Purpose**: To allow users to design and interact with various physics simulations directly in the browser.
*   **Main Technologies**:
    *   **Language**: TypeScript
    *   **Physics Engine**: `@dimforge/rapier3d-compat` (WebAssembly-based)
    *   **Rendering**: Three.js
    *   **UI Controls**: Tweakpane
    *   **Build Tool**: Vite
    *   **Testing**: Jest
    *   **Linting/Formatting**: ESLint, Stylelint, Google TypeScript Style (`gts`)
*   **Architecture**: The project uses a modern, decoupled architecture:
    *   **ECS (Entity-Component-System)**: The core pattern for managing simulation state and logic, favoring composition over inheritance.
    *   **Plugin-Based Extensibility**: New simulation types (e.g., rigid-body, flag, water) are added as self-contained, 
    
## 2. Building and Running

The project is managed with `npm` and contains a rich set of scripts to automate development tasks.

*   **`npm run dev`**: Starts the development server using Vite, which provides hot module replacement for a fast and efficient development workflow.
*   **`npm run build`**: Compiles the TypeScript code into JavaScript, preparing the project for production.
*   **`npm test`**: Runs the entire test suite using Jest. This is a critical command for ensuring code quality and correctness.
*   **`npm run lint`**: Executes `gts lint` to check the code against the Google TypeScript Style guide and also runs CSS linting.
*   **`npm run format`**: Automatically fixes formatting issues in the code using `gts fix`.

## 3. Development Conventions

This project enforces a strict and disciplined engineering culture through mandatory protocols. Adherence to these is critical for all contributions.

*   **Mandatory AI Assistant Protocol**:
    *   **You MUST read and strictly adhere to the AI Assistant Development Protocol before making any changes.**
    *   **File Path**: `docs/protocols/assistant-protocol.md`
    *   This protocol is the single source of truth for your operational guidelines.

*   **Test-Driven Development (TDD) is MANDATORY**:
    1.  **Red**: Write a failing test that defines the desired functionality or bug fix.
    2.  **Green**: Write the *minimum* amount of code required to make the test pass.
    3.  **Refactor**: Improve the code's structure and readability while ensuring all tests continue to pass.

*   **Pre-Change Safety Check**:
    *   Before starting *any* work, you **MUST** run `npm run pre-change`.
    *   This script ensures the codebase is stable and all checks are passing. If it fails, you must stop and fix the issues before proceeding.

*   **Atomic & Safe Commits**:
    *   Commits should be small, logical, and self-contained.
    *   The preferred method for committing is `npm run safe-commit`, which bundles all safety checks (`lint`, `build`, `test`) into the commit process to prevent introducing errors.

*   **Code Quality and Style**:
    *   **Styling**: All new CSS and component styles must follow the **BEM (Block-Element-Modifier)** naming convention.

*   **Emergency Rollback**:
    *   If any change breaks the build, fails tests, or causes a regression, be prepared to immediately revert the changes using `git checkout -- .` and `git clean -fd` to restore the last known good state.
