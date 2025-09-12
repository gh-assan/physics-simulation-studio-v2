# Phase 2: Core Architecture Implementation (TDD)

This phase involves building the fundamental, reusable pieces of the application's architecture using a strict Test-Driven Development approach.

- [x] **Core Interfaces:**
  - [x] Define `IApplicationEventBus.ts`
  - [x] Define `IGraphicsManager.ts`
  - [x] Define `IPhysicsEngine.ts`
  - [x] Define `IUIManager.ts`
  - [x] Define `ILogger.ts`
  - [x] Define `IRenderer.ts`
  - [x] Define `IStudio.ts`
  - [x] Define `ISimulationPlugin.ts`

- [x] **Core Implementations (with Tests):**
  - [x] Implement a simple `ApplicationEventBus`.
  - [x] Implement `GraphicsManager` (abstracting Three.js).
  - [x] Implement `PhysicsEngine` (abstracting Rapier.rs).
  - [x] Implement `UIManager` (abstracting Tweakpane).
  - [x] Implement a basic `Logger`.
  - [x] Implement the core ECS system (Entity, Component, System classes).
