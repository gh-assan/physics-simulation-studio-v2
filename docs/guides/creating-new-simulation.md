# Creating a New Simulation Plugin (Self-Contained Guide)

This guide is based on the code structure and integration patterns used by:
- `src/plugins/rigid-body` (physics-heavy, runtime scheduler loop, scene builder, control panels)
- `src/plugins/solar-system` (domain physics adapter, renderer-driven lighting, UI actions/presets)

It is designed to be **self-contained**: if you follow it, you should not need to “go spelunking” elsewhere to get a new simulation plugin wired into Studio.

## 0. What a “plugin” is in this repo

A simulation plugin is an `ISimulationPlugin` implementation. In practice, almost all plugins should:

1. **Extend** `BaseSimulationPlugin` (it wires `world`, `renderingContext`, `eventBus`, `logger` automatically).
2. Provide:
   - **Systems** (simulation logic) via `createSystems()`.
   - **Renderers** (visuals) via `createRenderers()`.
3. Optionally provide:
   - `getEntityCreationService()` for spawning entities.
   - `getParameterSchema()` for simple schema-driven UI.
   - `getControlPanelProvider()` for richer grouped UI + actions.
   - `getSceneBuilder()` for programmatic scene construction.
   - `onSetupComplete()` and/or `onCleanup()` for lifecycle glue.

### The two “worlds” you’ll see

- **ECS world**: `@core/World` (this repo’s ECS). This is what `BaseSimulationPlugin` wires into `this.world`.
- Some plugins also interact with an external physics engine world (e.g., Rapier). That’s plugin-owned. Prefer access through `CoreServiceBag.physicsEngine` or your plugin’s own adapter.

## 1. Required folder + manifest layout

Create a new folder:

```text
src/plugins/<plugin-id>/
  index.ts
  manifest.json
  parameterSchema.ts            (optional)
  components/                   (recommended)
  systems/                      (recommended)
  rendering/                    (recommended)
  services/                     (recommended)
  __tests__/                    (recommended)
```

### 1.1 `manifest.json` (required for generated registration)

The Studio uses a generator to build `src/plugins/__generated__/plugin-descriptors.ts`.

Create:

```json
{
  "id": "<plugin-id>",
  "main": "./src/plugins/<plugin-id>/index.ts",
  "exportName": "<YourPluginClassName>",
  "displayName": "<Human readable name>"
}
```

Then run:

```bash
npm run gen:plugins
```

This updates the generated descriptor list used by `PluginRegistry.registerGenerated(...)`.

## 2. The minimum viable plugin

### 2.1 Create the plugin entry (`index.ts`)

Start with a minimal skeleton that matches the repo’s actual base types:

```ts
import { BaseSimulationPlugin } from "@core/BaseSimulationPlugin";
import type { System } from "@core/System";

export class MySimulationPlugin extends BaseSimulationPlugin {
  getName(): string {
    return "My Simulation";
  }

  protected createSystems(): System[] {
    return [];
  }

  protected createRenderers(): any[] {
    return [];
  }
}
```

That already “works” as a loadable plugin: `BaseSimulationPlugin.registerWithServices(bag)` will register the returned systems into the ECS world and register renderers with the render orchestrator if available.

## 3. ECS: components and systems

### 3.1 Components (data only)

Components extend `@core/Component` and should contain **only data**.

Example:

```ts
import { Component } from "@core/Component";

export class Cell extends Component {
  constructor(
    public x: number,
    public y: number,
    public alive: boolean
  ) {
    super();
  }
}
```

### 3.2 Systems (logic)

Systems extend `@core/System`.

- Signature is `execute(entities: Entity[], deltaMs: number): void`.
- `World.run(delta)` calls every system in order and passes **the full entity array**.
- There is no built-in “query” helper in `World` (no `getEntitiesWith`). Filter manually.

Example:

