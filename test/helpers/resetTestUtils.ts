/** Shared utilities for reset-related studio tests to avoid duplication. */
import { Studio } from "@studio/Studio";
import { createBaseTestEnvironment } from "./baseTestEnv";

export interface InfrastructureTrackingMocks {
  studio: Studio;
  rendering: any; // RenderingContext mock
  sceneChildren: any[];
  ensureInfrastructure?: () => { added: number; total: number };
}

/**
 * Sets up a Studio instance with mocked GraphicsManager + minimal collaborators, capturing scene children array.
 * Variants:
 *  - mode: 'idempotency' adds ensureInfrastructure + createPhysicsObject helpers
 *  - mode: 'safe' seeds initial infra + one mesh then relies on resetScene behavior
 */
export async function setupResetTestEnvironment(mode: "idempotency" | "safe"): Promise<InfrastructureTrackingMocks> {
  const sceneChildren: any[] = [];
  const INFRA_TYPES = ["AmbientLight", "DirectionalLight", "GridHelper"];

  // Provide a persistent scene object with add/remove so SafeSceneResetService
  // will execute full reset logic (including invoking ensureInfrastructure callback)
  // rather than taking the early read-only branch (which happens when remove is missing).
  const scene = {
    children: sceneChildren,
    add: (...objs: any[]) => {
      sceneChildren.push(...objs);
    },
    remove: (obj: any) => {
      const idx = sceneChildren.indexOf(obj);
      if (idx >= 0) sceneChildren.splice(idx, 1);
    },
  } as any;

  const seedInfrastructureIfNeeded = () => {
    // Only used in 'safe' mode initial seeding
    sceneChildren.push({ type: "AmbientLight" }, { type: "DirectionalLight" }, { type: "GridHelper" }, { type: "Mesh", userData: { entityId: "e1" } });
  };

  const ensureInfra = () => {
    const seen = new Set(sceneChildren.map((c) => c.type));
    let added = 0;
    for (const t of INFRA_TYPES) {
      if (!seen.has(t)) {
        sceneChildren.push({ type: t });
        added++;
      }
    }
    const total = sceneChildren.filter((c) => INFRA_TYPES.includes(c.type)).length;
    return { added, total };
  };

  const createPhysicsObject = (id: string) => {
    const mesh = { type: "Mesh", userData: { entityId: id } };
    sceneChildren.push(mesh);
    return mesh;
  };

  const renderingFactory = () => {
    if (mode === "safe") seedInfrastructureIfNeeded();
    return {
      scene,
      camera: {},
      renderer: { render: jest.fn() },
      selection: { select: jest.fn(), deselect: jest.fn() },
      effects: { flashCollision: jest.fn(), update: jest.fn() },
      registry: {
        get: jest.fn(),
        create: jest.fn((entry: any) => {
          const mesh = createPhysicsObject(entry.id);
          return { object: mesh, update: jest.fn(), setVisibility: jest.fn(), dispose: jest.fn() };
        }),
      },
      infrastructure: mode === "idempotency" ? { ensureInfrastructure: jest.fn(ensureInfra) } : {},
    };
  };

  createBaseTestEnvironment({ renderingFactory });

  const { Studio: Fresh } = await import("@studio/Studio");
  const studio = new Fresh();
  await studio.start();

  const rendering: any = (studio as any).rendering;
  return {
    studio,
    rendering,
    sceneChildren,
    ensureInfrastructure: rendering.infrastructure.ensureInfrastructure,
  };
}

export function countInfrastructure(sceneChildren: any[]): number {
  return sceneChildren.filter((c) => ["AmbientLight", "DirectionalLight", "GridHelper"].includes(c.type)).length;
}

export function countMeshes(sceneChildren: any[]): number {
  return sceneChildren.filter((c) => c.type === "Mesh").length;
}
