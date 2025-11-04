import { InstancingService } from "@rendering/InstancingService";
import type { IInstancingService, InstanceBatch } from "@rendering/InstancingServiceTypes";
import { TestGeometries, TestMaterials } from "../fixtures";
import { createTestBatch, expectBatchValid, expectInstanceTransform } from "../helpers/renderers";

describe("InstancingService", () => {
  let service: IInstancingService;

  beforeEach(() => {
    service = new InstancingService();
  });

  afterEach(() => {
    service.dispose();
  });

  describe("Batch Creation", () => {
    it("creates batch with specified capacity", () => {
      const batch = createTestBatch(service, { capacity: 100 });

      expectBatchValid(batch, { capacity: 100 });
    });

    it("assigns unique IDs to batches", () => {
      const batch1 = createTestBatch(service, { capacity: 10 });
      const batch2 = createTestBatch(service, { capacity: 10 });

      expect(batch1.id).not.toBe(batch2.id);
    });

    it("creates batch with custom ID", () => {
      const customId = "my-custom-batch";
      const batch = createTestBatch(service, { id: customId, capacity: 50 });

      expect(batch.id).toBe(customId);
    });

    it("applies shadow options to batch mesh", () => {
      const batch = createTestBatch(service, {
        capacity: 10,
        castShadow: true,
        receiveShadow: true,
      });

      expectBatchValid(batch, { capacity: 10, castShadow: true, receiveShadow: true });
    });

    it("applies frustum culling option", () => {
      const batch = createTestBatch(service, {
        capacity: 10,
        frustumCulled: false,
      });

      expectBatchValid(batch, { capacity: 10, frustumCulled: false });
    });

    it("throws on duplicate batch ID", () => {
      const id = "duplicate-test";
      createTestBatch(service, { id, capacity: 10 });

      expect(() => {
        createTestBatch(service, { id, capacity: 10 });
      }).toThrow(/already exists/i);
    });

    it("throws on zero or negative capacity", () => {
      expect(() => {
        service.createBatch({
          geometry: TestGeometries.box(),
          material: TestMaterials.basic(),
          capacity: 0,
        });
      }).toThrow(/capacity must be positive/i);

      expect(() => {
        service.createBatch({
          geometry: TestGeometries.box(),
          material: TestMaterials.basic(),
          capacity: -10,
        });
      }).toThrow(/capacity must be positive/i);
    });
  });

  describe("Batch Retrieval", () => {
    it("retrieves batch by ID", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      const retrieved = service.getBatch(batch.id);
      expect(retrieved).toBe(batch);
    });

    it("returns undefined for non-existent batch", () => {
      const retrieved = service.getBatch("non-existent");
      expect(retrieved).toBeUndefined();
    });

    it("lists all batch IDs", () => {
      const batch1 = createTestBatch(service, { capacity: 10 });
      const batch2 = createTestBatch(service, { capacity: 10 });

      const ids = service.getBatchIds();
      expect(ids).toHaveLength(2);
      expect(ids).toContain(batch1.id);
      expect(ids).toContain(batch2.id);
    });
  });

  describe("Batch Removal", () => {
    it("removes batch by ID", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      service.removeBatch(batch.id);

      const retrieved = service.getBatch(batch.id);
      expect(retrieved).toBeUndefined();
    });

    it("calls dispose on removed batch", () => {
      const batch = createTestBatch(service, { capacity: 10 });
      const disposeSpy = jest.spyOn(batch.mesh, "dispose");

      service.removeBatch(batch.id);

      expect(disposeSpy).toHaveBeenCalled();
    });

    it("does not throw when removing non-existent batch", () => {
      expect(() => {
        service.removeBatch("non-existent");
      }).not.toThrow();
    });
  });

  describe("Transform Management", () => {
    let batch: InstanceBatch;

    beforeEach(() => {
      batch = createTestBatch(service, { capacity: 100 });
    });

    it("sets instance transform (position, rotation, scale)", () => {
      const position = { x: 1, y: 2, z: 3 };
      const rotation = { x: 0, y: 0, z: 0, w: 1 };
      const scale = { x: 2, y: 2, z: 2 };

      batch.setTransform(0, position, rotation, scale);

      expectInstanceTransform(batch, 0, { position, scale });
    });

    it("defaults scale to (1,1,1) when not provided", () => {
      const position = { x: 0, y: 0, z: 0 };
      const rotation = { x: 0, y: 0, z: 0, w: 1 };

      batch.setTransform(0, position, rotation);

      expectInstanceTransform(batch, 0, { scale: { x: 1, y: 1, z: 1 } });
    });

    it("throws on invalid instance index", () => {
      expect(() => {
        batch.setTransform(-1, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
      }).toThrow(/index out of range/i);

      expect(() => {
        batch.setTransform(100, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
      }).toThrow(/index out of range/i);
    });

    it("commits transform changes to GPU", () => {
      batch.setTransform(0, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 });

      // Spy on instanceMatrix.needsUpdate
      const needsUpdateSpy = jest.spyOn(batch.mesh.instanceMatrix, "needsUpdate", "set");

      batch.commit();

      expect(needsUpdateSpy).toHaveBeenCalledWith(true);
    });
  });

  describe("Visibility Management", () => {
    let batch: InstanceBatch;

    beforeEach(() => {
      batch = createTestBatch(service, { capacity: 100 });
    });

    it("hides instance by setting scale to zero", () => {
      // Set initial transform
      batch.setTransform(5, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 2, y: 2, z: 2 });
      batch.commit();

      // Hide instance
      batch.setVisibility(5, false);
      batch.commit();

      expectInstanceTransform(batch, 5, {
        scale: { x: 0, y: 0, z: 0 },
      });
    });

    it("shows instance by restoring original scale", () => {
      // Set initial transform
      batch.setTransform(5, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 2, y: 3, z: 4 });
      batch.commit();

      // Hide then show
      batch.setVisibility(5, false);
      batch.setVisibility(5, true);
      batch.commit();

      expectInstanceTransform(batch, 5, {
        scale: { x: 2, y: 3, z: 4 },
      });
    });

    it("throws on invalid instance index for visibility", () => {
      expect(() => {
        batch.setVisibility(-1, false);
      }).toThrow(/index out of range/i);

      expect(() => {
        batch.setVisibility(100, false);
      }).toThrow(/index out of range/i);
    });
  });

  describe("Color Management", () => {
    let batch: InstanceBatch;

    beforeEach(() => {
      batch = createTestBatch(service, { capacity: 100 });
    });

    it("sets instance color", () => {
      const color = { r: 1, g: 0, b: 0 };

      batch.setColor(5, color);
      batch.commit();

      // InstancedMesh should have instanceColor attribute
      expect(batch.mesh.instanceColor).toBeDefined();

      const colorAttr = batch.mesh.instanceColor;
      if (colorAttr) {
        const r = colorAttr.getX(5);
        const g = colorAttr.getY(5);
        const b = colorAttr.getZ(5);

        expect(r).toBeCloseTo(color.r);
        expect(g).toBeCloseTo(color.g);
        expect(b).toBeCloseTo(color.b);
      }
    });

    it("commits color changes to GPU", () => {
      batch.setColor(0, { r: 1, g: 0, b: 0 });

      // Spy on instanceColor.needsUpdate
      const needsUpdateSpy = jest.spyOn(batch.mesh.instanceColor!, "needsUpdate", "set");

      batch.commit();

      expect(needsUpdateSpy).toHaveBeenCalledWith(true);
    });

    it("throws on invalid instance index for color", () => {
      expect(() => {
        batch.setColor(-1, { r: 1, g: 0, b: 0 });
      }).toThrow(/index out of range/i);

      expect(() => {
        batch.setColor(100, { r: 1, g: 0, b: 0 });
      }).toThrow(/index out of range/i);
    });
  });

  describe("Batch Expansion", () => {
    let batch: InstanceBatch;

    beforeEach(() => {
      batch = createTestBatch(service, {
        capacity: 10,
      });
    });

    it("expands batch capacity", () => {
      expectBatchValid(batch, { capacity: 10 });

      batch.expand(20);

      expectBatchValid(batch, { capacity: 20 });
    });

    it("preserves existing instance data on expansion", () => {
      // Set some transforms
      batch.setTransform(0, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0, w: 1 });
      batch.setTransform(5, { x: 4, y: 5, z: 6 }, { x: 0, y: 0, z: 0, w: 1 });
      batch.commit();

      // Expand
      batch.expand(20);

      // Verify preserved data
      expectInstanceTransform(batch, 0, { position: { x: 1, y: 2, z: 3 } });
      expectInstanceTransform(batch, 5, { position: { x: 4, y: 5, z: 6 } });
    });

    it("throws when expanding to smaller capacity", () => {
      expect(() => {
        batch.expand(5);
      }).toThrow(/new capacity must be greater/i);
    });

    it("throws when expanding to same capacity", () => {
      expect(() => {
        batch.expand(10);
      }).toThrow(/new capacity must be greater/i);
    });
  });

  describe("Batch Statistics", () => {
    it("tracks total instance count", () => {
      createTestBatch(service, { capacity: 100 });
      createTestBatch(service, { capacity: 200 });

      const stats = service.getStats();
      expect(stats.totalInstances).toBe(300);
    });

    it("tracks batch count", () => {
      createTestBatch(service, { capacity: 100 });
      createTestBatch(service, { capacity: 200 });

      const stats = service.getStats();
      expect(stats.batchCount).toBe(2);
    });

    it("updates stats after batch removal", () => {
      const batch1 = createTestBatch(service, { capacity: 100 });
      createTestBatch(service, { capacity: 200 });

      service.removeBatch(batch1.id);

      const stats = service.getStats();
      expect(stats.batchCount).toBe(1);
      expect(stats.totalInstances).toBe(200);
    });
  });

  describe("Disposal & Cleanup", () => {
    it("disposes all batches on service disposal", () => {
      const batch1 = createTestBatch(service, { capacity: 10 });
      const batch2 = createTestBatch(service, { capacity: 10 });

      const disposeSpy1 = jest.spyOn(batch1.mesh, "dispose");
      const disposeSpy2 = jest.spyOn(batch2.mesh, "dispose");

      service.dispose();

      expect(disposeSpy1).toHaveBeenCalled();
      expect(disposeSpy2).toHaveBeenCalled();
      // Service is disposed, can't query batch IDs anymore
      expect(() => service.getBatchIds()).toThrow(/disposed/i);
    });

    it("throws when creating batch after disposal", () => {
      service.dispose();

      expect(() => {
        createTestBatch(service, { capacity: 10 });
      }).toThrow(/disposed/i);
    });

    it("throws when accessing batch after disposal", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      service.dispose();

      expect(() => {
        service.getBatch(batch.id);
      }).toThrow(/disposed/i);
    });

    it("throws when removing batch after disposal", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      service.dispose();

      expect(() => {
        service.removeBatch(batch.id);
      }).toThrow(/disposed/i);
    });

    it("disposes batch on batch.dispose()", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      const disposeSpy = jest.spyOn(batch.mesh, "dispose");

      batch.dispose();

      expect(disposeSpy).toHaveBeenCalled();
    });
  });

  describe("Error Handling", () => {
    it("throws on null geometry", () => {
      expect(() => {
        service.createBatch({
          geometry: null as any,
          material: TestMaterials.basic(),
          capacity: 10,
        });
      }).toThrow(/geometry is required/i);
    });

    it("throws on null material", () => {
      expect(() => {
        service.createBatch({
          geometry: TestGeometries.box(),
          material: null as any,
          capacity: 10,
        });
      }).toThrow(/material is required/i);
    });

    it("throws on null transform parameters", () => {
      const batch = createTestBatch(service, { capacity: 10 });

      expect(() => {
        batch.setTransform(0, null as any, { x: 0, y: 0, z: 0, w: 1 });
      }).toThrow(/position is required/i);

      expect(() => {
        batch.setTransform(0, { x: 0, y: 0, z: 0 }, null as any);
      }).toThrow(/rotation is required/i);
    });
  });

  describe("Performance - Large Batch", () => {
    it("handles 1000+ instances efficiently", () => {
      const batch = createTestBatch(service, { capacity: 1000 });

      const startTime = performance.now();

      // Set 1000 transforms
      for (let i = 0; i < 1000; i++) {
        batch.setTransform(i, { x: i, y: i, z: i }, { x: 0, y: 0, z: 0, w: 1 });
      }
      batch.commit();

      const endTime = performance.now();
      const duration = endTime - startTime;

      // Should complete in under 100ms
      expect(duration).toBeLessThan(100);
    });

    it("single draw call for 1000 instances", () => {
      const batch = createTestBatch(service, { capacity: 1000 });

      expectBatchValid(batch, { capacity: 1000 });
    });
  });
});
