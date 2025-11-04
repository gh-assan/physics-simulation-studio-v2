import { SelectionService } from "@rendering/SelectionService";
import type { ISelectionService } from "@rendering/SelectionServiceTypes";
import {
  createTestMesh,
  createTestMeshes,
  expectEmissive,
  expectEmissiveIntensity,
  expectNotSelected,
  expectOriginalMaterial,
  expectSelected,
  getEmissive,
  getEmissiveIntensity,
} from "@test/helpers/renderers/selectionHelpers";
import * as THREE from "three";

describe("SelectionService", () => {
  let service: ISelectionService;
  let mockScene: THREE.Scene;

  beforeEach(() => {
    mockScene = new THREE.Scene();
    service = new SelectionService(mockScene);
  });

  afterEach(() => {
    service.dispose();
  });

  describe("Selection", () => {
    it("selects single object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1");

      expectSelected(service, "obj-1");
      expect(service.getSelected()).toEqual(["obj-1"]);
    });

    it("selects multiple objects", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      expectSelected(service, "obj-1", "obj-2");
      expect(service.getSelected()).toEqual(expect.arrayContaining(["obj-1", "obj-2"]));
    });

    it("applies highlight to selected object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1");

      expect(getEmissive(mesh)).toBeGreaterThan(0);
    });

    it("uses custom highlight color", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1", { highlightColor: 0xffff00 });

      expectEmissive(mesh, 0xffff00);
    });

    it("uses custom emissive intensity", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1", { emissiveIntensity: 0.75 });

      expectEmissiveIntensity(mesh, 0.75);
    });

    it("caches original material properties", () => {
      const mesh = createTestMesh("obj-1", { emissive: 0x00ff00, emissiveIntensity: 0.5 });
      mockScene.add(mesh);

      const originalEmissive = getEmissive(mesh);
      const originalIntensity = getEmissiveIntensity(mesh);

      service.select("obj-1");
      expect(getEmissive(mesh)).not.toBe(originalEmissive);

      service.deselect("obj-1");
      expectOriginalMaterial(mesh, originalEmissive, originalIntensity);
    });

    it("is idempotent when selecting already-selected object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1");
      const emissive1 = getEmissive(mesh);

      service.select("obj-1");
      const emissive2 = getEmissive(mesh);

      expect(emissive2).toBe(emissive1);
      expect(service.getSelected()).toEqual(["obj-1"]);
    });

    it("handles non-existent object IDs gracefully", () => {
      expect(() => service.select("non-existent")).not.toThrow();
      expectNotSelected(service, "non-existent");
    });

    it("only selects mesh objects", () => {
      const light = new THREE.DirectionalLight();
      light.userData.registryId = "light-1";
      mockScene.add(light);

      service.select("light-1");

      expectNotSelected(service, "light-1");
    });
  });

  describe("Deselection", () => {
    it("deselects single object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1");
      service.deselect("obj-1");

      expectNotSelected(service, "obj-1");
      expect(service.getSelected()).toEqual([]);
    });

    it("restores original material on deselect", () => {
      const mesh = createTestMesh("obj-1", { emissive: 0x00ff00, emissiveIntensity: 0.2 });
      mockScene.add(mesh);

      const originalEmissive = getEmissive(mesh);
      const originalIntensity = getEmissiveIntensity(mesh);

      service.select("obj-1");
      service.deselect("obj-1");

      expectOriginalMaterial(mesh, originalEmissive, originalIntensity);
    });

    it("deselects all when no ID provided", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.deselect();

      expect(service.getSelected()).toEqual([]);
      expectNotSelected(service, "obj-1", "obj-2");
    });

    it("restores all materials when deselecting all", () => {
      const mesh1 = createTestMesh("obj-1", { emissive: 0x110000 });
      const mesh2 = createTestMesh("obj-2", { emissive: 0x001100 });
      mockScene.add(mesh1, mesh2);

      const original1 = getEmissive(mesh1);
      const original2 = getEmissive(mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.deselect();

      expectEmissive(mesh1, original1);
      expectEmissive(mesh2, original2);
    });

    it("is idempotent when deselecting already-deselected object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.deselect("obj-1");
      service.deselect("obj-1");

      expectNotSelected(service, "obj-1");
    });

    it("handles deselecting non-existent object", () => {
      expect(() => service.deselect("non-existent")).not.toThrow();
    });
  });

  describe("Selection Query", () => {
    it("returns empty array when nothing selected", () => {
      expect(service.getSelected()).toEqual([]);
    });

    it("returns all selected object IDs", () => {
      const [mesh1, mesh2, mesh3] = createTestMeshes(["obj-1", "obj-2", "obj-3"]);
      mockScene.add(mesh1, mesh2, mesh3);

      service.select("obj-1");
      service.select("obj-3");

      const selected = service.getSelected();
      expect(selected).toHaveLength(2);
      expect(selected).toContain("obj-1");
      expect(selected).toContain("obj-3");
    });

    it("checks if object is selected", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");

      expectSelected(service, "obj-1");
      expectNotSelected(service, "obj-2", "non-existent");
    });
  });

  describe("Selection Options", () => {
    it("applies global selection options", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.setOptions({ highlightColor: 0x00ffff, emissiveIntensity: 0.9 });
      service.select("obj-1");

      expectEmissive(mesh, 0x00ffff);
      expectEmissiveIntensity(mesh, 0.9);
    });

    it("per-selection options override global options", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.setOptions({ highlightColor: 0xff0000 });
      service.select("obj-1", { highlightColor: 0x0000ff });

      expectEmissive(mesh, 0x0000ff);
    });

    it("uses default options if none specified", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      service.select("obj-1");

      expect(getEmissive(mesh)).toBeGreaterThan(0);
    });

    it("preserves per-selection options across multiple selections", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      service.select("obj-1", { highlightColor: 0xff0000 });
      service.select("obj-2", { highlightColor: 0x00ff00 });

      expectEmissive(mesh1, 0xff0000);
      expectEmissive(mesh2, 0x00ff00);
    });
  });

  describe("Material Cache", () => {
    it("maintains separate cache entries for each object", () => {
      const mesh1 = createTestMesh("obj-1", { emissive: 0xff0000, emissiveIntensity: 0.1 });
      const mesh2 = createTestMesh("obj-2", { emissive: 0x00ff00, emissiveIntensity: 0.2 });
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.deselect("obj-1");

      expectOriginalMaterial(mesh1, 0xff0000, 0.1);
      expect(getEmissive(mesh2)).not.toBe(0x00ff00);

      service.deselect("obj-2");

      expectOriginalMaterial(mesh2, 0x00ff00, 0.2);
    });

    it("invalidates cache when material changes", () => {
      const mesh = createTestMesh("obj-1", { emissive: 0xff0000 });
      mockScene.add(mesh);

      service.select("obj-1");

      mesh.material = new THREE.MeshLambertMaterial({ emissive: 0x00ff00 });

      service.deselect("obj-1");

      expectEmissive(mesh, 0x00ff00);
    });

    it("clears cache on disposal", () => {
      const mesh = createTestMesh("obj-1", { emissive: 0xff0000 });
      mockScene.add(mesh);

      service.select("obj-1");
      service.dispose();

      expectEmissive(mesh, 0xff0000);
    });
  });

  describe("Disposal & Cleanup", () => {
    it("deselects all objects on dispose", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.dispose();
    });

    it("restores all materials on dispose", () => {
      const mesh = createTestMesh("obj-1", { emissive: 0x00ff00, emissiveIntensity: 0.3 });
      mockScene.add(mesh);

      const originalEmissive = getEmissive(mesh);
      const originalIntensity = getEmissiveIntensity(mesh);

      service.select("obj-1");
      service.dispose();

      expectOriginalMaterial(mesh, originalEmissive, originalIntensity);
    });

    it("throws when operating after disposal", () => {
      service.dispose();

      expect(() => service.select("obj-1")).toThrow(/disposed/i);
      expect(() => service.deselect("obj-1")).toThrow(/disposed/i);
      expect(() => service.getSelected()).toThrow(/disposed/i);
      expect(() => service.isSelected("obj-1")).toThrow(/disposed/i);
      expect(() => service.setOptions({})).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid object ID", () => {
      expect(() => service.select("")).toThrow(/id/i);
      expect(() => service.select(null as any)).toThrow(/id/i);
    });

    it("throws on invalid options", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      expect(() => service.select("obj-1", { highlightColor: -1 })).toThrow(/color/i);
      expect(() => service.select("obj-1", { emissiveIntensity: -1 })).toThrow(/intensity/i);
      expect(() => service.select("obj-1", { emissiveIntensity: 2 })).toThrow(/intensity/i);
    });
  });
});
