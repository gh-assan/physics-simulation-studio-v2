import { SelectionService } from "@rendering/SelectionService";
import type { ISelectionService, SelectionOptions } from "@rendering/SelectionServiceTypes";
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
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");

      expect(service.isSelected("obj-1")).toBe(true);
      expect(service.getSelected()).toEqual(["obj-1"]);
    });

    it("selects multiple objects", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      expect(service.isSelected("obj-1")).toBe(true);
      expect(service.isSelected("obj-2")).toBe(true);
      expect(service.getSelected()).toEqual(expect.arrayContaining(["obj-1", "obj-2"]));
    });

    it("applies highlight to selected object", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");

      // Should have emissive highlight
      expect(material.emissive.getHex()).toBeGreaterThan(0);
    });

    it("uses custom highlight color", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1", { highlightColor: 0xffff00 });

      expect(material.emissive.getHex()).toBe(0xffff00);
    });

    it("uses custom emissive intensity", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1", { emissiveIntensity: 0.75 });

      expect(material.emissiveIntensity).toBe(0.75);
    });

    it("caches original material properties", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({
        emissive: 0x00ff00,
        emissiveIntensity: 0.5,
      });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      const originalEmissive = material.emissive.getHex();
      const originalIntensity = material.emissiveIntensity;

      service.select("obj-1");

      // Material changed
      expect(material.emissive.getHex()).not.toBe(originalEmissive);

      service.deselect("obj-1");

      // Original restored
      expect(material.emissive.getHex()).toBe(originalEmissive);
      expect(material.emissiveIntensity).toBe(originalIntensity);
    });

    it("is idempotent when selecting already-selected object", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");
      const emissive1 = material.emissive.getHex();

      service.select("obj-1");
      const emissive2 = material.emissive.getHex();

      expect(emissive2).toBe(emissive1);
      expect(service.getSelected()).toEqual(["obj-1"]);
    });

    it("handles non-existent object IDs gracefully", () => {
      expect(() => {
        service.select("non-existent");
      }).not.toThrow();

      expect(service.isSelected("non-existent")).toBe(false);
    });

    it("only selects mesh objects", () => {
      const light = new THREE.DirectionalLight();
      light.userData.registryId = "light-1";
      mockScene.add(light);

      service.select("light-1");

      expect(service.isSelected("light-1")).toBe(false);
    });
  });

  describe("Deselection", () => {
    it("deselects single object", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");
      service.deselect("obj-1");

      expect(service.isSelected("obj-1")).toBe(false);
      expect(service.getSelected()).toEqual([]);
    });

    it("restores original material on deselect", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({
        emissive: 0x00ff00,
        emissiveIntensity: 0.2,
      });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      const originalEmissive = material.emissive.getHex();
      const originalIntensity = material.emissiveIntensity;

      service.select("obj-1");
      service.deselect("obj-1");

      expect(material.emissive.getHex()).toBe(originalEmissive);
      expect(material.emissiveIntensity).toBe(originalIntensity);
    });

    it("deselects all when no ID provided", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.deselect();

      expect(service.getSelected()).toEqual([]);
      expect(service.isSelected("obj-1")).toBe(false);
      expect(service.isSelected("obj-2")).toBe(false);
    });

    it("restores all materials when deselecting all", () => {
      const mesh1 = new THREE.Mesh();
      const material1 = new THREE.MeshLambertMaterial({ emissive: 0x110000 });
      mesh1.material = material1;
      mesh1.userData.registryId = "obj-1";

      const mesh2 = new THREE.Mesh();
      const material2 = new THREE.MeshLambertMaterial({ emissive: 0x001100 });
      mesh2.material = material2;
      mesh2.userData.registryId = "obj-2";

      mockScene.add(mesh1, mesh2);

      const original1 = material1.emissive.getHex();
      const original2 = material2.emissive.getHex();

      service.select("obj-1");
      service.select("obj-2");

      service.deselect();

      expect(material1.emissive.getHex()).toBe(original1);
      expect(material2.emissive.getHex()).toBe(original2);
    });

    it("is idempotent when deselecting already-deselected object", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.deselect("obj-1");
      service.deselect("obj-1");

      expect(service.isSelected("obj-1")).toBe(false);
    });

    it("handles deselecting non-existent object", () => {
      expect(() => {
        service.deselect("non-existent");
      }).not.toThrow();
    });
  });

  describe("Selection Query", () => {
    it("returns empty array when nothing selected", () => {
      expect(service.getSelected()).toEqual([]);
    });

    it("returns all selected object IDs", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      const mesh3 = new THREE.Mesh();
      mesh3.userData.registryId = "obj-3";
      mockScene.add(mesh1, mesh2, mesh3);

      service.select("obj-1");
      service.select("obj-3");

      const selected = service.getSelected();
      expect(selected).toHaveLength(2);
      expect(selected).toContain("obj-1");
      expect(selected).toContain("obj-3");
    });

    it("checks if object is selected", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");

      expect(service.isSelected("obj-1")).toBe(true);
      expect(service.isSelected("obj-2")).toBe(false);
      expect(service.isSelected("non-existent")).toBe(false);
    });
  });

  describe("Selection Options", () => {
    it("applies global selection options", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.setOptions({ highlightColor: 0x00ffff, emissiveIntensity: 0.9 });

      service.select("obj-1");

      expect(material.emissive.getHex()).toBe(0x00ffff);
      expect(material.emissiveIntensity).toBe(0.9);
    });

    it("per-selection options override global options", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.setOptions({ highlightColor: 0xff0000 });
      service.select("obj-1", { highlightColor: 0x0000ff });

      expect(material.emissive.getHex()).toBe(0x0000ff);
    });

    it("uses default options if none specified", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");

      // Should apply some default highlight
      expect(material.emissive.getHex()).toBeGreaterThan(0);
    });

    it("preserves per-selection options across multiple selections", () => {
      const mesh1 = new THREE.Mesh();
      const material1 = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh1.material = material1;
      mesh1.userData.registryId = "obj-1";

      const mesh2 = new THREE.Mesh();
      const material2 = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh2.material = material2;
      mesh2.userData.registryId = "obj-2";

      mockScene.add(mesh1, mesh2);

      service.select("obj-1", { highlightColor: 0xff0000 });
      service.select("obj-2", { highlightColor: 0x00ff00 });

      expect(material1.emissive.getHex()).toBe(0xff0000);
      expect(material2.emissive.getHex()).toBe(0x00ff00);
    });
  });

  describe("Material Cache", () => {
    it("maintains separate cache entries for each object", () => {
      const mesh1 = new THREE.Mesh();
      const material1 = new THREE.MeshLambertMaterial({
        emissive: 0xff0000,
        emissiveIntensity: 0.1,
      });
      mesh1.material = material1;
      mesh1.userData.registryId = "obj-1";

      const mesh2 = new THREE.Mesh();
      const material2 = new THREE.MeshLambertMaterial({
        emissive: 0x00ff00,
        emissiveIntensity: 0.2,
      });
      mesh2.material = material2;
      mesh2.userData.registryId = "obj-2";

      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.deselect("obj-1");

      // obj-1 restored, obj-2 still highlighted
      expect(material1.emissive.getHex()).toBe(0xff0000);
      expect(material1.emissiveIntensity).toBe(0.1);
      expect(material2.emissive.getHex()).not.toBe(0x00ff00);

      service.deselect("obj-2");

      // obj-2 restored
      expect(material2.emissive.getHex()).toBe(0x00ff00);
      expect(material2.emissiveIntensity).toBe(0.2);
    });

    it("invalidates cache when material changes", () => {
      const mesh = new THREE.Mesh();
      const material1 = new THREE.MeshLambertMaterial({ emissive: 0xff0000 });
      mesh.material = material1;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");

      // Replace material while selected
      const material2 = new THREE.MeshLambertMaterial({ emissive: 0x00ff00 });
      mesh.material = material2;

      service.deselect("obj-1");

      // Should not restore old material properties
      // New material should be unaffected (or restore to its own original)
      expect(material2.emissive.getHex()).toBe(0x00ff00);
    });

    it("clears cache on disposal", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0xff0000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      service.select("obj-1");
      service.dispose();

      // Should have restored before disposal
      expect(material.emissive.getHex()).toBe(0xff0000);
    });
  });

  describe("Disposal & Cleanup", () => {
    it("deselects all objects on dispose", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      service.select("obj-1");
      service.select("obj-2");

      service.dispose();

      // Can't query after disposal, but materials should be restored
    });

    it("restores all materials on dispose", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({
        emissive: 0x00ff00,
        emissiveIntensity: 0.3,
      });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      const originalEmissive = material.emissive.getHex();
      const originalIntensity = material.emissiveIntensity;

      service.select("obj-1");

      service.dispose();

      expect(material.emissive.getHex()).toBe(originalEmissive);
      expect(material.emissiveIntensity).toBe(originalIntensity);
    });

    it("throws when operating after disposal", () => {
      service.dispose();

      expect(() => {
        service.select("obj-1");
      }).toThrow(/disposed/i);

      expect(() => {
        service.deselect("obj-1");
      }).toThrow(/disposed/i);

      expect(() => {
        service.getSelected();
      }).toThrow(/disposed/i);

      expect(() => {
        service.isSelected("obj-1");
      }).toThrow(/disposed/i);

      expect(() => {
        service.setOptions({});
      }).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid object ID", () => {
      expect(() => {
        service.select("");
      }).toThrow(/id/i);

      expect(() => {
        service.select(null as any);
      }).toThrow(/id/i);
    });

    it("throws on invalid options", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      expect(() => {
        service.select("obj-1", { highlightColor: -1 });
      }).toThrow(/color/i);

      expect(() => {
        service.select("obj-1", { emissiveIntensity: -1 });
      }).toThrow(/intensity/i);

      expect(() => {
        service.select("obj-1", { emissiveIntensity: 2 });
      }).toThrow(/intensity/i);
    });
  });
});
