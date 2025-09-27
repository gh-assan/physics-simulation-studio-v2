import { Studio } from "@studio/Studio";

/**
 * Scene Reset Idempotency & Infrastructure Retention Test
 * Ensures that calling resetScene() multiple times:
 *  - Does not duplicate infrastructure objects (AmbientLight, DirectionalLight, GridHelper)
 *  - Removes dynamic meshes each time (we simulate by creating physics objects via UI API + direct graphics call)
 *  - Keeps counts stable across resets
 */

describe("Studio.resetScene idempotency", () => {
  let studio: Studio;
  let graphics: any;

  beforeEach(async () => {
    // Minimal three-less mocks for deterministic infrastructure tracking
    const sceneChildren: any[] = [];
    const scene = {
      children: sceneChildren,
      add: (o: any) => {
        sceneChildren.push(o);
      },
      remove: (o: any) => {
        const i = sceneChildren.indexOf(o);
        if (i >= 0) sceneChildren.splice(i, 1);
      },
    };

    graphics = {
      addRenderCallback: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      getScene: jest.fn(() => scene),
      getCamera: jest.fn(() => ({})),
      highlightSelection: jest.fn(),
      flashCollision: jest.fn(),
      attachVisualEffects: jest.fn(),
      ensureInfrastructure: jest.fn(() => {
        // Emulate GraphicsManager.ensureInfrastructure semantics
        const types = new Set(sceneChildren.map((c) => c.type));
        const req = ["AmbientLight", "DirectionalLight", "GridHelper"];
        let added = 0;
        for (const t of req) {
          if (!types.has(t)) {
            sceneChildren.push({ type: t });
            added++;
          }
        }
        return {
          added,
          total: sceneChildren.filter((c) => req.includes(c.type)).length,
        };
      }),
      createPhysicsObject: jest.fn((id: string) => {
        const mesh = { type: "Mesh", userData: { entityId: id } };
        sceneChildren.push(mesh);
        return mesh;
      }),
      setBackgroundColor: jest.fn(),
    };

    jest.doMock("@core/GraphicsManager", () => ({
      GraphicsManager: jest.fn().mockImplementation(() => graphics),
    }));
    jest.doMock("@core/PhysicsEngine", () => ({
      PhysicsEngine: jest
        .fn()
        .mockImplementation(() => ({
          init: jest.fn().mockResolvedValue(undefined),
          isInitialized: jest.fn(() => true),
          getWorld: jest.fn(() => ({})),
        })),
    }));
    jest.doMock("@core/UIManager", () => ({
      UIManager: jest.fn().mockImplementation(() => ({
        setEntityCreationService: jest.fn(),
        setupPluginSelection: jest.fn(),
        setupApplicationSettings: jest.fn((defaults: any, cb: any) => {
          /* ignore */
        }),
        setupSimulationControls: jest.fn(),
        setupPhysicsSettings: jest.fn(),
        setupDemoScenes: jest.fn(),
        createPhysicsObject: jest.fn((opts: any) => ({
          id: `ent-${Math.random()}`,
        })),
      })),
    }));
    jest.doMock("@core/World", () => ({
      World: jest
        .fn()
        .mockImplementation(() => ({
          clear: jest.fn(),
          getEntities: jest.fn(() => []),
        })),
    }));
    jest.doMock("@core/RenderOrchestrator", () => ({
      RenderOrchestrator: jest
        .fn()
        .mockImplementation(() => ({ update: jest.fn() })),
    }));
    jest.doMock("@core/VisibilityOrchestrator");
    jest.doMock("@core/PluginRegistry", () => ({
      PluginRegistry: jest
        .fn()
        .mockImplementation(() => ({
          autoRegisterPlugins: jest.fn().mockResolvedValue(undefined),
          getPlugins: jest.fn(() => []),
          getEntityCreationServices: jest.fn(() => []),
        })),
    }));
    jest.doMock("@core/VisualEffectsSystem", () => ({
      VisualEffectsSystem: jest
        .fn()
        .mockImplementation(() => ({
          update: jest.fn(),
          flashCollision: jest.fn(),
        })),
    }));

    const { Studio: Fresh } = await import("@studio/Studio");
    studio = new Fresh();
    await studio.start();
  });

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function countInfrastructure() {
    return graphics
      .getScene()
      .children.filter((c: any) =>
        ["AmbientLight", "DirectionalLight", "GridHelper"].includes(c.type),
      ).length;
  }

  function countMeshes() {
    return graphics.getScene().children.filter((c: any) => c.type === "Mesh")
      .length;
  }

  it("keeps infrastructure stable and removes meshes across multiple resets", () => {
    // Prime infrastructure
    studio.resetScene();
    const infraAfterFirst = countInfrastructure();
    expect(infraAfterFirst).toBe(3); // baseline expectation

    // Add some dynamic meshes via graphics + pretend UI physics entities
    graphics.createPhysicsObject("e1");
    graphics.createPhysicsObject("e2");
    graphics.createPhysicsObject("e3");
    expect(countMeshes()).toBe(3);

    // Second reset should remove meshes but not duplicate infra
    studio.resetScene();
    expect(countInfrastructure()).toBe(infraAfterFirst);
    expect(countMeshes()).toBe(0);

    // Add more meshes
    graphics.createPhysicsObject("e4");
    graphics.createPhysicsObject("e5");
    expect(countMeshes()).toBe(2);

    // Third reset still stable infra, meshes cleared
    studio.resetScene();
    expect(countInfrastructure()).toBe(infraAfterFirst);
    expect(countMeshes()).toBe(0);

    // Idempotency: subsequent resets do not change infra count
    studio.resetScene();
    studio.resetScene();
    expect(countInfrastructure()).toBe(infraAfterFirst);
  });
});
