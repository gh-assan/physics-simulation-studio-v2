import { SafeSceneResetService } from "@core/SafeSceneResetService";
import { Studio } from "@studio/Studio";

// We spy on GraphicsManager.ensureInfrastructure via monkey patch since GraphicsManager isn't interface-based yet.

describe("Studio.resetScene invokes infrastructure callback", () => {
  it("calls graphics.ensureInfrastructure through SafeSceneResetService reset path", () => {
    const studio = new Studio();
    // Monkey patch graphics.ensureInfrastructure to observe calls
    const calls: any[] = [];
    const original = (studio.graphics as any).ensureInfrastructure?.bind(
      studio.graphics,
    );
    (studio.graphics as any).ensureInfrastructure = () => {
      calls.push({ time: Date.now() });
      return { added: 0, total: 3 };
    };

    // Patch SafeSceneResetService.reset to assert callback param invoked
    const resetService: SafeSceneResetService = (studio as any).safeSceneReset; // private but accessible via any
    const originalReset = resetService.reset.bind(resetService);
    let callbackReceived = false;
    (resetService as any).reset = (scene: any, cb?: any) => {
      if (cb) {
        // Wrap the callback to detect invocation
        const wrapped = () => {
          callbackReceived = true;
          return cb();
        };
        return originalReset(scene, wrapped);
      }
      return originalReset(scene, cb);
    };

    studio.resetScene();

    expect(callbackReceived).toBe(true);
    expect(calls.length).toBe(1);

    // Restore originals (not strictly required for isolated test, but good hygiene)
    (studio.graphics as any).ensureInfrastructure = original;
    (resetService as any).reset = originalReset;
  });
});
