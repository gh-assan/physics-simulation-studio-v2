import type { ILogger } from "@interfaces/ILogger";
import { createRenderingContext } from "@rendering/createRenderingContext";
import * as THREE from "three";

// Mock logger
const createMockLogger = (): ILogger => ({
  setLevel: jest.fn(),
  getLevel: jest.fn(() => "info"),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
});

describe("GraphicsManager color determinism", () => {
  it("assigns same base color for same id regardless of creation order", () => {
    const logger = createMockLogger();

    // First rendering context - create A then B
    const ctx1 = createRenderingContext({ logger });
    const geom1 = new THREE.SphereGeometry(1, 32, 32);
    const mat1A = ctx1.materials.create({ kind: "lambert" }, { entityId: "id-A", policyName: "default" });
    const mesh1A = new THREE.Mesh(geom1, mat1A);
    mesh1A.position.set(0, 0, 0);
    ctx1.registry.create({ id: "id-A", object: mesh1A });
    ctx1.scene.add(mesh1A);

    const geom1B = new THREE.SphereGeometry(1, 32, 32);
    const mat1B = ctx1.materials.create({ kind: "lambert" }, { entityId: "id-B", policyName: "default" });
    const mesh1B = new THREE.Mesh(geom1B, mat1B);
    mesh1B.position.set(0, 0, 0);
    ctx1.registry.create({ id: "id-B", object: mesh1B });
    ctx1.scene.add(mesh1B);

    const color1 = (mat1A as any).userData?.__assignedColor;

    // Second rendering context - create B then A
    const ctx2 = createRenderingContext({ logger });
    const geom2B = new THREE.SphereGeometry(1, 32, 32);
    const mat2B = ctx2.materials.create({ kind: "lambert" }, { entityId: "id-B", policyName: "default" });
    const mesh2B = new THREE.Mesh(geom2B, mat2B);
    mesh2B.position.set(0, 0, 0);
    ctx2.registry.create({ id: "id-B", object: mesh2B });
    ctx2.scene.add(mesh2B);

    const geom2A = new THREE.SphereGeometry(1, 32, 32);
    const mat2A = ctx2.materials.create({ kind: "lambert" }, { entityId: "id-A", policyName: "default" });
    const mesh2A = new THREE.Mesh(geom2A, mat2A);
    mesh2A.position.set(0, 0, 0);
    ctx2.registry.create({ id: "id-A", object: mesh2A });
    ctx2.scene.add(mesh2A);

    const color2 = (mat2A as any).userData?.__assignedColor;

    expect(color1).toBeDefined();
    expect(color2).toBeDefined();
    // Same ID should get same color regardless of creation order
    expect(color1).toBe(color2);
  });
});
