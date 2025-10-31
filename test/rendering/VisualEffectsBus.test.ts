import type { ILogger } from "@interfaces/ILogger";
import { VisualEffectsBus } from "@rendering/VisualEffectsBus";
import type { EffectHandler, EffectPayload, IVisualEffectsBus } from "@rendering/VisualEffectsBusTypes";
import * as THREE from "three";

describe("VisualEffectsBus", () => {
  let bus: IVisualEffectsBus;
  let mockScene: THREE.Scene;
  let mockLogger: ILogger;

  beforeEach(() => {
    mockScene = new THREE.Scene();
    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
      setLevel: jest.fn(),
      getLevel: jest.fn(),
    };
    bus = new VisualEffectsBus(mockScene, mockLogger);
  });

  afterEach(() => {
    bus.dispose();
  });

  describe("Event Registration", () => {
    it("registers event handler", () => {
      const handler = jest.fn();
      const unsubscribe = bus.register("test-event", handler);

      expect(typeof unsubscribe).toBe("function");
    });

    it("allows multiple handlers for same event", () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();

      bus.register("test-event", handler1);
      bus.register("test-event", handler2);

      bus.emit("test-event", { data: "test" });

      expect(handler1).toHaveBeenCalledWith({ data: "test" });
      expect(handler2).toHaveBeenCalledWith({ data: "test" });
    });

    it("returns unsubscribe function", () => {
      const handler = jest.fn();
      const unsubscribe = bus.register("test-event", handler);

      unsubscribe();

      bus.emit("test-event", { data: "test" });
      expect(handler).not.toHaveBeenCalled();
    });

    it("handles unsubscribing one of multiple handlers", () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();

      const unsub1 = bus.register("test-event", handler1);
      bus.register("test-event", handler2);

      unsub1();

      bus.emit("test-event", { data: "test" });

      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalledWith({ data: "test" });
    });

    it("is idempotent when unsubscribing twice", () => {
      const handler = jest.fn();
      const unsubscribe = bus.register("test-event", handler);

      unsubscribe();
      unsubscribe();

      bus.emit("test-event", { data: "test" });
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe("Event Emission", () => {
    it("emits event to registered handlers", () => {
      const handler = jest.fn();
      bus.register("test-event", handler);

      const payload: EffectPayload = { value: 42, message: "hello" };
      bus.emit("test-event", payload);

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(payload);
    });

    it("does not emit to unregistered event types", () => {
      const handler = jest.fn();
      bus.register("event-a", handler);

      bus.emit("event-b", { data: "test" });

      expect(handler).not.toHaveBeenCalled();
    });

    it("handles emission with no registered handlers", () => {
      expect(() => {
        bus.emit("unregistered-event", { data: "test" });
      }).not.toThrow();
    });

    it("emits to multiple handlers in registration order", () => {
      const callOrder: number[] = [];
      const handler1 = jest.fn(() => callOrder.push(1));
      const handler2 = jest.fn(() => callOrder.push(2));
      const handler3 = jest.fn(() => callOrder.push(3));

      bus.register("test-event", handler1);
      bus.register("test-event", handler2);
      bus.register("test-event", handler3);

      bus.emit("test-event", {});

      expect(callOrder).toEqual([1, 2, 3]);
    });

    it("isolates handler errors", () => {
      const goodHandler = jest.fn();
      const badHandler = jest.fn(() => {
        throw new Error("Handler error");
      });
      const anotherGoodHandler = jest.fn();

      bus.register("test-event", goodHandler);
      bus.register("test-event", badHandler);
      bus.register("test-event", anotherGoodHandler);

      expect(() => {
        bus.emit("test-event", {});
      }).not.toThrow();

      expect(goodHandler).toHaveBeenCalled();
      expect(badHandler).toHaveBeenCalled();
      expect(anotherGoodHandler).toHaveBeenCalled();
    });
  });

  describe("Collision Flash", () => {
    it("flashes collision for single object", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      // Verify emissive was set (visual effect applied)
      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.emissive.getHex()).toBe(0xff0000);
    });

    it("flashes collision for multiple objects", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      bus.flashCollision(["obj-1", "obj-2"], 100);

      const material1 = mesh1.material as THREE.MeshLambertMaterial;
      const material2 = mesh2.material as THREE.MeshLambertMaterial;

      expect(material1.emissive.getHex()).toBe(0xff0000);
      expect(material2.emissive.getHex()).toBe(0xff0000);
    });

    it("uses default duration if not specified", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"]);

      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.emissive.getHex()).toBe(0xff0000);
    });

    it("restores original emissive after duration", () => {
      jest.useFakeTimers();

      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x00ff00 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      expect(material.emissive.getHex()).toBe(0xff0000);

      bus.update(0.05); // 50ms
      jest.advanceTimersByTime(50);
      bus.update(0.05); // 100ms total

      expect(material.emissive.getHex()).toBe(0x00ff00);

      jest.useRealTimers();
    });

    it("handles non-existent object IDs gracefully", () => {
      expect(() => {
        bus.flashCollision(["non-existent"], 100);
      }).not.toThrow();
    });

    it("only flashes mesh objects", () => {
      const light = new THREE.DirectionalLight();
      light.userData.registryId = "light-1";
      mockScene.add(light);

      expect(() => {
        bus.flashCollision(["light-1"], 100);
      }).not.toThrow();
    });
  });

  describe("Highlight Objects", () => {
    it("highlights object with default color", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"]);

      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.emissive.getHex()).toBeGreaterThan(0);
    });

    it("highlights object with custom color", () => {
      const mesh = new THREE.Mesh();
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"], 0x00ffff);

      const material = mesh.material as THREE.MeshLambertMaterial;
      expect(material.emissive.getHex()).toBe(0x00ffff);
    });

    it("highlights multiple objects", () => {
      const mesh1 = new THREE.Mesh();
      mesh1.userData.registryId = "obj-1";
      const mesh2 = new THREE.Mesh();
      mesh2.userData.registryId = "obj-2";
      mockScene.add(mesh1, mesh2);

      bus.highlightObjects(["obj-1", "obj-2"], 0xffff00);

      const material1 = mesh1.material as THREE.MeshLambertMaterial;
      const material2 = mesh2.material as THREE.MeshLambertMaterial;

      expect(material1.emissive.getHex()).toBe(0xffff00);
      expect(material2.emissive.getHex()).toBe(0xffff00);
    });

    it("is persistent (does not auto-restore)", () => {
      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"], 0xffff00);

      expect(material.emissive.getHex()).toBe(0xffff00);

      // Update multiple frames
      bus.update(0.016);
      bus.update(0.016);
      bus.update(0.016);

      // Should still be highlighted
      expect(material.emissive.getHex()).toBe(0xffff00);
    });
  });

  describe("Update Loop", () => {
    it("processes active effects", () => {
      jest.useFakeTimers();

      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      expect(material.emissive.getHex()).toBe(0xff0000);

      // Simulate frame updates
      bus.update(0.016); // 16ms
      jest.advanceTimersByTime(16);

      bus.update(0.016); // 32ms
      jest.advanceTimersByTime(16);

      bus.update(0.068); // 100ms total
      jest.advanceTimersByTime(68);

      // Should be restored
      expect(material.emissive.getHex()).toBe(0x000000);

      jest.useRealTimers();
    });

    it("handles multiple concurrent effects", () => {
      jest.useFakeTimers();

      const mesh1 = new THREE.Mesh();
      const material1 = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh1.material = material1;
      mesh1.userData.registryId = "obj-1";

      const mesh2 = new THREE.Mesh();
      const material2 = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh2.material = material2;
      mesh2.userData.registryId = "obj-2";

      mockScene.add(mesh1, mesh2);

      bus.flashCollision(["obj-1"], 50);
      bus.flashCollision(["obj-2"], 100);

      bus.update(0.05);
      jest.advanceTimersByTime(50);

      // obj-1 should be restored, obj-2 still flashing
      expect(material1.emissive.getHex()).toBe(0x000000);
      expect(material2.emissive.getHex()).toBe(0xff0000);

      bus.update(0.05);
      jest.advanceTimersByTime(50);

      // Both restored
      expect(material1.emissive.getHex()).toBe(0x000000);
      expect(material2.emissive.getHex()).toBe(0x000000);

      jest.useRealTimers();
    });

    it("cleans up expired effects", () => {
      jest.useFakeTimers();

      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      bus.update(0.1);
      jest.advanceTimersByTime(100);

      // Effect should be cleaned up
      bus.update(0.016);

      // No errors, effect properly removed
      expect(material.emissive.getHex()).toBe(0x000000);

      jest.useRealTimers();
    });
  });

  describe("Disposal & Cleanup", () => {
    it("clears all event handlers on dispose", () => {
      const handler = jest.fn();
      bus.register("test-event", handler);

      bus.dispose();

      // After disposal, handlers should be cleared
      // emit() is a no-op, doesn't throw
      expect(() => {
        bus.emit("test-event", { data: "test" });
      }).toThrow(/disposed/i);
    });

    it("clears active effects on dispose", () => {
      jest.useFakeTimers();

      const mesh = new THREE.Mesh();
      const material = new THREE.MeshLambertMaterial({ emissive: 0x000000 });
      mesh.material = material;
      mesh.userData.registryId = "obj-1";
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 1000);

      bus.dispose();

      // Effect should be cleared immediately
      expect(material.emissive.getHex()).toBe(0x000000);

      jest.useRealTimers();
    });

    it("throws when operating after disposal", () => {
      bus.dispose();

      expect(() => {
        bus.register("test-event", jest.fn());
      }).toThrow(/disposed/i);

      expect(() => {
        bus.emit("test-event", {});
      }).toThrow(/disposed/i);

      expect(() => {
        bus.flashCollision(["obj-1"]);
      }).toThrow(/disposed/i);

      expect(() => {
        bus.highlightObjects(["obj-1"]);
      }).toThrow(/disposed/i);

      expect(() => {
        bus.update(0.016);
      }).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid event type", () => {
      expect(() => {
        bus.register("", jest.fn());
      }).toThrow(/event type/i);

      expect(() => {
        bus.emit("", {});
      }).toThrow(/event type/i);
    });

    it("throws on invalid handler", () => {
      expect(() => {
        bus.register("test-event", null as any);
      }).toThrow(/handler/i);

      expect(() => {
        bus.register("test-event", undefined as any);
      }).toThrow(/handler/i);
    });

    it("throws on invalid IDs for flashCollision", () => {
      expect(() => {
        bus.flashCollision(null as any);
      }).toThrow(/ids/i);

      expect(() => {
        bus.flashCollision([] as any);
      }).toThrow(/ids/i);
    });

    it("throws on invalid IDs for highlightObjects", () => {
      expect(() => {
        bus.highlightObjects(null as any);
      }).toThrow(/ids/i);

      expect(() => {
        bus.highlightObjects([]);
      }).toThrow(/ids/i);
    });
  });
});
