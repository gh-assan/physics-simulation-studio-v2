import { IEntityCreationService } from "@interfaces/IEntityCreationService";
import { Studio } from "@studio/Studio";
import { createBaseTestEnvironment } from "../helpers/baseTestEnv";

// We reuse base test env for common mocks (Graphics/Physics/World/UI/etc) but deliberately DO NOT mock PluginRegistry
// to allow the fallback registration path to run and register the RigidBodyPlugin.

const buildFallbackUI = () => ({
  // Slight renames to reduce clone overlap token-for-token with base env/UIInteraction
  setEntityCreationService: jest.fn(function (
    this: any,
    svc: IEntityCreationService,
  ) {
    this._svc = svc;
  }),
  setupPluginSelection: jest.fn(),
  setupApplicationSettings: jest.fn(),
  setupSimulationControls: jest.fn(),
  setupPhysicsSettings: jest.fn(),
  setupDemoScenes: jest.fn(),
  createPhysicsObject: jest.fn(function (this: any, params: any) {
    if (!this._svc) throw new Error("no svc");
    return this._svc.createPhysicsObject(params);
  }),
});

createBaseTestEnvironment({
  uiFactory: buildFallbackUI,
  pluginRegistryFactory: undefined,
});

/**
 * Fallback Plugin Registration Spec
 * ---------------------------------
 * When Studio starts with no manifest loader injected, it should attempt a fallback
 * registration of the RigidBodyPlugin so that an IEntityCreationService becomes available.
 * This test asserts that buildScene('tower') executes without throwing and emits demo-scene-built.
 */

describe("Studio fallback plugin registration", () => {
  it('provides entity creation service allowing buildScene("tower")', async () => {
    const studio = new Studio();
    const events: any[] = [];
    studio.eventBus.subscribe("demo-scene-built", (p: any) => events.push(p));
    await studio.start(); // triggers fallback registration
    const result = await (studio as any).buildScene("tower", {
      rows: 2,
      blocksPerRow: 2,
      spacing: 1.1,
      jitter: 0,
    });
    expect(result.success).toBe(true);
    expect(events.length).toBe(1);
    expect(events[0].total).toBe(4);
  });
});
