import { type PositionLike, type RotationLike, syncMeshToPosition, syncMeshToRotation, syncMeshToScale, syncMeshToScaleVector, syncMeshToTransform } from "@core/plugin-helpers/renderers/transforms";
import { BoxGeometry, Mesh, MeshBasicMaterial } from "@rendering/three";

describe("Transform Sync Utilities", () => {
  let mesh: Mesh;

  beforeEach(() => {
    mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    // Ensure scale is initialized (mock may not include it)
    if (!mesh.scale) {
      (mesh as any).scale = {
        x: 1,
        y: 1,
        z: 1,
        set: function (x: number, y: number, z: number) {
          this.x = x;
          this.y = y;
          this.z = z;
        },
      };
    }
  });

  describe("syncMeshToPosition", () => {
    it("should update mesh position from component", () => {
      const position: PositionLike = { x: 1, y: 2, z: 3 };

      syncMeshToPosition(mesh, position);

      expect(mesh.position.x).toBe(1);
      expect(mesh.position.y).toBe(2);
      expect(mesh.position.z).toBe(3);
    });

    it("should handle negative coordinates", () => {
      const position: PositionLike = { x: -5, y: -10, z: -15 };

      syncMeshToPosition(mesh, position);

      expect(mesh.position.x).toBe(-5);
      expect(mesh.position.y).toBe(-10);
      expect(mesh.position.z).toBe(-15);
    });

    it("should handle zero values", () => {
      // Set to non-zero first
      mesh.position.set(10, 20, 30);

      const position: PositionLike = { x: 0, y: 0, z: 0 };
      syncMeshToPosition(mesh, position);

      expect(mesh.position.x).toBe(0);
      expect(mesh.position.y).toBe(0);
      expect(mesh.position.z).toBe(0);
    });

    it("should work with duck-typed objects", () => {
      // Any object with x, y, z properties works
      const position = { x: 1, y: 2, z: 3, extra: "ignored" };

      syncMeshToPosition(mesh, position);

      expect(mesh.position.x).toBe(1);
      expect(mesh.position.y).toBe(2);
      expect(mesh.position.z).toBe(3);
    });
  });

  describe("syncMeshToRotation", () => {
    it("should update mesh quaternion from component", () => {
      const rotation: RotationLike = { x: 0, y: 0, z: 0, w: 1 };

      syncMeshToRotation(mesh, rotation);

      expect(mesh.quaternion.x).toBe(0);
      expect(mesh.quaternion.y).toBe(0);
      expect(mesh.quaternion.z).toBe(0);
      expect(mesh.quaternion.w).toBe(1);
    });

    it("should handle non-identity quaternions", () => {
      // 90-degree rotation around Y axis (approximately)
      const rotation: RotationLike = { x: 0, y: 0.707, z: 0, w: 0.707 };

      syncMeshToRotation(mesh, rotation);

      expect(mesh.quaternion.x).toBeCloseTo(0, 5);
      expect(mesh.quaternion.y).toBeCloseTo(0.707, 5);
      expect(mesh.quaternion.z).toBeCloseTo(0, 5);
      expect(mesh.quaternion.w).toBeCloseTo(0.707, 5);
    });

    it("should work with duck-typed objects", () => {
      const rotation = { x: 0, y: 0, z: 0, w: 1, extra: "ignored" };

      syncMeshToRotation(mesh, rotation);

      expect(mesh.quaternion.w).toBe(1);
    });
  });

  describe("syncMeshToTransform", () => {
    it("should update both position and rotation", () => {
      const position: PositionLike = { x: 5, y: 10, z: 15 };
      const rotation: RotationLike = { x: 0, y: 0.707, z: 0, w: 0.707 };

      syncMeshToTransform(mesh, position, rotation);

      // Check position
      expect(mesh.position.x).toBe(5);
      expect(mesh.position.y).toBe(10);
      expect(mesh.position.z).toBe(15);

      // Check rotation
      expect(mesh.quaternion.x).toBeCloseTo(0, 5);
      expect(mesh.quaternion.y).toBeCloseTo(0.707, 5);
      expect(mesh.quaternion.z).toBeCloseTo(0, 5);
      expect(mesh.quaternion.w).toBeCloseTo(0.707, 5);
    });

    it("should be equivalent to calling both sync functions", () => {
      const mesh1 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
      const mesh2 = new Mesh(new BoxGeometry(), new MeshBasicMaterial());

      const position: PositionLike = { x: 1, y: 2, z: 3 };
      const rotation: RotationLike = { x: 0.1, y: 0.2, z: 0.3, w: 0.9 };

      // Method 1: Combined
      syncMeshToTransform(mesh1, position, rotation);

      // Method 2: Separate calls
      syncMeshToPosition(mesh2, position);
      syncMeshToRotation(mesh2, rotation);

      // Results should be identical
      expect(mesh1.position.x).toBe(mesh2.position.x);
      expect(mesh1.position.y).toBe(mesh2.position.y);
      expect(mesh1.position.z).toBe(mesh2.position.z);
      expect(mesh1.quaternion.x).toBe(mesh2.quaternion.x);
      expect(mesh1.quaternion.y).toBe(mesh2.quaternion.y);
      expect(mesh1.quaternion.z).toBe(mesh2.quaternion.z);
      expect(mesh1.quaternion.w).toBe(mesh2.quaternion.w);
    });
  });

  describe("syncMeshToScale", () => {
    it("should set uniform scale", () => {
      syncMeshToScale(mesh, 2.0);

      expect(mesh.scale.x).toBe(2.0);
      expect(mesh.scale.y).toBe(2.0);
      expect(mesh.scale.z).toBe(2.0);
    });

    it("should handle scale less than 1", () => {
      syncMeshToScale(mesh, 0.5);

      expect(mesh.scale.x).toBe(0.5);
      expect(mesh.scale.y).toBe(0.5);
      expect(mesh.scale.z).toBe(0.5);
    });

    it("should handle scale of 0", () => {
      syncMeshToScale(mesh, 0);

      expect(mesh.scale.x).toBe(0);
      expect(mesh.scale.y).toBe(0);
      expect(mesh.scale.z).toBe(0);
    });

    it("should reset previous scale values", () => {
      mesh.scale.set(5, 6, 7);

      syncMeshToScale(mesh, 1.0);

      expect(mesh.scale.x).toBe(1.0);
      expect(mesh.scale.y).toBe(1.0);
      expect(mesh.scale.z).toBe(1.0);
    });
  });

  describe("syncMeshToScaleVector", () => {
    it("should set non-uniform scale", () => {
      const scale: PositionLike = { x: 1, y: 2, z: 3 };

      syncMeshToScaleVector(mesh, scale);

      expect(mesh.scale.x).toBe(1);
      expect(mesh.scale.y).toBe(2);
      expect(mesh.scale.z).toBe(3);
    });

    it("should handle different scale values", () => {
      const scale: PositionLike = { x: 0.5, y: 1.5, z: 2.5 };

      syncMeshToScaleVector(mesh, scale);

      expect(mesh.scale.x).toBe(0.5);
      expect(mesh.scale.y).toBe(1.5);
      expect(mesh.scale.z).toBe(2.5);
    });

    it("should work with duck-typed objects", () => {
      const scale = { x: 1, y: 2, z: 3, extra: "ignored" };

      syncMeshToScaleVector(mesh, scale);

      expect(mesh.scale.x).toBe(1);
      expect(mesh.scale.y).toBe(2);
      expect(mesh.scale.z).toBe(3);
    });
  });

  describe("Pure Functions", () => {
    it("should not modify input position object", () => {
      const position: PositionLike = { x: 1, y: 2, z: 3 };
      const originalX = position.x;
      const originalY = position.y;
      const originalZ = position.z;

      syncMeshToPosition(mesh, position);

      expect(position.x).toBe(originalX);
      expect(position.y).toBe(originalY);
      expect(position.z).toBe(originalZ);
    });

    it("should not modify input rotation object", () => {
      const rotation: RotationLike = { x: 0, y: 0, z: 0, w: 1 };
      const originalW = rotation.w;

      syncMeshToRotation(mesh, rotation);

      expect(rotation.w).toBe(originalW);
    });

    it("should not modify input scale object", () => {
      const scale: PositionLike = { x: 1, y: 2, z: 3 };
      const originalX = scale.x;

      syncMeshToScaleVector(mesh, scale);

      expect(scale.x).toBe(originalX);
    });
  });

  describe("Type Safety", () => {
    it("PositionLike should accept any object with x, y, z", () => {
      class CustomPosition {
        constructor(
          public x: number,
          public y: number,
          public z: number
        ) {}
      }

      const pos = new CustomPosition(1, 2, 3);
      syncMeshToPosition(mesh, pos);

      expect(mesh.position.x).toBe(1);
    });

    it("RotationLike should accept any object with x, y, z, w", () => {
      class CustomRotation {
        constructor(
          public x: number,
          public y: number,
          public z: number,
          public w: number
        ) {}
      }

      const rot = new CustomRotation(0, 0, 0, 1);
      syncMeshToRotation(mesh, rot);

      expect(mesh.quaternion.w).toBe(1);
    });
  });
});