```ts
import { System } from "@core/System";
import type { Entity } from "@core/Entity";
import type { World } from "@core/World";
import { Cell } from "../components/Cell";

export class CellularAutomataSystem extends System {
  constructor(private world: World) {
    super();
  }

  execute(entities: Entity[], _deltaMs: number): void {
    // Filter entities that participate
    const cells = entities.filter((e) => e.hasComponent(Cell as any));

    // Read current state
    const snapshots = cells.map((e) => {
      const c = e.getComponent(Cell as any) as Cell;
      return { id: e.id, x: c.x, y: c.y, alive: c.alive };
    });

    // Compute next state (example placeholder)
    const nextAlive = new Map<string, boolean>();
    for (const s of snapshots) nextAlive.set(s.id, s.alive);

    // Write back to components
    for (const e of cells) {
      const c = e.getComponent(Cell as any) as Cell;
      const next = nextAlive.get(e.id);
      if (typeof next === "boolean") c.alive = next;
    }
  }
}
```

### 3.3 System dependencies pattern

Look at `rigid-body` and `solar-system` systems: they typically receive dependencies via constructor injection:

- `world` (ECS)
- `eventBus` (publish metrics / runtime events)
- plugin-owned adapters (physics adapters, query adapters)

Keep systems small and focused; prefer multiple systems over a single “god system”.

## 4. Rendering: how renderers work here

Most plugins should extend `BaseRenderer` from `@core/plugin-helpers/renderers`.

`BaseRenderer` manages:
- entity→mesh mapping
- create/update/remove lifecycle
- registration in the global `ObjectRegistry`

You implement 3 methods:
- `shouldRenderEntity(entity)`
- `createMeshForEntity(entity)`
- `updateMesh(entity, mesh)`

### 4.1 Minimal renderer example

```ts
import { BaseRenderer, syncMeshToPosition } from "@core/plugin-helpers/renderers";
import type { Entity } from "@core/Entity";
import type { World } from "@core/World";
import type { RenderingContext } from "@rendering/RenderingContext";
import { Mesh } from "@rendering/three";
import { Cell } from "../components/Cell";

export class CellRenderer extends BaseRenderer {
  constructor(ctx: RenderingContext, world: World) {
    super(ctx, world);
  }

  protected shouldRenderEntity(entity: Entity): boolean {
    return entity.hasComponent(Cell as any);
  }

  protected createMeshForEntity(entity: Entity): Mesh {
    const geom = this.ctx.geometry.acquire("box", { width: 1, height: 1, depth: 1 });
    const mat = this.ctx.materials.create({ kind: "lambert" }, { entityId: entity.id, policyName: "default" });
    const mesh = new Mesh(geom, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  protected updateMesh(entity: Entity, mesh: Mesh): void {
    // If you have your own Position component, prefer:
    // syncMeshToPosition(mesh, position)
    // Otherwise update directly.
    const cell = entity.getComponent(Cell as any) as Cell;
    mesh.position.set(cell.x, 0, cell.y);
  }
}
```

Notes:
- Use `this.ctx.geometry.acquire(...)` to reuse pooled geometry where possible.
- Use `this.ctx.materials.create(...)` (this is how existing plugins do it).
- For transform syncing, use helpers from `@core/plugin-helpers/renderers`:
  - `syncMeshToPosition`, `syncMeshToRotation`, `syncMeshToTransform`

## 5. Spawning entities: `IEntityCreationService`

Plugins can provide an entity creation service so Studio can spawn objects without importing plugin internals.

Interface: `@interfaces/IEntityCreationService`.

Important behavior:
- `PluginRegistry` collects all plugin creation services.
- `CompositeEntityCreationService` delegates:
  - `createPhysicsObject(params)` to the first service where `supports(params.shape)` is true.
  - `createFromUIState(state, world)` to **all** services that implement it.

### 5.1 Physics-style spawning (`createPhysicsObject`)

If your plugin uses the Studio “physics object” spawn path, implement:

```ts
import { Entity } from "@core/Entity";
import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import type { PhysicsCreationParamsBase } from "@interfaces/PhysicsCreationParams";

export class MyCreationService implements IEntityCreationService {
  getName(): string {
    return "MyCreationService";
  }

  supports(kind: string): boolean {
    // Note: CompositeEntityCreationService calls this with params.shape.
    // Many plugins use values beyond the PhysicsCreationParamsBase union.
    return kind === "cube" || kind === "sphere";
  }

  createPhysicsObject(params: PhysicsCreationParamsBase): Entity {
    const e = new Entity();
    // Add your plugin components based on params
    // e.addComponent(...)
    return e;
  }
}
```

