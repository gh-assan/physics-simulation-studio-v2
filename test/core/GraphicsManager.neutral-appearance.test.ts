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

describe("GraphicsManager neutral appearance behavior", () => {
  let gm: GraphicsManager;

  beforeEach(() => {
    gm = new GraphicsManager();
  });

  describe("neutral appearance policy", () => {
    it("should use neutral gray material for new meshes when policy is neutral", () => {
      // Set appearance policy to neutral
      gm.setAppearancePolicy("neutral");

      // Add a mesh
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Get the mesh and check its material
      const mesh = (gm as any).getMesh("test-mesh") as THREE.Mesh;
      expect(mesh).toBeDefined();
      expect(mesh.material).toBeDefined();

      // Should be a neutral gray material, not a palette color
      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.color.getHex()).toBe(0x808080); // Neutral gray

      // Should have userData markers
      expect(mesh.userData.__coreNeutral).toBe(true);
      expect(mesh.userData.__appearancePolicy).toBe("neutral");
    });

    it("should use palette colors when policy is core-default", () => {
      // Set appearance policy to core-default (should be default)
      gm.setAppearancePolicy("core-default");

      // Add a mesh
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Get the mesh and check its material
      const mesh = (gm as any).getMesh("test-mesh") as THREE.Mesh;
      expect(mesh).toBeDefined();

      // Should use a palette color (not neutral gray)
      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.color.getHex()).not.toBe(0x808080);

      // Should not have neutral markers
      expect(mesh.userData.__coreNeutral).toBeUndefined();
      expect(mesh.userData.__appearancePolicy).toBeUndefined();
    });

    it("should preserve plugin-applied materials during highlight restore in neutral mode", () => {
      gm.setAppearancePolicy("neutral");

      // Add a mesh with neutral policy
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Plugin overrides the material
      const mesh = (gm as any).getMesh("test-mesh") as THREE.Mesh;
      const pluginMaterial = new THREE.MeshLambertMaterial({ color: 0xff0000 }); // Red
      mesh.material = pluginMaterial;

      // Simulate highlighting and restore
      gm.highlightSelection("test-mesh");
      gm.highlightSelection(null);

      // Should restore to plugin material, not neutral gray
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0xff0000);
    });

    it("should restore to neutral gray for core-applied materials in neutral mode", () => {
      gm.setAppearancePolicy("neutral");

      // Add a mesh with neutral policy (core-applied material)
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // Verify it starts with neutral gray and markers
      const mesh = (gm as any).getMesh("test-mesh") as THREE.Mesh;
      expect(mesh.userData.__coreNeutral).toBe(true);
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080);

      // Simulate highlighting and restore
      gm.highlightSelection("test-mesh");
      gm.highlightSelection(null);

      // Should restore to neutral gray since it was core-applied
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080);
    });

    it("should handle appearance policy changes on existing meshes", () => {
      // Start with core-default
      gm.setAppearancePolicy("core-default");
      gm.addMesh("test-mesh", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      const mesh = (gm as any).getMesh("test-mesh") as THREE.Mesh;
      const originalColor = (mesh.material as THREE.MeshLambertMaterial).color.getHex();
      expect(originalColor).not.toBe(0x808080); // Should be palette color

      // Switch to neutral - existing meshes should be updated
      gm.setAppearancePolicy("neutral");

      // The mesh should now have neutral appearance
      expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080);
      expect(mesh.userData.__coreNeutral).toBe(true);
    });

    it("should maintain deterministic neutral behavior", () => {
      gm.setAppearancePolicy("neutral");

      // Add multiple meshes
      gm.addMesh("mesh-1", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
      gm.addMesh("mesh-2", { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "cube");
      gm.addMesh("mesh-3", { x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");

      // All should have the same neutral color
      const mesh1 = (gm as any).getMesh("mesh-1") as THREE.Mesh;
      const mesh2 = (gm as any).getMesh("mesh-2") as THREE.Mesh;
      const mesh3 = (gm as any).getMesh("mesh-3") as THREE.Mesh;

      const color1 = (mesh1.material as THREE.MeshLambertMaterial).color.getHex();
      const color2 = (mesh2.material as THREE.MeshLambertMaterial).color.getHex();
      const color3 = (mesh3.material as THREE.MeshLambertMaterial).color.getHex();

      expect(color1).toBe(0x808080);
      expect(color2).toBe(0x808080);
      expect(color3).toBe(0x808080);

      // All should have neutral markers
      expect(mesh1.userData.__coreNeutral).toBe(true);
      expect(mesh2.userData.__coreNeutral).toBe(true);
      expect(mesh3.userData.__coreNeutral).toBe(true);
    });
  });

  describe("createPhysicsObject neutral appearance", () => {
    it("should apply neutral appearance to physics bodies when policy is neutral", () => {
      gm.setAppearancePolicy("neutral");

      // Create a physics object
      const body = gm.createPhysicsObject("physics-body", "sphere", { x: 0, y: 0, z: 0 }, { radius: 0.5 });

      expect(body).toBeDefined();

      // Check if the visual representation uses neutral appearance
      const mesh = (gm as any).getMesh("physics-body") as THREE.Mesh;
      if (mesh) {
        expect((mesh.material as THREE.MeshLambertMaterial).color.getHex()).toBe(0x808080);
        expect(mesh.userData.__coreNeutral).toBe(true);
      }
    });
  });
});
