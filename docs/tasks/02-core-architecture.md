# Phase 2: Core Architecture Implementation (TDD)

This phase involves building the fundamental, reusable pieces of the application's architecture using a strict Test-Driven Development approach.

- [ ] **Core Interfaces:**
  - [ ] Define `IApplicationEventBus.ts`
  - [ ] Define `IGraphicsManager.ts`
  - [ ] Define `IPhysicsEngine.ts`
  - [ ] Define `IUIManager.ts`
  - [ ] Define `ILogger.ts`
  - [ ] Define `IRenderer.ts`
  - [ ] Define `IStudio.ts`
  - [ ] Define `ISimulationPlugin.ts`

- [ ] **Core Implementations (with Tests):**
  - [ ] Implement a simple `ApplicationEventBus`.
  - [ ] Implement `GraphicsManager` (abstracting Three.js).
  - [ ] Implement `PhysicsEngine` (abstracting Rapier.rs).
  - [ ] Implement `UIManager` (abstracting Tweakpane).
  - [ ] Implement a basic `Logger`.
  - [ ] Implement the core ECS system (Entity, Component, System classes).
