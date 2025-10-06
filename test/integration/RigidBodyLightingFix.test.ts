import { GraphicsManager } from "@core/GraphicsManager";
import * as THREE from "three";

jest.mock("three", () => {
  const originalThree = jest.requireActual("three");
  return {
    ...originalThree,
    WebGLRenderer: jest.fn(() => ({
      setSize: jest.fn(),
      domElement: document.createElement("div"),
      render: jest.fn(),
      setClearColor: jest.fn(),
      shadowMap: { enabled: false },
    })),
  };
});

jest.mock("three/examples/jsm/controls/OrbitControls", () => ({
  OrbitControls: jest.fn(() => ({
    enableDamping: true,
    dampingFactor: 0.05,
    update: jest.fn(),
    dispose: jest.fn(),
  })),
}));

describe("Rigid body lighting fix", () => {
  let graphicsManager: GraphicsManager;

  beforeEach(() => {
    graphicsManager = new GraphicsManager();
  });

  it("should have default lighting infrastructure with studio-default mode", () => {
    expect(graphicsManager.getInfrastructureMode()).toBe("studio-default");

    // Ensure infrastructure is set up
    graphicsManager.ensureInfrastructure();

    // Check that basic lights are present in the scene
    const scene = (graphicsManager as any).scene;
    const lights = scene.children.filter((child: any) => child.type === "AmbientLight" || child.type === "HemisphereLight" || child.type === "DirectionalLight");

    expect(lights.length).toBeGreaterThan(0);
    console.log("Number of lights in scene:", lights.length);
    console.log(
      "Light types:",
      lights.map((l: any) => l.type)
    );
  });

  it("should create colored rigid body objects that would be visible with lighting", () => {
    // Ensure infrastructure is set up first
    graphicsManager.ensureInfrastructure();

    // Create a physics object (like rigid body plugin would)
    const physicsObj = graphicsManager.createPhysicsObject("rigid-body-cube-1", "cube", { x: 0, y: 0, z: 0 }, { width: 1, height: 1, depth: 1 });

    // Verify it has a proper color assigned (not black and not neutral gray)
    const assignedColor = physicsObj?.userData?.__assignedColor;
    expect(assignedColor).toBeDefined();
    expect(assignedColor).not.toBe(0x000000); // Not black
    expect(assignedColor).not.toBe(0x808080); // Not neutral gray (since we use core-default policy by default)

    console.log("Assigned color for rigid body object:", assignedColor?.toString(16));

    // Verify the object has a proper material
    console.log("Physics object:", physicsObj);
    console.log("Physics object material:", physicsObj?.material);
    console.log("Physics object type:", typeof physicsObj?.material);

    expect(physicsObj?.material).toBeDefined();
    expect((physicsObj?.material as any)?.type).toBe("MeshLambertMaterial");
  });

  it("should maintain infrastructure when appearance policy is changed", () => {
    // Set up infrastructure
    graphicsManager.ensureInfrastructure();

    // Change appearance policy but keep infrastructure
    graphicsManager.setAppearancePolicy("neutral");

    // Infrastructure should still be present
    expect(graphicsManager.getInfrastructureMode()).toBe("studio-default");

    const scene = (graphicsManager as any).scene;
    const lights = scene.children.filter((child: any) => child.type === "AmbientLight" || child.type === "HemisphereLight" || child.type === "DirectionalLight");

    expect(lights.length).toBeGreaterThan(0);

    // Objects created with neutral policy should still have the neutral color
    // but the lights should be available to make them visible
    const physicsObj = graphicsManager.createPhysicsObject("neutral-rigid-body", "cube", { x: 0, y: 0, z: 0 }, { width: 1, height: 1, depth: 1 });

    expect(physicsObj?.userData?.__assignedColor).toBe(0x808080); // Neutral gray
    expect(physicsObj?.userData?.__coreNeutral).toBe(true);
  });
});