### 5.2 UI-driven spawning (`createFromUIState`) — recommended for non-physics sims

For simulations like cellular automata, fields, boids, etc., you usually want a domain-specific UI state contract.

Pattern used by `solar-system`:

```ts
import type { World } from "@core/World";

createFromUIState(state: Record<string, any>, world: World): void {
  // Decide if this state belongs to you
  const kind = state.kind;
  if (kind !== "my-sim") return;

  // Create one or many entities and add them
  // world.addEntity(entity)
}
```

In this path you are not constrained by `PhysicsCreationParamsBase`.

## 6. Plugin UI: schema parameters vs control panels

There are two UI contribution mechanisms in the repo.

### 6.1 Simple parameters: `getParameterSchema()`

Return an `IParameterSchema` object.

Example (mirrors `solar-system/parameterSchema.ts`):

```ts
import type { IParameterSchema } from "@interfaces/IParameterSchema";

export const myParameterSchema: IParameterSchema = {
  timeScale: { type: "number", label: "Time Scale", min: 0.001, max: 1_000_000, step: 1, group: "time", default: 60 },
  showGrid: { type: "boolean", label: "Show Grid", group: "rendering", default: true },
};
```

Then in your plugin:

```ts
import type { IParameterSchema } from "@interfaces/IParameterSchema";
import { myParameterSchema } from "./parameterSchema";

getParameterSchema(): IParameterSchema | null {
  return myParameterSchema;
}
```

### 6.2 Rich UI: `getControlPanelProvider()`

If you need grouped parameters + actions (buttons), implement `IControlPanelProvider`.

Pattern used by `rigid-body` and `solar-system`:
- `getParameterGroups()` returns groups (schemas + actions)
- `getCurrentParameters()` returns current values
- `updateParameter(...)` mutates plugin state and optionally publishes events

Minimal example:

```ts
import type { IControlPanelProvider } from "@interfaces/IControlPanelProvider";

getControlPanelProvider(): IControlPanelProvider {
  return {
    providerId: "my-sim-provider",
    getParameterGroups: () => [
      {
        id: "runtime",
        title: "Runtime",
        schema: [{ id: "paused", label: "Paused", type: "boolean", defaultValue: false }],
        actions: [{ id: "reset", label: "Reset", handler: () => this.reset() }],
      },
    ],
    getCurrentParameters: () => ({ runtime: { paused: this.paused } }),
    updateParameter: (groupId, parameterId, value) => {
      if (groupId === "runtime" && parameterId === "paused") this.paused = Boolean(value);
      this.eventBus?.publish?.("runtime-config-changed", { groupId, parameterId, value });
    },
  };
}
```

If you want it to appear automatically, push it into the service bag in `onSetupComplete` (this is what `solar-system` does):

```ts
protected onSetupComplete(bag: import("@interfaces/ICoreServiceBag").CoreServiceBag): void {
  const provider = this.getControlPanelProvider?.();
  if (provider && bag.controlPanelProviders) bag.controlPanelProviders.push(provider);
}
```

## 7. Runtime loops (scheduler) — for “engine stepping” or timed tasks

If your simulation needs a consistent tick independent from ECS systems (e.g., stepping a physics engine), use the scheduler from `CoreServiceBag`.

Pattern used by `rigid-body`:

```ts
protected onSetupComplete(bag: import("@interfaces/ICoreServiceBag").CoreServiceBag): void {
  const scheduler = bag.scheduler || (bag.studio as any)?.getRuntimeScheduler?.();
  if (!scheduler) return;

  scheduler.register({
    id: "my-sim-core",
    priority: 90,
    active: true,
    tick: () => {
      // advance your engine or do periodic work
    },
  });
}
```

## 8. Scene builders (optional, but common)

