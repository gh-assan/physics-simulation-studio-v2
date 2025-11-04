import type { ILogger } from "@interfaces/ILogger";
import { VisualEffectsBus } from "@rendering/VisualEffectsBus";
import type { EffectPayload, IVisualEffectsBus } from "@rendering/VisualEffectsBusTypes";
import {
  createFailingHandler,
  createMockHandler,
  createTestMesh,
  createTestMeshes,
  createTrackingHandler,
  expectEmissive,
  expectEmissiveNonZero,
  expectHandlerCalled,
  expectHandlerCalledWith,
  expectHandlerNotCalled,
} from "@test/helpers/renderers/visualEffectsHelpers";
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
      const unsubscribe = bus.register("test-event", createMockHandler());
      expect(typeof unsubscribe).toBe("function");
    });

    it("allows multiple handlers for same event", () => {
      const handler1 = createMockHandler();
      const handler2 = createMockHandler();

      bus.register("test-event", handler1);
      bus.register("test-event", handler2);

      bus.emit("test-event", { data: "test" });

      expectHandlerCalledWith(handler1, { data: "test" });
      expectHandlerCalledWith(handler2, { data: "test" });
    });

    it("returns unsubscribe function", () => {
      const handler = createMockHandler();
      const unsubscribe = bus.register("test-event", handler);

      unsubscribe();

      bus.emit("test-event", { data: "test" });
      expectHandlerNotCalled(handler);
    });

    it("handles unsubscribing one of multiple handlers", () => {
      const handler1 = createMockHandler();
      const handler2 = createMockHandler();

      const unsub1 = bus.register("test-event", handler1);
      bus.register("test-event", handler2);

      unsub1();

      bus.emit("test-event", { data: "test" });

      expectHandlerNotCalled(handler1);
      expectHandlerCalledWith(handler2, { data: "test" });
    });

    it("is idempotent when unsubscribing twice", () => {
      const handler = createMockHandler();
      const unsubscribe = bus.register("test-event", handler);

      unsubscribe();
      unsubscribe();

      bus.emit("test-event", { data: "test" });
      expectHandlerNotCalled(handler);
    });
  });

  describe("Event Emission", () => {
    it("emits event to registered handlers", () => {
      const handler = createMockHandler();
      bus.register("test-event", handler);

      const payload: EffectPayload = { value: 42, message: "hello" };
      bus.emit("test-event", payload);

      expectHandlerCalled(handler);
      expectHandlerCalledWith(handler, payload);
    });

    it("does not emit to unregistered event types", () => {
      const handler = createMockHandler();
      bus.register("event-a", handler);

      bus.emit("event-b", { data: "test" });

      expectHandlerNotCalled(handler);
    });

    it("handles emission with no registered handlers", () => {
      expect(() => bus.emit("unregistered-event", { data: "test" })).not.toThrow();
    });

    it("emits to multiple handlers in registration order", () => {
      const callOrder: number[] = [];
      const handler1 = createTrackingHandler(callOrder, 1);
      const handler2 = createTrackingHandler(callOrder, 2);
      const handler3 = createTrackingHandler(callOrder, 3);

      bus.register("test-event", handler1);
      bus.register("test-event", handler2);
      bus.register("test-event", handler3);

      bus.emit("test-event", {});

      expect(callOrder).toEqual([1, 2, 3]);
    });

    it("isolates handler errors", () => {
      const goodHandler = createMockHandler();
      const badHandler = createFailingHandler();
      const anotherGoodHandler = createMockHandler();

      bus.register("test-event", goodHandler);
      bus.register("test-event", badHandler);
      bus.register("test-event", anotherGoodHandler);

      expect(() => bus.emit("test-event", {})).not.toThrow();

      expectHandlerCalled(goodHandler);
      expectHandlerCalled(badHandler);
      expectHandlerCalled(anotherGoodHandler);
    });
  });

  describe("Collision Flash", () => {
    it("flashes collision for single object", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      expectEmissive(mesh, 0xff0000);
    });

    it("flashes collision for multiple objects", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      bus.flashCollision(["obj-1", "obj-2"], 100);

      expectEmissive(mesh1, 0xff0000);
      expectEmissive(mesh2, 0xff0000);
    });

    it("uses default duration if not specified", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"]);

      expectEmissive(mesh, 0xff0000);
    });

    it("restores original emissive after duration", () => {
      jest.useFakeTimers();

      const mesh = createTestMesh("obj-1", 0x00ff00);
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      expectEmissive(mesh, 0xff0000);

      bus.update(0.05);
      jest.advanceTimersByTime(50);
      bus.update(0.05);

      expectEmissive(mesh, 0x00ff00);

      jest.useRealTimers();
    });

    it("handles non-existent object IDs gracefully", () => {
      expect(() => bus.flashCollision(["non-existent"], 100)).not.toThrow();
    });

    it("only flashes mesh objects", () => {
      const light = new THREE.DirectionalLight();
      light.userData.registryId = "light-1";
      mockScene.add(light);

      expect(() => bus.flashCollision(["light-1"], 100)).not.toThrow();
    });
  });

  describe("Highlight Objects", () => {
    it("highlights object with default color", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"]);

      expectEmissiveNonZero(mesh);
    });

    it("highlights object with custom color", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"], 0x00ffff);

      expectEmissive(mesh, 0x00ffff);
    });

    it("highlights multiple objects", () => {
      const [mesh1, mesh2] = createTestMeshes(["obj-1", "obj-2"]);
      mockScene.add(mesh1, mesh2);

      bus.highlightObjects(["obj-1", "obj-2"], 0xffff00);

      expectEmissive(mesh1, 0xffff00);
      expectEmissive(mesh2, 0xffff00);
    });

    it("is persistent (does not auto-restore)", () => {
      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.highlightObjects(["obj-1"], 0xffff00);

      expectEmissive(mesh, 0xffff00);

      bus.update(0.016);
      bus.update(0.016);
      bus.update(0.016);

      expectEmissive(mesh, 0xffff00);
    });
  });

  describe("Update Loop", () => {
    it("processes active effects", () => {
      jest.useFakeTimers();

      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      expectEmissive(mesh, 0xff0000);

      bus.update(0.016);
      jest.advanceTimersByTime(16);

      bus.update(0.016);
      jest.advanceTimersByTime(16);

      bus.update(0.068);
      jest.advanceTimersByTime(68);

      expectEmissive(mesh, 0x000000);

      jest.useRealTimers();
    });

    it("handles multiple concurrent effects", () => {
      jest.useFakeTimers();

      const mesh1 = createTestMesh("obj-1");
      const mesh2 = createTestMesh("obj-2");
      mockScene.add(mesh1, mesh2);

      bus.flashCollision(["obj-1"], 50);
      bus.flashCollision(["obj-2"], 100);

      bus.update(0.05);
      jest.advanceTimersByTime(50);

      expectEmissive(mesh1, 0x000000);
      expectEmissive(mesh2, 0xff0000);

      bus.update(0.05);
      jest.advanceTimersByTime(50);

      expectEmissive(mesh1, 0x000000);
      expectEmissive(mesh2, 0x000000);

      jest.useRealTimers();
    });

    it("cleans up expired effects", () => {
      jest.useFakeTimers();

      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 100);

      bus.update(0.1);
      jest.advanceTimersByTime(100);

      bus.update(0.016);

      expectEmissive(mesh, 0x000000);

      jest.useRealTimers();
    });
  });

  describe("Disposal & Cleanup", () => {
    it("clears all event handlers on dispose", () => {
      const handler = createMockHandler();
      bus.register("test-event", handler);

      bus.dispose();

      expect(() => bus.emit("test-event", { data: "test" })).toThrow(/disposed/i);
    });

    it("clears active effects on dispose", () => {
      jest.useFakeTimers();

      const mesh = createTestMesh("obj-1");
      mockScene.add(mesh);

      bus.flashCollision(["obj-1"], 1000);

      bus.dispose();

      expectEmissive(mesh, 0x000000);

      jest.useRealTimers();
    });

    it("throws when operating after disposal", () => {
      bus.dispose();

      expect(() => bus.register("test-event", createMockHandler())).toThrow(/disposed/i);
      expect(() => bus.emit("test-event", {})).toThrow(/disposed/i);
      expect(() => bus.flashCollision(["obj-1"])).toThrow(/disposed/i);
      expect(() => bus.highlightObjects(["obj-1"])).toThrow(/disposed/i);
      expect(() => bus.update(0.016)).toThrow(/disposed/i);
    });
  });

  describe("Error Handling", () => {
    it("throws on invalid event type", () => {
      expect(() => bus.register("", createMockHandler())).toThrow(/event type/i);
      expect(() => bus.emit("", {})).toThrow(/event type/i);
    });

    it("throws on invalid handler", () => {
      expect(() => bus.register("test-event", null as any)).toThrow(/handler/i);
      expect(() => bus.register("test-event", undefined as any)).toThrow(/handler/i);
    });

    it("throws on invalid IDs for flashCollision", () => {
      expect(() => bus.flashCollision(null as any)).toThrow(/ids/i);
      expect(() => bus.flashCollision([] as any)).toThrow(/ids/i);
    });

    it("throws on invalid IDs for highlightObjects", () => {
      expect(() => bus.highlightObjects(null as any)).toThrow(/ids/i);
      expect(() => bus.highlightObjects([])).toThrow(/ids/i);
    });
  });
});
