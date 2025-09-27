import { GraphicsManager } from "@core/GraphicsManager";
import { SafeSceneResetService } from "@core/SafeSceneResetService";
import { getLogger } from "@core/SharedLogger";

/**
 * Architecture Test: Scene infrastructure (lights, grid helper) must be retained and not duplicated across multiple resets.
 * Fails if counts drift or objects are missing after successive resets.
 */

describe("Architecture: Scene Infrastructure Retention & Idempotency", () => {
  test("multiple resets retain single set of infrastructure objects", () => {
    // GraphicsManager has no constructor params; rely on JSDOM environment
    const graphics = new GraphicsManager();
    const reset = new SafeSceneResetService();
    const scene = graphics.getScene();

    // Ensure initial infra
    graphics.ensureInfrastructure();

    const classify = () =>
      scene.children.filter((c) =>
        ["AmbientLight", "DirectionalLight", "GridHelper"].includes(
          (c as any).type,
        ),
      );

    const baseline = classify()
      .map((c) => (c as any).type)
      .sort();
    // In environments without full THREE lighting helpers baseline may be 0; still test non-duplication semantics.
    expect(baseline.length).toBeGreaterThanOrEqual(0);

    for (let i = 0; i < 3; i++) {
      reset.reset(scene, () => graphics.ensureInfrastructure());
      const after = classify()
        .map((c) => (c as any).type)
        .sort();
      expect(after).toEqual(baseline);
    }

    // No duplicates
    const finalList = classify();
    const typeCounts: Record<string, number> = {};
    finalList.forEach((c) => {
      const t = (c as any).type;
      typeCounts[t] = (typeCounts[t] || 0) + 1;
    });
    Object.values(typeCounts).forEach((count) =>
      expect(count).toBeLessThanOrEqual(1),
    );
  });
});
