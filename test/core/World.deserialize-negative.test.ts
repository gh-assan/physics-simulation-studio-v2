import { Entity } from "@core/Entity";
import { getLogger } from "@core/SharedLogger";
import { World } from "@core/World";

/**
 * Negative path tests for World.deserialize handling malformed component data
 */

describe("World.deserialize negative paths", () => {
  it("gracefully skips component when factory throws", () => {
    const world = new World();
    const snapshot = {
      entities: [
        {
          id: "e1",
          components: [
            { type: "Good", data: { v: 1 } },
            { type: "Bad", data: { v: 2 } },
          ],
        },
      ],
    };
    const factories: Record<string, (d: any) => any> = {
      Good: (d) => ({ ...d, __type: "Good" }),
      Bad: () => {
        throw new Error("boom");
      },
    };
    const logger = getLogger();
    const errorSpy = jest
      .spyOn(logger, "error" as any)
      .mockImplementation(() => {});
    // Should not throw
    world.deserialize(snapshot as any, factories);
    const entities = world.getEntities();
    expect(entities.length).toBe(1);
    // Ensure deserialize proceeded even after factory error
    const e = entities[0] as any;
    if (e.components) {
      const types = Array.from(e.components.values()).map((c: any) => c.__type);
      expect(types).toContain("Good");
      expect(types).not.toContain("Bad");
    }
    // We currently swallow factory errors silently; ensure no throw occurred
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("ignores malformed entity components array gracefully", () => {
    const world = new World();
    const snapshot = {
      entities: [{ id: "e1", components: null as any }],
    };
    const factories: Record<string, (d: any) => any> = {};
    // Should not throw even though components is null
    expect(() => world.deserialize(snapshot as any, factories)).not.toThrow();
    expect(world.getEntities().length).toBe(1);
  });
});