If you want Studio to trigger structured scene creation (like “tower” or “solar-system”), implement an `ISceneBuilder` and expose it via `getSceneBuilder()`.

How it’s used in this repo:
- `PluginRegistry` keeps the first plugin that provides `getSceneBuilder()` as the active scene builder.
- Both example plugins use a **module-level context setter** (`__set...SceneBuilderContext`) called in `onSetupComplete`.

Minimal pattern:

```ts
import { ISceneBuilder } from "@interfaces/ISceneBuilder";

// module-level context
let _ctx: { world?: import("@core/World").World } | null = null;
export function __setMySceneBuilderContext(ctx: { world: import("@core/World").World }) {
  _ctx = ctx;
}

export class MySceneBuilder implements ISceneBuilder {
  canBuildScene(scene: string): boolean {
    return scene === "my-scene";
  }

  async buildScene(scene: string, _params: Record<string, unknown>) {
    if (!this.canBuildScene(scene)) return { success: false, entityCount: 0, message: "Unsupported scene" };
    if (!_ctx?.world) return { success: false, entityCount: 0, error: "Scene builder context not set" };
    // create entities and add to _ctx.world
    return { success: true, entityCount: 0 };
  }
}
```

Then in the plugin:

```ts
getSceneBuilder(): MySceneBuilder {
  if (!this.sceneBuilder) this.sceneBuilder = new MySceneBuilder();
  return this.sceneBuilder;
}

protected onSetupComplete(bag: import("@interfaces/ICoreServiceBag").CoreServiceBag): void {
  __setMySceneBuilderContext({ world: this.world });
}
```

## 9. Lifecycle and cleanup

`BaseSimulationPlugin` implements `setActive(false)` by:
- calling `renderer.clear?.()` on all renderers
- calling `onCleanup()`

If you must also clear entities, you can:
- override `protected onCleanup()` and remove entities from `this.world`, or
- override `setActive(active)` (as `rigid-body` does) if you need special semantics.

Keep cleanup deterministic and safe to call multiple times.

## 10. End-to-end checklist (new plugin)

1. Create `src/plugins/<plugin-id>/` folder.
2. Add `manifest.json` and run `npm run gen:plugins`.
3. Implement plugin class extending `BaseSimulationPlugin`.
4. Add at least one system and/or renderer.
5. (Optional) Add `parameterSchema.ts` and return it from `getParameterSchema()`.
6. (Optional) Add `getControlPanelProvider()` for actions/groups.
7. (Optional) Add `IEntityCreationService` for spawning.
8. (Optional) Add `ISceneBuilder` for scene presets.
9. Add tests under `src/plugins/<plugin-id>/__tests__/`.

## 11. Commands you’ll use constantly

```bash
# Mandatory before changes (repo protocol)
npm run pre-change

# Generate plugin descriptors from manifest files
npm run gen:plugins

# Run only a plugin’s tests
npm test -- --testPathPatterns=src/plugins/<plugin-id>
```

## 12. Key APIs (reference)

- `BaseSimulationPlugin`: `src/core/BaseSimulationPlugin.ts`
  - wires: `this.world`, `this.renderingContext`, `this.eventBus`, `this.logger`
  - calls: `createSystems()`, `createRenderers()`, `onSetupComplete()`

- ECS:
  - `World`: `src/core/World.ts`
  - `Entity`: `src/core/Entity.ts`
  - `System`: `src/core/System.ts`
  - `Component`: `src/core/Component.ts`

- Rendering:
  - `BaseRenderer` + transform helpers: `src/core/plugin-helpers/renderers/`
  - `RenderingContext`: `src/rendering/RenderingContext.ts`

- Integration:
  - `PluginRegistry`: `src/core/PluginRegistry.ts`
  - `IEntityCreationService`: `src/interfaces/IEntityCreationService.ts`
  - `IParameterSchema`: `src/interfaces/IParameterSchema.ts`
  - `IControlPanelProvider`: `src/interfaces/IControlPanelProvider.ts`
  - `IRuntimeScheduler`: `src/interfaces/IRuntimeScheduler.ts`
  - `ISceneBuilder`: `src/interfaces/ISceneBuilder.ts`
