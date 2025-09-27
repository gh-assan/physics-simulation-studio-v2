import { Entity } from "@core/Entity";
import { getLogger } from "@core/SharedLogger";
import { World } from "@core/World";

/**
 * Verifies that unknown component types during deserialize are logged & skipped (contract for future ISerializableComponent usage)
 */

describe("World.deserialize unknown components", () => {
  it("logs warning and skips unknown component types", () => {
    const world = new World();
    // Snapshot with one entity with unknown component FooBar
    const snapshot = {
      entities: [
        {
          id: "e1",
          components: [
            { type: "FooBar", data: { x: 1 } },
            { type: "Baz", data: { y: 2 } },
          ],
        },
      ],
    };
    const factories: Record<string, (d: any) => any> = {
      Baz: (d: any) => ({ ...d, __type: "Baz" }),
    };
    const logger = getLogger();
    const warnSpy = jest.spyOn(logger, "warn").mockImplementation(() => {});
    world.deserialize(snapshot as any, factories);
    // Expect warn called at least once for unknown component FooBar
    expect(warnSpy).toHaveBeenCalledWith(
      "World.deserialize: unknown component type skipped",
      { type: "FooBar" },
    );
    const entities = world.getEntities();
    expect(entities.length).toBe(1);
    const eAny = entities[0] as any;
    // Only Baz component should exist if addComponent stored components map
    if (eAny.components) {
      const stored = Array.from(eAny.components.values()).map(
        (c: any) => c.__type,
      );
      expect(stored).toContain("Baz");
      expect(stored).not.toContain("FooBar");
    }
  });
});
