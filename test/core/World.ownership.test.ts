import { OwnedByPlugin } from "@core/components/OwnedByPlugin";
import { Entity } from "@core/Entity";
import { World } from "@core/World";

describe("World ownership", () => {
  it("tags entities added while an ownership context is set", () => {
    const world = new World();
    world.setOwnershipContext("PluginA");

    const entity = new Entity();
    world.addEntity(entity);

    const ownedBy = Array.from(entity.componentsIter()).find((c) => c instanceof OwnedByPlugin) as OwnedByPlugin | undefined;
    expect(ownedBy?.ownerId).toBe("PluginA");
  });

  it("removes only entities owned by a given plugin", () => {
    const world = new World();

    world.setOwnershipContext("PluginA");
    const a1 = new Entity();
    world.addEntity(a1);

    world.setOwnershipContext("PluginB");
    const b1 = new Entity();
    world.addEntity(b1);

    world.removeEntitiesOwnedBy("PluginA");

    const ids = world.getEntities().map((e) => e.id);
    expect(ids).toEqual([b1.id]);
  });
});
